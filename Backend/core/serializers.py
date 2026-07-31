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
    CalmingTrack,
    ChatRoom,
    Counsellor,
    JournalEntry,
    Message,
    MoodEntry,
    ResourceView,
    User,
    WellnessContent,
    WellnessResource,
    WellnessToolEngagement,
)
from .scoring import compute_scores


class UserSerializer(serializers.ModelSerializer):
    # null for students/admins; "pending"/"approved"/"rejected" for counsellors.
    counsellor_approval_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "first_name",
            "last_name",
            "role",
            "is_anonymous_mode",
            "university_id",
            "counsellor_approval_status",
            "is_online",
            "last_seen",
        ]
        read_only_fields = ["id", "role", "counsellor_approval_status", "is_online", "last_seen"]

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
    availability_slots = AvailabilitySlotSerializer(many=True, required=False)
    is_online = serializers.BooleanField(source="user.is_online", read_only=True)
    last_seen = serializers.DateTimeField(source="user.last_seen", read_only=True)

    class Meta:
        model = Counsellor
        fields = [
            "id",
            "name",
            "specialization",
            "bio",
            "is_available",
            "availability_slots",
            "is_online",
            "last_seen",
        ]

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
                    slot_time=slot.get("slot_time"),
                )

        return instance


class CounsellorAdminSerializer(serializers.ModelSerializer):
    """Fuller view for admin endpoints -- includes approval status."""

    user = UserSerializer(read_only=True)
    availability_slots = AvailabilitySlotSerializer(many=True, read_only=True)

    class Meta:
        model = Counsellor
        fields = [
            "id",
            "user",
            "specialization",
            "bio",
            "is_available",
            "approval_status",
            "approved_at",
            "approved_by",
            "availability_slots",
        ]
        read_only_fields = ["approval_status", "approved_at", "approved_by"]


class RegisterSerializer(serializers.ModelSerializer):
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
    counsellor = serializers.PrimaryKeyRelatedField(
        queryset=Counsellor.objects.all()
    )

    class Meta:
        model = Appointment
        fields = ['id', 'student', 'counsellor', 'appointment_date', 'location', 'notes', 'status']
        read_only_fields = ['student', 'status', 'created_at']


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.full_name", read_only=True)

    class Meta:
        model = Message
        fields = ["id", "room", "sender", "sender_name", "message_text", "is_read", "sent_at"]
        read_only_fields = ["id", "room", "sender", "sender_name", "sent_at"]


class ChatRoomSerializer(serializers.ModelSerializer):
    counsellor_name = serializers.CharField(source="counsellor.user.full_name", read_only=True)
    counsellor_is_online = serializers.BooleanField(source="counsellor.user.is_online", read_only=True)
    counsellor_last_seen = serializers.DateTimeField(source="counsellor.user.last_seen", read_only=True)

    student_name = serializers.CharField(source="user.full_name", read_only=True)
    student_is_online = serializers.BooleanField(source="user.is_online", read_only=True)
    student_last_seen = serializers.DateTimeField(source="user.last_seen", read_only=True)

    last_message = serializers.SerializerMethodField()

    class Meta:
        model = ChatRoom
        fields = [
            "id",
            "user",
            "student_name",
            "student_is_online",
            "student_last_seen",
            "counsellor",
            "counsellor_name",
            "counsellor_is_online",
            "counsellor_last_seen",
            "created_at",
            "last_message",
        ]
        read_only_fields = [
            "id",
            "user",
            "student_name",
            "student_is_online",
            "student_last_seen",
            "counsellor_name",
            "counsellor_is_online",
            "counsellor_last_seen",
            "created_at",
            "last_message",
        ]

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
    question = serializers.PrimaryKeyRelatedField(queryset=AssessmentQuestion.objects.all())
    raw_value = serializers.IntegerField(min_value=0)


class AssessmentAnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentAnswer
        fields = ["id", "question", "raw_value"]


class AssessmentSubmissionSerializer(serializers.ModelSerializer):
    answers = AssessmentAnswerInputSerializer(many=True, write_only=True)
    saved_answers = AssessmentAnswerSerializer(many=True, read_only=True, source="answers")
    template_key = serializers.CharField(source="template.key", read_only=True)

    class Meta:
        model = AssessmentSubmission
        fields = [
            "id",
            "user",
            "template",
            "template_key",
            "completed_at",
            "total_score",
            "depression_score",
            "anxiety_score",
            "stress_score",
            "severity_label",
            "answers",
            "saved_answers",
        ]
        read_only_fields = [
            "id",
            "user",
            "completed_at",
            "template_key",
            "total_score",
            "depression_score",
            "anxiety_score",
            "stress_score",
            "severity_label",
            "saved_answers",
        ]

    def validate(self, attrs):
        template = attrs["template"]
        answer_count = len(attrs["answers"])
        expected = template.questions.count()
        if answer_count != expected:
            raise serializers.ValidationError(
                f"Expected {expected} answers for {template.name}, got {answer_count}."
            )
        for a in attrs["answers"]:
            if a["question"].template_id != template.id:
                raise serializers.ValidationError(
                    "One or more answers don't belong to this template."
                )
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
            AssessmentAnswer.objects.create(
                submission=submission, question=a["question"], raw_value=a["raw_value"]
            )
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
        fields = "__all__"


class CalmingTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalmingTrack
        fields = ["id", "title", "artist", "audio_file", "thumbnail_url", "duration", "created_at"]


class JournalEntrySerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source="user.id")
    # Mark mood as optional so requests without mood pass validation
    mood = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = JournalEntry
        fields = ["id", "user", "title", "content", "mood", "created_at", "updated_at"]
        read_only_fields = ["id", "user", "created_at", "updated_at"]

class UserSummaryStatsSerializer(serializers.Serializer):
    assessments = serializers.IntegerField(default=0)
    breathingSessions = serializers.IntegerField(default=0)
    musicSessions = serializers.IntegerField(default=0)