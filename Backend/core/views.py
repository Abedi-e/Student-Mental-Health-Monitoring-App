import random
import secrets
import uuid

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncWeek
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny

from core.scoring import calculate_dass21, calculate_pss10

from .models import (
    Appointment,
    AssessmentQuestion,
    AssessmentSubmission,
    AssessmentTemplate,
    AvailabilitySlot,
    ChatRoom,
    Counsellor,
    Message,
    MoodEntry,
    ResourceView,
    User,
    WellnessContent,
    WellnessToolEngagement,
    WellnessResource, 
    CalmingTrack,
)
from .permissions import IsAdminRole, IsApprovedCounsellor
from .serializers import (
    AppointmentSerializer,
    AssessmentSubmissionSerializer,
    AssessmentTemplateSerializer,
    AvailabilitySlotSerializer,  # <-- Add this line
    ChatRoomSerializer,
    CounsellorAdminSerializer,
    CounsellorSerializer,
    MessageSerializer,
    MoodEntrySerializer,
    MyTokenObtainPairSerializer,
    RegisterSerializer,
    ResourceViewSerializer,
    UserSerializer,
    WellnessContentSerializer,
    WellnessToolEngagementSerializer,
    WellnessResourceSerializer, 
    CalmingTrackSerializer,
)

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

        return Response(CounsellorAdminSerializer(profile).data)


# --- Mood entries ------------------------------------------------------

