from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils import timezone
from .models import CalmingTrack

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


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "full_name", "email", "role", "is_anonymous_mode", "is_staff")
    list_filter = BaseUserAdmin.list_filter + ("role",)
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Wellness app fields", {"fields": ("full_name", "role", "is_anonymous_mode", "university_id")}),
    )


class AvailabilitySlotInline(admin.TabularInline):
    model = AvailabilitySlot
    extra = 1


@admin.register(Counsellor)
class CounsellorAdmin(admin.ModelAdmin):
    """The heart of the approval workflow -- select pending counsellors and
    use the bulk action below. No custom admin UI needed."""

    list_display = ("user", "specialization", "approval_status", "approved_by", "approved_at")
    list_filter = ("approval_status",)
    search_fields = ("user__username", "user__full_name", "specialization")
    inlines = [AvailabilitySlotInline]
    actions = ["approve_selected", "reject_selected"]

    @admin.action(description="Approve selected counsellors")
    def approve_selected(self, request, queryset):
        updated = queryset.update(
            approval_status=Counsellor.ApprovalStatus.APPROVED, approved_at=timezone.now(), approved_by=request.user
        )
        self.message_user(request, f"Approved {updated} counsellor(s).")

    @admin.action(description="Reject selected counsellors")
    def reject_selected(self, request, queryset):
        updated = queryset.update(
            approval_status=Counsellor.ApprovalStatus.REJECTED, approved_at=timezone.now(), approved_by=request.user
        )
        self.message_user(request, f"Rejected {updated} counsellor(s).")


@admin.register(AvailabilitySlot)
class AvailabilitySlotAdmin(admin.ModelAdmin):
    list_display = ("counsellor", "weekday", "slot_time")
    list_filter = ("weekday",)


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("user", "counsellor", "appointment_date", "status")
    list_filter = ("status",)
    search_fields = ("user__username", "counsellor__user__username")


class MessageInline(admin.TabularInline):
    model = Message
    extra = 0
    readonly_fields = ("sender", "message_text", "is_read", "sent_at")


@admin.register(ChatRoom)
class ChatRoomAdmin(admin.ModelAdmin):
    list_display = ("user", "counsellor", "created_at")
    inlines = [MessageInline]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("room", "sender", "message_text", "is_read", "sent_at")
    search_fields = ("message_text",)


@admin.register(WellnessContent)
class WellnessContentAdmin(admin.ModelAdmin):
    list_display = ("title", "type", "duration_seconds")
    list_filter = ("type",)


class AssessmentQuestionInline(admin.TabularInline):
    model = AssessmentQuestion
    extra = 0
    fields = ("order", "text", "subscale", "is_reverse_scored")


@admin.register(AssessmentTemplate)
class AssessmentTemplateAdmin(admin.ModelAdmin):
    """Add the actual licensed question wording here, per question, once
    you've secured the right to use PSS-10/DASS-21 -- the `text` field on
    each question below is intentionally blank by default."""

    list_display = ("name", "key", "response_scale_max")
    inlines = [AssessmentQuestionInline]


class AssessmentAnswerInline(admin.TabularInline):
    model = AssessmentAnswer
    extra = 0
    readonly_fields = ("question", "raw_value")


@admin.register(AssessmentSubmission)
class AssessmentSubmissionAdmin(admin.ModelAdmin):
    """Browsable assessment history across every student --
    /admin/core/assessmentsubmission/. Severity/subscale columns make
    it easy to spot high-distress submissions at a glance."""

    list_display = ("user", "template", "severity_label", "total_score", "depression_score", "anxiety_score", "stress_score", "completed_at")
    list_filter = ("template", "severity_label")
    search_fields = ("user__username", "user__full_name")
    date_hierarchy = "completed_at"
    inlines = [AssessmentAnswerInline]


@admin.register(WellnessToolEngagement)
class WellnessToolEngagementAdmin(admin.ModelAdmin):
    list_display = ("user", "tool_type", "event_type", "duration_seconds", "occurred_at")
    list_filter = ("tool_type", "event_type")


@admin.register(ResourceView)
class ResourceViewAdmin(admin.ModelAdmin):
    list_display = ("user", "content", "viewed_at")
    search_fields = ("content__title",)


@admin.register(MoodEntry)
class MoodEntryAdmin(admin.ModelAdmin):
    """Browsable mood log across every student -- /admin/core/moodentry/."""

    list_display = ("user", "mood_index", "entry_date", "created_at")
    list_filter = ("mood_index", "entry_date")
    search_fields = ("user__username", "user__full_name")
    date_hierarchy = "entry_date"

@admin.register(WellnessResource)
class WellnessResourceAdmin(admin.ModelAdmin):
    list_display = ('title', 'author', 'estimated_read_time', 'created_at')
    search_fields = ('title', 'content', 'author')
    prepopulated_fields = {'slug': ('title',)}

@admin.register(CalmingTrack)
class CalmingTrackAdmin(admin.ModelAdmin):
    list_display = ('title', 'artist', 'has_audio_file', 'created_at')

    def has_audio_file(self, obj):
        return bool(obj.audio_file)
    has_audio_file.boolean = True
    has_audio_file.short_description = "Uploaded?"

    def save_model(self, request, obj, form, change):
        # 1. Simply save the model to store your manually uploaded file
        super().save_model(request, obj, form, change)

        # 2. Show a nice browser banner confirming the successful upload
        if obj.audio_file:
            messages.success(
                request, 
                f'Successfully uploaded and saved audio for "{obj.title}"!'
            )