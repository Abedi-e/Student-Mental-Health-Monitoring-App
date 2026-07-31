import random
import secrets
import uuid
import zoneinfo

from django.contrib.auth import get_user_model
from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncWeek
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from typing import TYPE_CHECKING
from datetime import datetime, timedelta

from core.scoring import calculate_dass21, calculate_pss10

from .models import (
    Appointment,
    AssessmentQuestion,
    AssessmentSubmission,
    AssessmentTemplate,
    AvailabilitySlot,
    CalmingTrack,
    ChatRoom,
    Counsellor,
    JournalEntry,
    Message,
    MoodEntry,
    ResourceView,
    WellnessContent,
    WellnessResource,
    WellnessToolEngagement,
)
from .permissions import IsAdminRole, IsApprovedCounsellor
from .serializers import (
    AppointmentSerializer,
    AssessmentSubmissionSerializer,
    AssessmentTemplateSerializer,
    AvailabilitySlotSerializer,
    CalmingTrackSerializer,
    ChatRoomSerializer,
    CounsellorAdminSerializer,
    CounsellorSerializer,
    JournalEntrySerializer,
    MessageSerializer,
    MoodEntrySerializer,
    MyTokenObtainPairSerializer,
    RegisterSerializer,
    ResourceViewSerializer,
    UserSerializer,
    UserSummaryStatsSerializer,
    WellnessContentSerializer,
    WellnessResourceSerializer,
    WellnessToolEngagementSerializer,
)

User = get_user_model()

if TYPE_CHECKING:
    from django.contrib.auth.models import AbstractBaseUser as User
else:
    User = get_user_model()

# --- Auth ------------------------------------------------------------

