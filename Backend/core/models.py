import os
import uuid
import yt_dlp

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.files import File
from django.db import models
from django.db.models import Q
from django.utils import timezone


class User(AbstractUser):
    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        COUNSELLOR = "counsellor", "Counsellor"
        ADMIN = "admin", "Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=100)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    is_anonymous_mode = models.BooleanField(default=False)
    university_id = models.CharField(max_length=50, blank=True, null=True)

    # 🟢 ADD THESE TWO FIELDS HERE:
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(role__in=["student", "counsellor", "admin"]), name="chk_user_role"
            )
        ]

    def save(self, *args, **kwargs):
        if not self.full_name:
            self.full_name = f"{self.first_name} {self.last_name}".strip() or self.username
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.full_name} ({self.role})"


class Counsellor(models.Model):
    class ApprovalStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    specialization = models.CharField(max_length=150, blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    is_available = models.BooleanField(default=True)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="counsellor_profile")
    approval_status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.PENDING)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="approved_counsellors"
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(approval_status__in=["pending", "approved", "rejected"]),
                name="chk_counsellor_approval",
            )
        ]

    @property
    def is_approved(self) -> bool:
        return self.approval_status == self.ApprovalStatus.APPROVED

    def __str__(self):
        return f"{self.user.full_name} - {self.approval_status}"


WEEKDAY_CHOICES = [
    (0, "Monday"), (1, "Tuesday"), (2, "Wednesday"),
    (3, "Thursday"), (4, "Friday"), (5, "Saturday"), (6, "Sunday"),
]


class AvailabilitySlot(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    counsellor = models.ForeignKey(Counsellor, on_delete=models.CASCADE, related_name="availability_slots")
    weekday = models.SmallIntegerField(choices=WEEKDAY_CHOICES)
    slot_time = models.TimeField()

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(weekday__gte=0) & Q(weekday__lte=6), name="chk_weekday_range"),
            models.UniqueConstraint(fields=["counsellor", "weekday", "slot_time"], name="unique_slot"),
        ]
        ordering = ["weekday", "slot_time"]

    def __str__(self):
        return f"{self.counsellor.user.full_name} - {self.get_weekday_display()} {self.slot_time}"


class Appointment(models.Model):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='student_appointments'
    )
    # MUST point to Counsellor, matching your PostgreSQL table core_counsellor
    counsellor = models.ForeignKey(
        'Counsellor',
        on_delete=models.CASCADE,
        related_name='appointments'
    )
    appointment_date = models.DateTimeField()
    notes = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, default='upcoming')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    location = models.CharField(max_length=255, blank=True, null=True)

class ChatRoom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class ChatRoom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    counsellor = models.ForeignKey(Counsellor, on_delete=models.CASCADE, related_name="chat_rooms")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="chat_rooms")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "counsellor"], name="unique_chat_pair")]

    def __str__(self):
        return f"{self.user.full_name} <-> {self.counsellor.user.full_name}"


