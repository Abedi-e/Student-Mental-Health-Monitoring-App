from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import (
    Appointment,
    AssessmentAnswer,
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

from .scoring import compute_scores

class UserSerializer(serializers.ModelSerializer):
    # null for students/admins; "pending"/"approved"/"rejected" for
    # counsellors. Lets the mobile app show a clean "pending approval"
    # screen instead of just getting 403s from the insights endpoints.
    counsellor_approval_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "full_name", "first_name", "last_name",
            "role", "is_anonymous_mode", "university_id", "counsellor_approval_status",
        ]
        read_only_fields = ["id", "role", "counsellor_approval_status"]

    def get_counsellor_approval_status(self, obj):
        profile = getattr(obj, "counsellor_profile", None)
        return profile.approval_status if profile else None


class AvailabilitySlotSerializer(serializers.ModelSerializer):
    weekday_display = serializers.CharField(source="get_weekday_display", read_only=True)

    class Meta:
        model = AvailabilitySlot
        fields = ["id", "weekday", "weekday_display", "slot_time"]


class CounsellorSerializer(serializers.ModelSerializer):
    """Public-facing -- what students see in the counsellor list / booking screen, 
    and what counsellors use to update their profile/slots."""

    name = serializers.CharField(source="user.full_name", read_only=True)
    # 1. Removed read_only=True so the serializer accepts incoming data arrays
    availability_slots = AvailabilitySlotSerializer(many=True, required=False)

    class Meta:
        model = Counsellor
        fields = ["id", "name", "specialization", "bio", "is_available", "availability_slots"]

    # 2. Add an atomic update handler to reconstruct availability slots cleanly
    @transaction.atomic
    def update(self, instance, validated_data):
        # Extract the slots array from your request payload
        slots_data = validated_data.pop("availability_slots", None)
        
        # Save standard profile items (specialization, bio, etc.)
        instance = super().update(instance, validated_data)

        # If availability data is explicitly sent, wipe old mappings and rewrite
        if slots_data is not None:
            instance.availability_slots.all().delete()
            
            for slot in slots_data:
                AvailabilitySlot.objects.create(
                    counsellor=instance,
                    weekday=slot.get("weekday"),
                    slot_time=slot.get("slot_time")
                )
                
        return instance


class CounsellorAdminSerializer(serializers.ModelSerializer):
    """Fuller view for admin endpoints -- includes approval status."""

    user = UserSerializer(read_only=True)
    availability_slots = AvailabilitySlotSerializer(many=True, read_only=True)

    class Meta:
        model = Counsellor
        fields = [
            "id", "user", "specialization", "bio", "is_available",
            "approval_status", "approved_at", "approved_by", "availability_slots",
        ]
        read_only_fields = ["approval_status", "approved_at", "approved_by"]


class RegisterSerializer(serializers.ModelSerializer):
    """Handles registration for both students and counsellors. role=counsellor
    creates an attached Counsellor row with approval_status=PENDING.

    `username` is optional here -- the mobile app's registration screen only
    collects full name, email, and password, with no separate username
    field. If omitted, one is generated from the email's local part
    (before the @), with a numeric suffix added if that's already taken.
    """

    password = serializers.CharField(write_only=True, validators=[validate_password])
    username = serializers.CharField(required=False)
    specialization = serializers.CharField(write_only=True, required=False, allow_blank=True)
    bio = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "full_name", "role", "specialization", "bio"]

    def validate_role(self, value):
        if value == User.Role.ADMIN:
            raise serializers.ValidationError("Admin accounts cannot be self-registered.")
        return value

    def validate(self, attrs):
        if not attrs.get("username"):
            attrs["username"] = self._generate_username(attrs["email"])
        return attrs

    @staticmethod
    def _generate_username(email: str) -> str:
        base = email.split("@")[0].lower() or "user"
        candidate = base
        suffix = 1
        while User.objects.filter(username=candidate).exists():
            suffix += 1
            candidate = f"{base}{suffix}"
        return candidate

    @transaction.atomic
    def create(self, validated_data):
        specialization = validated_data.pop("specialization", "")
        bio = validated_data.pop("bio", "")
        password = validated_data.pop("password")

        user = User(**validated_data)
        user.set_password(password)
        user.save()

        if user.role == User.Role.COUNSELLOR:
            Counsellor.objects.create(user=user, specialization=specialization, bio=bio)

        return user


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["name"] = user.full_name
        return token


class AppointmentSerializer(serializers.ModelSerializer):
    # Read-only convenience fields for frontend presentation layers
    counsellor_name = serializers.CharField(source='counsellor.name', read_only=True)
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 
            'counsellor', 
            'counsellor_name', 
            'user_name', 
            'appointment_date', 
            'notes', 
            'status', 
            'created_at'
        ]
        read_only_fields = ['id', 'status', 'created_at']

    def validate(self, data):
        counsellor = data.get('counsellor')
        appointment_date = data.get('appointment_date')
        
        # Accessing the instance ID if this is an update (reschedule) action
        instance_id = self.instance.id if self.instance else None

        # Check if this exact slot is already taken for an active appointment
        duplicate_query = Appointment.objects.filter(
            counsellor=counsellor,
            appointment_date=appointment_date,
            status='upcoming'
        )
        
        if instance_id:
            duplicate_query = duplicate_query.exclude(id=instance_id)

        if duplicate_query.exists():
            raise serializers.ValidationError(
                {"appointment_date": "This specific time slot has already been booked."}
            )

        return data


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.full_name", read_only=True)

    class Meta:
        model = Message
        fields = ["id", "room", "sender", "sender_name", "message_text", "is_read", "sent_at"]
        read_only_fields = ["id", "room", "sender", "sender_name", "sent_at"]