class CustomTokenObtainPairView(APIView):
    """
    POST /api/token/  body: {"identifier": "<email or username>", "password": "..."}
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = (request.data.get("identifier") or request.data.get("email") or "").strip()
        password = request.data.get("password") or ""

        if not identifier or not password:
            return Response({"detail": "Both an email/username and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(Q(email__iexact=identifier) | Q(username__iexact=identifier)).first()

        if not user or not user.check_password(password) or not user.is_active:
            return Response({"detail": "Incorrect email/username or password."}, status=status.HTTP_401_UNAUTHORIZED)

        token = MyTokenObtainPairSerializer.get_token(user)
        return Response({"access": str(token.access_token), "refresh": str(token)})


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


def _generate_pseudonym() -> str:
    return f"Guest_{random.randint(1000, 9999)}"


class RegisterAnonymousView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        pseudonym = _generate_pseudonym()
        local_part = f"guest-{uuid.uuid4().hex[:10]}"
        email = f"{local_part}@anon.local"
        password = secrets.token_urlsafe(32)

        user = User.objects.create_user(
            username=local_part,
            email=email,
            password=password,
            full_name=pseudonym,
            role=User.Role.STUDENT,
            is_anonymous_mode=True,
        )

        token = MyTokenObtainPairSerializer.get_token(user)
        return Response({"access": str(token.access_token), "refresh": str(token)}, status=status.HTTP_201_CREATED)


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


# --- User Stats Summary ------------------------------------------------

class UserSummaryStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # 1. Count completed assessments
        assessments_count = AssessmentSubmission.objects.filter(user=user).count()

        # 2. Count tool engagements by tool_type
        # (Make sure 'breathing' and 'music' match the exact tool_type strings stored in your database)
        breathing_count = WellnessToolEngagement.objects.filter(
            user=user, 
            tool_type='breathing'
        ).count()

        music_count = WellnessToolEngagement.objects.filter(
            user=user, 
            tool_type='music'
        ).count()

        payload = {
            "assessments": assessments_count,
            "breathingSessions": breathing_count,
            "musicSessions": music_count,
        }

        serializer = UserSummaryStatsSerializer(payload)
        return Response(serializer.data)


# --- Counsellors + approval workflow ----------------------------------

class CounsellorListView(generics.ListAPIView):
    serializer_class = CounsellorSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Counsellor.objects.filter(approval_status=Counsellor.ApprovalStatus.APPROVED)


class PendingCounsellorsView(generics.ListAPIView):
    serializer_class = CounsellorAdminSerializer
    permission_classes = [IsAdminRole]
    queryset = Counsellor.objects.filter(approval_status=Counsellor.ApprovalStatus.PENDING)


class ApproveCounsellorView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        try:
            profile = Counsellor.objects.get(pk=pk)
        except Counsellor.DoesNotExist:
            return Response({"detail": "Counsellor not found."}, status=status.HTTP_404_NOT_FOUND)

        approve = request.data.get("approve", True)
        profile.approval_status = Counsellor.ApprovalStatus.APPROVED if approve else Counsellor.ApprovalStatus.REJECTED
        profile.approved_at = timezone.now()
        profile.approved_by = request.user
        profile.save()

        return Response(CounsellorAdminSerializer(profile, context={'request': request}).data)


# --- Mood entries ------------------------------------------------------

class MoodCheckInView(generics.ListCreateAPIView):
    serializer_class = MoodEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return MoodEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        today = timezone.localdate()
        mood_index = serializer.validated_data.get("mood_index")
        if mood_index is None:
            raise ValidationError({"mood_index": "This field is required."})

        MoodEntry.objects.update_or_create(
            user=self.request.user, 
            entry_date=today, 
            defaults={"mood_index": mood_index}
        )


class AdminMoodMonitorView(generics.ListAPIView):
    serializer_class = MoodEntrySerializer
    permission_classes = [IsAdminRole]
    queryset = MoodEntry.objects.all().order_by("-entry_date", "-created_at")


# --- Appointments --------------------------------------------------

class AppointmentListCreateView(generics.ListCreateAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        # Return appointments if the user is either the student or the counsellor
        return Appointment.objects.filter(
            Q(student=user) | Q(counsellor__user=user)
        )

    def perform_create(self, serializer):
        counsellor_input = serializer.validated_data.get('counsellor')
        appointment_date = serializer.validated_data.get('appointment_date')

        # Resolve counsellor profile & user instances cleanly
        if isinstance(counsellor_input, Counsellor):
            counsellor_profile = counsellor_input
        else:
            try:
                counsellor_profile = Counsellor.objects.get(user=counsellor_input)
            except Counsellor.DoesNotExist:
                raise ValidationError({
                    "counsellor": "Selected user does not have an active counsellor profile."
                })

        # Check double booking
        is_booked = Appointment.objects.filter(
            counsellor=counsellor_profile,
            appointment_date=appointment_date,
            status='upcoming'
        ).exists()

        if is_booked:
            raise ValidationError({
                "appointment_date": "This specific time slot has already been booked."
            })

        # Verify availability against Counsellor working schedule
        backend_weekday = appointment_date.weekday()
        slot_time_str = appointment_date.strftime("%H:%M:%S")

        valid_slot = AvailabilitySlot.objects.filter(
            counsellor=counsellor_profile,
            weekday=backend_weekday,
            slot_time=slot_time_str
        ).exists()

        if not valid_slot:
            raise ValidationError({
                "appointment_date": f"The selected time slot ({slot_time_str}) is outside of this counsellor's working availability schedule."
            })

        serializer.save(
            student=self.request.user,
            counsellor=counsellor_profile
        )


class AppointmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        # Allow both students and counsellors to access and update (cancel) the record
        return Appointment.objects.filter(
            Q(student=user) | Q(counsellor__user=user)
        )

    def perform_update(self, serializer):
        instance = self.get_object()
        counsellor_profile = serializer.validated_data.get('counsellor', instance.counsellor)
        appointment_date = serializer.validated_data.get('appointment_date', instance.appointment_date)

        # Skip time-slot validation if only updating status (e.g. cancelling)
        if 'status' in serializer.validated_data and len(serializer.validated_data) == 1:
            serializer.save()
            return

        is_booked = Appointment.objects.filter(
            counsellor=counsellor_profile,
            appointment_date=appointment_date,
            status='upcoming'
        ).exclude(id=instance.id).exists()

        if is_booked:
            raise ValidationError({"appointment_date": "This time slot is already booked."})

        backend_weekday = appointment_date.weekday()
        slot_time_str = appointment_date.strftime("%H:%M:%S")

        valid_slot = AvailabilitySlot.objects.filter(
            counsellor=counsellor_profile,
            weekday=backend_weekday,
            slot_time=slot_time_str
        ).exists()

        if not valid_slot:
            raise ValidationError({"appointment_date": "This slot is outside of the counsellor's availability profile."})

        serializer.save()

class CounsellorAppointmentsView(generics.ListAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [IsApprovedCounsellor]

    def get_queryset(self):
        # Appointment.counsellor expects a User instance (self.request.user), 
        # not the Counsellor profile object.
        return Appointment.objects.filter(counsellor=self.request.user)


# --- Chat ------------------------------------------------------------

class ChatRoomListCreateView(generics.ListCreateAPIView):
    serializer_class = ChatRoomSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        try:
            profile = Counsellor.objects.get(user=user)
            return ChatRoom.objects.filter(Q(user=user) | Q(counsellor=profile))
        except Counsellor.DoesNotExist:
            return ChatRoom.objects.filter(user=user)

    def create(self, request, *args, **kwargs):
        counsellor_id = request.data.get("counsellor")
        if not counsellor_id:
            raise ValidationError({"counsellor": "This field is required."})
        try:
            counsellor = Counsellor.objects.get(pk=counsellor_id, approval_status=Counsellor.ApprovalStatus.APPROVED)
        except Counsellor.DoesNotExist:
            raise ValidationError({"counsellor": "No approved counsellor with that id."})

        room, _ = ChatRoom.objects.get_or_create(user=request.user, counsellor=counsellor)
        return Response(self.get_serializer(room).data)


class MessageListCreateView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def _get_room(self):
        room = ChatRoom.objects.filter(pk=self.kwargs["room_id"]).first()
        if not room:
            raise ValidationError({"detail": "Chat room not found."})

        user = self.request.user
        counsellor_profile = getattr(user, "counsellor_profile", None)
        
        is_participant = (
            room.user_id == user.id or 
            (counsellor_profile and room.counsellor_id == counsellor_profile.id)
        )
        if not is_participant:
            raise PermissionDenied("You are not part of this chat room.")
        return room

    def get_queryset(self):
        return Message.objects.filter(room=self._get_room())

    def perform_create(self, serializer):
        serializer.save(room=self._get_room(), sender=self.request.user)


# --- Wellness content + engagement tracking ---------------------------

class WellnessContentListView(generics.ListAPIView):
    serializer_class = WellnessContentSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WellnessContent.objects.all()


class WellnessToolEngagementCreateView(generics.ListCreateAPIView):
    serializer_class = WellnessToolEngagementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WellnessToolEngagement.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ResourceViewCreateView(generics.ListCreateAPIView):
    serializer_class = ResourceViewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ResourceView.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# --- Standardized assessments (PSS-10 / DASS-21) -----------------------

class AssessmentTemplateListView(generics.ListAPIView):
    serializer_class = AssessmentTemplateSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = AssessmentTemplate.objects.all()


class AssessmentSubmissionListCreateView(APIView):
    """
    Handles student assessment histories and incoming test entries.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        submissions = AssessmentSubmission.objects.filter(user=request.user).order_by("-completed_at")
        serializer = AssessmentSubmissionSerializer(submissions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, *args, **kwargs):
        template_id = request.data.get("template") or request.data.get("template_id")
        answers = request.data.get("answers")

        if not template_id or answers is None:
            return Response(
                {"error": "Missing template_id or answers configuration structure."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            template = AssessmentTemplate.objects.get(id=template_id)
            template_key = str(template.key).lower().strip().replace("-", "")
        except (AssessmentTemplate.DoesNotExist, ValueError):
            return Response({"error": "Target template not found."}, status=status.HTTP_404_NOT_FOUND)

        questions = AssessmentQuestion.objects.filter(template=template)

        total_score = 0
        severity_label = "Normal"
        d_score, a_score, s_score = 0, 0, 0

        if "pss10" in template_key:
            results_payload = calculate_pss10(answers, questions)
            total_score = results_payload["score"]
            severity_label = results_payload["stress_level"]
            
        elif "dass21" in template_key:
            results_payload = calculate_dass21(answers, questions)
            total_score = results_payload["score"]
            severity_label = results_payload["stress_level"]
            
            breakdown = results_payload.get("breakdown", {})
            d_score = breakdown.get("depression", {}).get("score", 0)
            a_score = breakdown.get("anxiety", {}).get("score", 0)
            s_score = breakdown.get("stress", {}).get("score", 0)
            
        else:
            return Response(
                {"error": f"Scoring engine mapping rule missing for key '{template.key}'."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        submission = AssessmentSubmission.objects.create(
            user=request.user,
            template=template,
            total_score=total_score,
            severity_label=severity_label,
            depression_score=d_score,
            anxiety_score=a_score,
            stress_score=s_score,
            completed_at=timezone.now()
        )

        response_payload = {
            "score": submission.total_score,
            "stress_level": submission.severity_label,
        }

        if "dass21" in template_key:
            response_payload["breakdown"] = {
                "depression": {"score": submission.depression_score, "severity": severity_label},
                "anxiety": {"score": submission.anxiety_score, "severity": severity_label},
                "stress": {"score": submission.stress_score, "severity": severity_label},
            }

        return Response(response_payload, status=status.HTTP_200_OK)


# --- Counsellor insights -----------------------------------------------

def _counsellor_has_relationship_with(counsellor_profile, student_user):
    # 1. Appointment.counsellor expects a User instance -> pass counsellor_profile.user
    has_appointment = Appointment.objects.filter(
        counsellor=counsellor_profile.user, 
        student=student_user
    ).exists()

    # 2. ChatRoom.counsellor expects a Counsellor profile instance -> pass counsellor_profile
    has_chat = ChatRoom.objects.filter(
        counsellor=counsellor_profile, 
        user=student_user
    ).exists()

    return has_appointment or has_chat


class StudentInsightsView(APIView):
    permission_classes = [IsApprovedCounsellor]

    def get(self, request, user_id):
        try:
            counsellor = request.user.counsellor_profile
        except Counsellor.DoesNotExist:
            raise PermissionDenied("You do not have an active counsellor profile.")

        student = User.objects.filter(pk=user_id, role=User.Role.STUDENT).first()
        if not student:
            return Response({"detail": "Student not found."}, status=status.HTTP_404_NOT_FOUND)

        if not _counsellor_has_relationship_with(counsellor, student):
            raise PermissionDenied("You don't have an appointment or chat history with this student.")

        assessment_history = AssessmentSubmissionSerializer(
            AssessmentSubmission.objects.filter(user=student), many=True
        ).data

        engagement_summary = list(
            WellnessToolEngagement.objects.filter(user=student, event_type=WellnessToolEngagement.EventType.COMPLETED)
            .values("tool_type")
            .annotate(completed_count=Count("id"))
            .order_by("-completed_count")
        )

        # FIX: Changed filter user=student to student=student
        appointments = AppointmentSerializer(
            Appointment.objects.filter(counsellor=counsellor.user, student=student), many=True
        ).data

        return Response(
            {
                "student_name": student.full_name,
                "assessment_history": assessment_history,
                "engagement_summary": engagement_summary,
                "appointments": appointments,
            }
        )


class MyStudentsView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsApprovedCounsellor]

    def get_queryset(self):
        user = self.request.user
        
        try:
            profile = user.counsellor_profile
        except Counsellor.DoesNotExist:
            return User.objects.none()

        # 1. Appointments filter by user (since counsellor_id connects to User UUID)
        appt_student_ids = Appointment.objects.filter(counsellor=user).values_list("student_id", flat=True)
        
        # 2. ChatRooms filter by profile (since counsellor connects to Counsellor model)
        chat_student_ids = ChatRoom.objects.filter(counsellor=profile).values_list("user_id", flat=True)

        all_student_ids = set(appt_student_ids) | set(chat_student_ids)
        return User.objects.filter(id__in=all_student_ids).order_by("full_name")

class CampusInsightsView(APIView):
    permission_classes = [IsApprovedCounsellor]

    def get(self, request):
        dass21_averages = AssessmentSubmission.objects.filter(template__key=AssessmentTemplate.Key.DASS21).aggregate(
            depression_avg=Avg("depression_score"), anxiety_avg=Avg("anxiety_score"), stress_avg=Avg("stress_score")
        )

        anon_breakdown = list(
            AssessmentSubmission.objects.filter(template__key=AssessmentTemplate.Key.DASS21)
            .values("user__is_anonymous_mode")
            .annotate(
                submission_count=Count("id"),
                avg_depression=Avg("depression_score"),
                avg_anxiety=Avg("anxiety_score"),
                avg_stress=Avg("stress_score"),
            )
        )

        top_resources = list(
            ResourceView.objects.values("content__title")
            .annotate(view_count=Count("id"))
            .order_by("-view_count")[:10]
        )

        return Response(
            {
                "dass21_campus_averages": dass21_averages,
                "screening_by_anonymity": anon_breakdown,
                "top_resources": top_resources,
            }
        )


# --- Admin dashboard ---------------------------------------------------

class AdminDashboardView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        # 1. DASS-21 Distress Trend (Weekly)
        distress_trend_raw = list(
            AssessmentSubmission.objects.filter(template__key__icontains="dass21")
            .annotate(week=TruncWeek("completed_at"))
            .values("week")
            .annotate(
                avg_depression=Avg("depression_score"), 
                avg_anxiety=Avg("anxiety_score"), 
                avg_stress=Avg("stress_score")
            )
            .order_by("week")
        )

# Format the date explicitly so JavaScript Date parser reads it cleanly
        distress_trend = [
            {
                "week": item["week"].isoformat() if item["week"] else "",
                "avg_depression": round(item["avg_depression"] or 0, 1),
                "avg_anxiety": round(item["avg_anxiety"] or 0, 1),
                "avg_stress": round(item["avg_stress"] or 0, 1),
            }
            for item in distress_trend_raw
        ]

        # 2. Perceived Stress (PSS-10) Trend (Weekly)
        perceived_stress_trend = list(
            AssessmentSubmission.objects.filter(template__key=AssessmentTemplate.Key.PSS10)
            .annotate(week=TruncWeek("completed_at"))
            .values("week")
            .annotate(avg_perceived_stress=Avg("total_score"))
            .order_by("week")
        )

        # 3. Overall Campus Mood Trend (Weekly)
        # Assuming MoodEntry has `created_at` (or `entry_date`) and numeric `mood_index`
        mood_trend = list(
            MoodEntry.objects.annotate(week=TruncWeek("created_at"))
            .values("week")
            .annotate(avg_mood=Avg("mood_index"))
            .order_by("week")
        )

        # 4. Feature Popularity (Live Real-Time Engagement Aggregation)
        # Counts COMPLETED events directly from WellnessToolEngagement
        feature_popularity = list(
            WellnessToolEngagement.objects.filter(event_type=WellnessToolEngagement.EventType.COMPLETED)
            .values("tool_type")
            .annotate(completed_count=Count("id"))
            .order_by("-completed_count")
        )

        # 5. Counsellor Load Metrics
        counsellors_with_metrics = Counsellor.objects.filter(
            approval_status=Counsellor.ApprovalStatus.APPROVED
        ).annotate(
            total_slots_count=Count("availability_slots", distinct=True),
            total_appts_count=Count("appointments", distinct=True),
            completed_count=Count("appointments", filter=Q(appointments__status='completed'), distinct=True),
            cancelled_count=Count("appointments", filter=Q(appointments__status='cancelled'), distinct=True),
            upcoming_count=Count("appointments", filter=Q(appointments__status='upcoming'), distinct=True),
        ).select_related("user")

        counsellor_load = [
            {
                "counsellor_name": c.user.full_name,
                "total_slots": c.total_slots_count,
                "total_appointments": c.total_appts_count,
                "completed": c.completed_count,
                "cancelled": c.cancelled_count,
                "upcoming": c.upcoming_count,
            }
            for c in counsellors_with_metrics
        ]

        # 6. Privacy Engagement Breakdown
        anon_count = User.objects.filter(role=User.Role.STUDENT, is_anonymous_mode=True).count()
        named_count = User.objects.filter(role=User.Role.STUDENT, is_anonymous_mode=False).count()

        return Response(
            {
                "distress_trend_by_week": distress_trend,
                "perceived_stress_trend_by_week": perceived_stress_trend,
                "mood_trend_by_week": mood_trend,
                "counsellor_load": counsellor_load,
                "anonymous_vs_named": {"anonymous": anon_count, "named": named_count},
                "feature_popularity": feature_popularity,
            }
        )


# --- Wellness public lists --------------------------------------------

class CalmingMusicListView(generics.ListAPIView):
    """
    GET /api/wellness/music/
    Fetches all active calming music streaming tracks extracted from YouTube URLs.
    """
    serializer_class = CalmingTrackSerializer
    permission_classes = [AllowAny] 
    queryset = CalmingTrack.objects.all()


class WellnessResourceListView(generics.ListAPIView):
    """
    GET /api/wellness/resources/
    Fetches readable therapy articles, self-care guides, and tips.
    """
    serializer_class = WellnessResourceSerializer
    permission_classes = [AllowAny] 
    queryset = WellnessResource.objects.all()


class WellnessResourceDetailView(generics.RetrieveAPIView):
    """
    GET /api/wellness/resources/<uuid:id>/
    Fetches the complete text content of a single wellness article or guide.
    """
    serializer_class = WellnessResourceSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = WellnessResource.objects.all()
    lookup_field = 'id'


# --- Counselor Availability Slots --------------------------------------

class AvailabilitySlotListCreateView(generics.ListCreateAPIView):
    queryset = AvailabilitySlot.objects.all()
    serializer_class = AvailabilitySlotSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        try:
            profile = self.request.user.counsellor_profile
        except Counsellor.DoesNotExist:
            raise PermissionDenied("Only profiles registered as a counsellor can manage availability.")

        weekday = serializer.validated_data.get('weekday')
        slot_time = serializer.validated_data.get('slot_time')

        if AvailabilitySlot.objects.filter(counsellor=profile, weekday=weekday, slot_time=slot_time).exists():
            raise ValidationError({"slot_time": "This availability slot already exists."})

        serializer.save(counsellor=profile)

class AvailabilitySlotDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET, PUT, PATCH, DELETE /api/availability-slots/<int:pk>/
    Only allows counselors to retrieve/edit/delete their OWN availability slots.
    """
    serializer_class = AvailabilitySlotSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            profile = self.request.user.counsellor_profile
            return AvailabilitySlot.objects.filter(counsellor=profile)
        except Counsellor.DoesNotExist:
            return AvailabilitySlot.objects.none()


# --- Journal Entries ----------------------------------------------------

class JournalEntryViewSet(viewsets.ModelViewSet):
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return JournalEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)