class MoodCheckInView(generics.ListCreateAPIView):
    serializer_class = MoodEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return MoodEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        today = timezone.localdate()
        MoodEntry.objects.update_or_create(
            user=self.request.user, entry_date=today, defaults={"mood_index": serializer.validated_data["mood_index"]}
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
        return Appointment.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        counsellor = serializer.validated_data.get('counsellor')
        appointment_date = serializer.validated_data.get('appointment_date')

        # 1. Check for conflicting upcoming appointments (Double Booking Prevention)
        is_booked = Appointment.objects.filter(
            counsellor=counsellor,
            appointment_date=appointment_date,
            status='upcoming'
        ).exists()

        if is_booked:
            raise ValidationError({
                "appointment_date": "This specific time slot has already been booked by another student."
            })

        # 2. Extract details to match availability settings
        backend_weekday = appointment_date.weekday() 
        slot_time_str = appointment_date.strftime("%H:%M:%S")

        # 3. Verify the counsellor actually works on this day and time slot
        valid_slot = AvailabilitySlot.objects.filter(
            counsellor=counsellor,
            weekday=backend_weekday,
            slot_time=slot_time_str
        ).exists()

        if not valid_slot:
            raise ValidationError({
                "appointment_date": f"The selected time slot ({slot_time_str}) is outside of this counsellor's working availability schedule."
            })

        serializer.save(user=self.request.user)


class AppointmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Appointment.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        counsellor = serializer.validated_data.get('counsellor', self.get_object().counsellor)
        appointment_date = serializer.validated_data.get('appointment_date', self.get_object().appointment_date)
        instance_id = self.get_object().id

        is_booked = Appointment.objects.filter(
            counsellor=counsellor,
            appointment_date=appointment_date,
            status='upcoming'
        ).exclude(id=instance_id).exists()

        if is_booked:
            raise ValidationError({"appointment_date": "This time slot is already booked."})

        backend_weekday = appointment_date.weekday()
        slot_time_str = appointment_date.strftime("%H:%M:%S")

        valid_slot = AvailabilitySlot.objects.filter(
            counsellor=counsellor,
            weekday=backend_weekday,
            slot_time=slot_time_str
        ).exists()

        if not valid_slot:
            raise ValidationError({"appointment_date": "This slot is outside of the counsellor's availability profile."})

        serializer.save()


class CounsellorAppointmentsView(generics.ListAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        profile = getattr(self.request.user, "counsellor_profile", None)
        if not profile:
            return Appointment.objects.none()
        return Appointment.objects.filter(counsellor=profile)


# --- Chat ------------------------------------------------------------

class ChatRoomListCreateView(generics.ListCreateAPIView):
    serializer_class = ChatRoomSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        profile = getattr(user, "counsellor_profile", None)
        if profile:
            return ChatRoom.objects.filter(Q(user=user) | Q(counsellor=profile))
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
        profile = getattr(user, "counsellor_profile", None)
        is_participant = room.user_id == user.id or (profile and room.counsellor_id == profile.id)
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

def _counsellor_has_relationship_with(counsellor: Counsellor, student: User) -> bool:
    has_appointment = Appointment.objects.filter(counsellor=counsellor, user=student).exists()
    has_chat = ChatRoom.objects.filter(counsellor=counsellor, user=student).exists()
    return has_appointment or has_chat


class StudentInsightsView(APIView):
    permission_classes = [IsApprovedCounsellor]

    def get(self, request, user_id):
        counsellor = request.user.counsellor_profile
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

        appointments = AppointmentSerializer(
            Appointment.objects.filter(counsellor=counsellor, user=student), many=True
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
        counsellor = self.request.user.counsellor_profile
        appt_ids = Appointment.objects.filter(counsellor=counsellor).values_list("user_id", flat=True)
        chat_ids = ChatRoom.objects.filter(counsellor=counsellor).values_list("user_id", flat=True)
        return User.objects.filter(id__in=set(appt_ids) | set(chat_ids)).order_by("full_name")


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
        distress_trend = list(
            AssessmentSubmission.objects.filter(template__key=AssessmentTemplate.Key.DASS21)
            .annotate(week=TruncWeek("completed_at"))
            .values("week")
            .annotate(avg_depression=Avg("depression_score"), avg_anxiety=Avg("anxiety_score"), avg_stress=Avg("stress_score"))
            .order_by("week")
        )

        # OPTIMIZED: Use conditional aggregation to pull all metrics in 1 single database evaluation
        counsellors_with_metrics = Counsellor.objects.filter(
            approval_status=Counsellor.ApprovalStatus.APPROVED
        ).annotate(
            total_slots_count=Count("availabilityslot", distinct=True),
            total_appts_count=Count("appointment", distinct=True),
            completed_count=Count("appointment", filter=Q(appointment__status='completed'), distinct=True),
            cancelled_count=Count("appointment", filter=Q(appointment__status='cancelled'), distinct=True),
            upcoming_count=Count("appointment", filter=Q(appointment__status='upcoming'), distinct=True),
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

        anon_count = User.objects.filter(role=User.Role.STUDENT, is_anonymous_mode=True).count()
        named_count = User.objects.filter(role=User.Role.STUDENT, is_anonymous_mode=False).count()

        feature_popularity = list(
            WellnessToolEngagement.objects.filter(event_type=WellnessToolEngagement.EventType.COMPLETED)
            .values("tool_type")
            .annotate(completed_count=Count("id"))
            .order_by("-completed_count")
        )

        return Response(
            {
                "distress_trend_by_week": distress_trend,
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
    """
    GET /api/availability-slots/ -> Fetch slots (can filter via ?counsellor=<id>)
    POST /api/availability-slots/ -> Create a new availability slot
    """
    serializer_class = AvailabilitySlotSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = AvailabilitySlot.objects.all()
        counsellor_id = self.request.query_params.get('counsellor')
        if counsellor_id:
            return queryset.filter(counsellor_id=counsellor_id)
        return queryset

    def perform_create(self, serializer):
        # Automatically attach the logged-in user's counsellor profile
        profile = getattr(self.request.user, "counsellor_profile", None)
        if not profile:
            raise PermissionDenied("Only profiles registered as a counsellor can manage availability.")
        serializer.save(counsellor=profile)


class AvailabilitySlotDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET, PUT, PATCH, DELETE /api/availability-slots/<int:pk>/
    """
    queryset = AvailabilitySlot.objects.all()
    serializer_class = AvailabilitySlotSerializer
    permission_classes = [permissions.IsAuthenticated]