class ChatRoomSerializer(serializers.ModelSerializer):
    counsellor_name = serializers.CharField(source="counsellor.user.full_name", read_only=True)
    student_name = serializers.CharField(source="user.full_name", read_only=True)
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = ChatRoom
        fields = ["id", "user", "student_name", "counsellor", "counsellor_name", "created_at", "last_message"]
        read_only_fields = ["id", "user", "student_name", "counsellor_name", "created_at", "last_message"]

    def get_last_message(self, obj):
        last = obj.messages.last()
        return MessageSerializer(last).data if last else None


class WellnessContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = WellnessContent
        fields = ["id", "title", "type", "media_url", "duration_seconds", "description", "created_at"]


class AssessmentQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentQuestion
        fields = ["id", "order", "text", "subscale", "is_reverse_scored"]


class AssessmentTemplateSerializer(serializers.ModelSerializer):
    questions = AssessmentQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = AssessmentTemplate
        fields = ["id", "key", "name", "response_scale_max", "questions"]


class AssessmentAnswerInputSerializer(serializers.Serializer):
    """Used only for validating the incoming {question, raw_value} list on
    submission -- not a ModelSerializer since answers are created together
    with their parent submission in one request."""

    question = serializers.PrimaryKeyRelatedField(queryset=AssessmentQuestion.objects.all())
    raw_value = serializers.IntegerField(min_value=0)


class AssessmentAnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentAnswer
        fields = ["id", "question", "raw_value"]


class AssessmentSubmissionSerializer(serializers.ModelSerializer):
    """
    GET: returns the computed scores (cached at submission time).
    POST: body is {"template": "<template_id>", "answers": [{"question": "<id>", "raw_value": 2}, ...]}
    -- raw answers go in, computed scores come out automatically via
    core/scoring.py. The mobile app never computes severity itself.
    """

    answers = AssessmentAnswerInputSerializer(many=True, write_only=True)
    saved_answers = AssessmentAnswerSerializer(many=True, read_only=True, source="answers")
    template_key = serializers.CharField(source="template.key", read_only=True)

    class Meta:
        model = AssessmentSubmission
        fields = [
            "id", "user", "template", "template_key", "completed_at",
            "total_score", "depression_score", "anxiety_score", "stress_score", "severity_label",
            "answers", "saved_answers",
        ]
        read_only_fields = [
            "id", "user", "completed_at", "template_key",
            "total_score", "depression_score", "anxiety_score", "stress_score", "severity_label", "saved_answers",
        ]

    def validate(self, attrs):
        template = attrs["template"]
        answer_count = len(attrs["answers"])
        expected = template.questions.count()
        if answer_count != expected:
            raise serializers.ValidationError(f"Expected {expected} answers for {template.name}, got {answer_count}.")
        for a in attrs["answers"]:
            if a["question"].template_id != template.id:
                raise serializers.ValidationError("One or more answers don't belong to this template.")
            if a["raw_value"] > template.response_scale_max:
                raise serializers.ValidationError(
                    f"raw_value {a['raw_value']} exceeds this template's max of {template.response_scale_max}."
                )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        answers_data = validated_data.pop("answers")
        submission = AssessmentSubmission.objects.create(**validated_data)

        answers_by_qid = {}
        for a in answers_data:
            AssessmentAnswer.objects.create(submission=submission, question=a["question"], raw_value=a["raw_value"])
            answers_by_qid[str(a["question"].id)] = a["raw_value"]

        computed = compute_scores(submission.template, answers_by_qid)
        for field, value in computed.items():
            setattr(submission, field, value)
        submission.save()
        return submission


class WellnessToolEngagementSerializer(serializers.ModelSerializer):
    class Meta:
        model = WellnessToolEngagement
        fields = ["id", "user", "tool_type", "event_type", "duration_seconds", "occurred_at"]
        read_only_fields = ["id", "user", "occurred_at"]


class ResourceViewSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceView
        fields = ["id", "user", "content", "viewed_at"]
        read_only_fields = ["id", "user", "viewed_at"]


class MoodEntrySerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = MoodEntry
        fields = ["id", "user", "student_name", "mood_index", "entry_date", "created_at"]
        read_only_fields = ["id", "user", "student_name", "created_at"]

class WellnessResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = WellnessResource
        fields = '__all__'

class CalmingTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalmingTrack
        # Make sure 'audio_file' is included in this list! 
        fields = ['id', 'title', 'artist', 'audio_file', 'thumbnail_url', 'duration', 'created_at']