class Message(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    message_text = models.TextField()
    is_read = models.BooleanField(default=False)
    sent_at = models.DateTimeField(auto_now_add=True)
    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_messages")

    class Meta:
        ordering = ["sent_at"]

    def __str__(self):
        return f"{self.sender.full_name}: {self.message_text[:40]}"


class WellnessContent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    type = models.CharField(max_length=30)
    media_url = models.URLField(max_length=200, blank=True, null=True)
    duration_seconds = models.IntegerField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({self.type})"


class AssessmentTemplate(models.Model):
    class Key(models.TextChoices):
        PSS10 = "pss10", "Perceived Stress Scale (PSS-10)"
        DASS21 = "dass21", "Depression Anxiety Stress Scales (DASS-21)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    key = models.CharField(max_length=20, choices=Key.choices, unique=True)
    name = models.CharField(max_length=255)
    response_scale_max = models.IntegerField(
        help_text="Highest raw response value per question (e.g. 4 for PSS-10's 0-4 scale, 3 for DASS-21's 0-3 scale)."
    )

    def __str__(self):
        return self.name


class AssessmentQuestion(models.Model):
    class Subscale(models.TextChoices):
        NONE = "none", "N/A (single overall scale)"
        DEPRESSION = "depression", "Depression"
        ANXIETY = "anxiety", "Anxiety"
        STRESS = "stress", "Stress"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template = models.ForeignKey(AssessmentTemplate, on_delete=models.CASCADE, related_name="questions")
    order = models.PositiveIntegerField()
    text = models.TextField(blank=True, help_text="Fill in with the actual licensed question wording for this instrument.")
    subscale = models.CharField(max_length=20, choices=Subscale.choices, default=Subscale.NONE)
    is_reverse_scored = models.BooleanField(
        default=False, help_text="PSS-10 items 4, 5, 7, 8 are reverse-scored; DASS-21 has none."
    )

    class Meta:
        ordering = ["template", "order"]
        constraints = [models.UniqueConstraint(fields=["template", "order"], name="unique_question_order")]

    def __str__(self):
        return f"{self.template.key} Q{self.order}"


class AssessmentSubmission(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="assessment_submissions")
    template = models.ForeignKey(AssessmentTemplate, on_delete=models.CASCADE, related_name="submissions")
    completed_at = models.DateTimeField(auto_now_add=True)
    total_score = models.IntegerField(null=True, blank=True)
    depression_score = models.IntegerField(null=True, blank=True)
    anxiety_score = models.IntegerField(null=True, blank=True)
    stress_score = models.IntegerField(null=True, blank=True)
    severity_label = models.CharField(max_length=50, blank=True)

    class Meta:
        ordering = ["-completed_at"]

    def __str__(self):
        return f"{self.user.full_name} - {self.template.key} - {self.severity_label}"


class AssessmentAnswer(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission = models.ForeignKey(AssessmentSubmission, on_delete=models.CASCADE, related_name="answers")
    question = models.ForeignKey(AssessmentQuestion, on_delete=models.CASCADE, related_name="answers")
    raw_value = models.IntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["submission", "question"], name="unique_answer_per_question")]


class WellnessToolEngagement(models.Model):
    class ToolType(models.TextChoices):
        BREATHING = "breathing", "Breathing Exercise"
        RELAXATION = "relaxation", "Relaxation Session"
        MUSIC = "music", "Calming Music"

    class EventType(models.TextChoices):
        STARTED = "started", "Started"
        COMPLETED = "completed", "Completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="tool_engagements")
    tool_type = models.CharField(max_length=20, choices=ToolType.choices)
    event_type = models.CharField(max_length=20, choices=EventType.choices)
    duration_seconds = models.IntegerField(null=True, blank=True)
    occurred_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]

    def __str__(self):
        return f"{self.user.full_name} - {self.tool_type} {self.event_type}"


class ResourceView(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="resource_views")
    content = models.ForeignKey(WellnessContent, on_delete=models.CASCADE, related_name="views")
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-viewed_at"]

    def __str__(self):
        return f"{self.user.full_name} viewed {self.content.title}"


class MoodEntry(models.Model):
    MOOD_CHOICES = [(0, "Great"), (1, "Good"), (2, "Okay"), (3, "Low"), (4, "Very Low")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="mood_entries")
    mood_index = models.SmallIntegerField(choices=MOOD_CHOICES)
    entry_date = models.DateField(default=timezone.localdate)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(mood_index__gte=0) & Q(mood_index__lte=4), name="chk_mood_range"),
            models.UniqueConstraint(fields=["user", "entry_date"], name="unique_mood_per_day"),
        ]
        ordering = ["-entry_date"]

    def __str__(self):
        return f"{self.user.full_name} - {self.get_mood_index_display()} on {self.entry_date}"


class WellnessResource(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, blank=True, null=True)
    content = models.TextField(help_text="The main text body of the article or resource guide.")
    author = models.CharField(max_length=150, blank=True, null=True, default="Serene Wellness")
    estimated_read_time = models.IntegerField(default=5, help_text="Estimated read time in minutes")
    cover_image_url = models.URLField(max_length=500, blank=True, null=True, help_text="External URL or storage link to a banner image")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class CalmingTrack(models.Model):
    title = models.CharField(max_length=255)
    artist = models.CharField(max_length=255, default="Pixabay Ambient")
    
    # Add null=True, blank=True here:
    audio_file = models.FileField(
        upload_to='tracks/', 
        null=True, 
        blank=True, 
        help_text="Upload your raw audio file (.mp3, .wav, or .m4a)"
    )
    
    thumbnail_url = models.URLField(blank=True, null=True)
    duration = models.CharField(max_length=10, default="03:00")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} - {self.artist}"


class JournalEntry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="journal_entries"
    )
    title = models.CharField(max_length=255)
    content = models.TextField()
    mood = models.CharField(max_length=50, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "journal_entries"

    def __str__(self):
        return f"{self.user} - {self.title} ({self.created_at.strftime('%Y-%m-%d')})"