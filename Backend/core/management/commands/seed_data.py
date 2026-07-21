"""
Populates the database with realistic sample data for development and demos.

Usage:
    python manage.py seed_data

Safe to run more than once. The three seeded counsellors (Sarah, James,
Amina) intentionally match the COUNSELLORS mock array in the mobile app's
app/types.ts, so once the app is wired to the real API, the data lines up.
"""

from datetime import datetime, timedelta

from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from core.models import (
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
)
from core.scoring import compute_scores

DEMO_PASSWORD = "DemoPass123!"

# Published, factual item-to-subscale mapping for DASS-21 and the
# reverse-scored items for PSS-10 -- this is standard scoring methodology
# documented across countless academic sources, not the instruments'
# copyrighted question wording (which is intentionally left blank; see
# core/scoring.py and the README).
DASS21_STRESS_ITEMS = {1, 6, 8, 11, 12, 14, 18}
DASS21_ANXIETY_ITEMS = {2, 4, 7, 9, 15, 19, 20}
DASS21_DEPRESSION_ITEMS = {3, 5, 10, 13, 16, 17, 21}
PSS10_REVERSE_ITEMS = {4, 5, 7, 8}


class Command(BaseCommand):
    help = "Seed the database with realistic sample students, counsellors, moods, appointments, and chats."

    @transaction.atomic
    def handle(self, *args, **options):
        admin = self._get_or_create_user("admin", "admin@ueab.ac.ke", "Admin User", User.Role.ADMIN, is_staff=True, is_superuser=True)

        students = [
            self._get_or_create_user("jane", "jane@ueab.ac.ke", "Jane Doe", User.Role.STUDENT),
            self._get_or_create_user("bob", "bob@ueab.ac.ke", "Bob Kamau", User.Role.STUDENT),
            self._get_or_create_user("faith", "faith@ueab.ac.ke", "Faith Wanjiku", User.Role.STUDENT),
            self._get_or_create_user("kevin", "kevin@ueab.ac.ke", "Kevin Mwangi", User.Role.STUDENT),
        ]
        jane, bob, faith, kevin = students

        sarah = self._make_counsellor("drsarah", "sarah@ueab.ac.ke", "Sarah Wanjiru", "Anxiety & Stress", Counsellor.ApprovalStatus.APPROVED, admin)
        james = self._make_counsellor("drjames", "james@ueab.ac.ke", "James Kiptoo", "Academic Burnout", Counsellor.ApprovalStatus.PENDING, None)
        amina = self._make_counsellor("dramina", "amina@ueab.ac.ke", "Amina Hassan", "Sleep & Relaxation", Counsellor.ApprovalStatus.APPROVED, admin)
        self._make_counsellor("drpeter", "peter@ueab.ac.ke", "Peter Otieno", "Career Stress", Counsellor.ApprovalStatus.REJECTED, admin)

        self._set_availability(sarah, weekdays=[0, 1, 2, 3, 4], times=["09:00", "11:00", "13:00", "15:00"])
        self._set_availability(james, weekdays=[0, 2, 4], times=["10:00", "14:00", "16:00"])
        self._set_availability(amina, weekdays=[1, 3], times=["09:00", "12:00", "17:00"])

        self._seed_moods(jane, [4, 3, 2, 1, 2])
        self._seed_moods(bob, [2, 2, 1])
        self._seed_moods(faith, [0, 1])

        # Anchored to today's midnight rather than timezone.now() directly --
        # now() includes seconds/microseconds that differ on every call,
        # which would silently break the exists() dedup check below and
        # create a fresh set of "duplicate" appointments on every re-run.
        from datetime import datetime
        today_midnight = timezone.make_aware(datetime.combine(timezone.localdate(), datetime.min.time()))
        self._ensure_appointment(jane, sarah, today_midnight + timedelta(days=3, hours=11), "First session, feeling anxious about finals.", Appointment.Status.UPCOMING)
        self._ensure_appointment(jane, sarah, today_midnight - timedelta(days=10), "Initial check-in.", Appointment.Status.COMPLETED)
        self._ensure_appointment(bob, amina, today_midnight + timedelta(days=1, hours=12), "Trouble sleeping before exams.", Appointment.Status.UPCOMING)
        self._ensure_appointment(faith, sarah, today_midnight + timedelta(days=5, hours=13), "", Appointment.Status.CANCELLED)

        self._seed_chat(jane, sarah, [
            (jane, "Hello Dr. Sarah, I wanted to talk about exam stress."),
            (sarah.user, "Hi Jane, thanks for reaching out. When did you start feeling this way?"),
            (jane, "About two weeks ago, right after midterms were announced."),
        ])
        self._seed_chat(bob, amina, [
            (bob, "Hi Dr. Amina, I've been struggling to sleep before tests."),
            (amina.user, "That's really common. Let's talk through your evening routine."),
        ])

        pss10, dass21 = self._seed_assessment_templates()

        # A handful of submissions spread across a few weeks, with rising
        # distress for Jane (e.g. approaching finals) so the admin's
        # week-over-week trend chart and the counsellor's campus averages
        # have something real and varied to show, not a flat line.
        self._ensure_submission(jane, dass21, self._dass21_answers([0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]), days_ago=21)
        self._ensure_submission(jane, dass21, self._dass21_answers([1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1]), days_ago=7)
        self._ensure_submission(jane, dass21, self._dass21_answers([2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2]), days_ago=0)
        self._ensure_submission(bob, dass21, self._dass21_answers([1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0]), days_ago=14)
        self._ensure_submission(faith, dass21, self._dass21_answers([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), days_ago=3)

        self._ensure_submission(jane, pss10, self._pss10_answers([2, 3, 2, 1, 3, 2, 1, 3, 2, 2]), days_ago=7)
        self._ensure_submission(bob, pss10, self._pss10_answers([1, 2, 1, 2, 1, 1, 2, 1, 1, 2]), days_ago=2)

        content_items = self._seed_wellness_content()
        self._seed_engagement_and_views(students, content_items)

        self.stdout.write(self.style.SUCCESS("Seed data created/verified successfully."))
        self.stdout.write(f"  Students: {', '.join(s.username for s in students)} (password: {DEMO_PASSWORD})")
        self.stdout.write("  Counsellors: drsarah (approved), drjames (pending), dramina (approved), drpeter (rejected)")
        self.stdout.write(f"  Admin: admin (password: {DEMO_PASSWORD})")

    def _get_or_create_user(self, username, email, full_name, role, is_staff=False, is_superuser=False):
        user, _ = User.objects.get_or_create(
            username=username,
            defaults={
                "email": email,
                "full_name": full_name,
                "role": role,
                "is_staff": is_staff,
                "is_superuser": is_superuser,
                "password": make_password(DEMO_PASSWORD),
            },
        )
        return user

    def _make_counsellor(self, username, email, full_name, specialization, status, approved_by):
        user = self._get_or_create_user(username, email, full_name, User.Role.COUNSELLOR)
        profile, _ = Counsellor.objects.get_or_create(
            user=user, defaults={"specialization": specialization, "bio": f"{full_name} specializes in {specialization.lower()}."}
        )
        profile.approval_status = status
        profile.approved_by = approved_by
        profile.approved_at = timezone.now() if status != Counsellor.ApprovalStatus.PENDING else None
        profile.save()
        return profile

    def _set_availability(self, counsellor, weekdays, times):
        for weekday in weekdays:
            for time_str in times:
                AvailabilitySlot.objects.get_or_create(counsellor=counsellor, weekday=weekday, slot_time=time_str)

    def _seed_moods(self, student, mood_sequence):
        today = timezone.localdate()
        offset = len(mood_sequence) - 1
        for mood_index in mood_sequence:
            MoodEntry.objects.update_or_create(user=student, entry_date=today - timedelta(days=offset), defaults={"mood_index": mood_index})
            offset -= 1

    def _ensure_appointment(self, student, counsellor, when, notes, status):
        if not Appointment.objects.filter(user=student, counsellor=counsellor, appointment_date=when).exists():
            Appointment.objects.create(user=student, counsellor=counsellor, appointment_date=when, notes=notes, status=status)

    def _seed_chat(self, student, counsellor, messages):
        room, _ = ChatRoom.objects.get_or_create(user=student, counsellor=counsellor)
        if room.messages.count() == 0:
            for sender, text in messages:
                Message.objects.create(room=room, sender=sender, message_text=text)

    def _seed_assessment_templates(self):
        pss10, _ = AssessmentTemplate.objects.get_or_create(
            key=AssessmentTemplate.Key.PSS10,
            defaults={"name": "Perceived Stress Scale (PSS-10)", "response_scale_max": 4},
        )
        if pss10.questions.count() == 0:
            for order in range(1, 11):
                AssessmentQuestion.objects.create(
                    template=pss10, order=order, text="", subscale=AssessmentQuestion.Subscale.NONE,
                    is_reverse_scored=(order in PSS10_REVERSE_ITEMS),
                )

        dass21, _ = AssessmentTemplate.objects.get_or_create(
            key=AssessmentTemplate.Key.DASS21,
            defaults={"name": "Depression Anxiety Stress Scales (DASS-21)", "response_scale_max": 3},
        )
        if dass21.questions.count() == 0:
            for order in range(1, 22):
                if order in DASS21_STRESS_ITEMS:
                    subscale = AssessmentQuestion.Subscale.STRESS
                elif order in DASS21_ANXIETY_ITEMS:
                    subscale = AssessmentQuestion.Subscale.ANXIETY
                else:
                    subscale = AssessmentQuestion.Subscale.DEPRESSION
                AssessmentQuestion.objects.create(template=dass21, order=order, text="", subscale=subscale, is_reverse_scored=False)

        return pss10, dass21

    def _dass21_answers(self, values_in_order):
        """values_in_order: 21 raw ints (0-3), item 1 first. Returns {order: raw_value}."""
        return {i + 1: v for i, v in enumerate(values_in_order)}

    def _pss10_answers(self, values_in_order):
        """values_in_order: 10 raw ints (0-4), item 1 first. Returns {order: raw_value}."""
        return {i + 1: v for i, v in enumerate(values_in_order)}

    def _ensure_submission(self, student, template, raw_answers_by_order, days_ago):
        today_midnight = timezone.make_aware(datetime.combine(timezone.localdate(), datetime.min.time()))
        target_time = today_midnight - timedelta(days=days_ago)

        if AssessmentSubmission.objects.filter(user=student, template=template, completed_at=target_time).exists():
            return

        questions = {q.order: q for q in template.questions.all()}
        submission = AssessmentSubmission.objects.create(user=student, template=template)

        answers_by_qid = {}
        for order, raw_value in raw_answers_by_order.items():
            question = questions[order]
            AssessmentAnswer.objects.create(submission=submission, question=question, raw_value=raw_value)
            answers_by_qid[str(question.id)] = raw_value

        computed = compute_scores(template, answers_by_qid)
        for field, value in computed.items():
            setattr(submission, field, value)
        submission.save()

        # Backdate after creation -- auto_now_add only fires on the
        # initial save(), a queryset-level update() bypasses it cleanly,
        # so real submissions made through the API still always get the
        # genuine current timestamp (no client can spoof completed_at).
        AssessmentSubmission.objects.filter(pk=submission.pk).update(completed_at=target_time)

    def _seed_wellness_content(self):
        items = [
            ("Understanding Academic Stress", "article", 0, "Learn how stress affects academic performance and discover healthy coping strategies."),
            ("Managing Exam Anxiety", "article", 0, "Practical tips for staying calm during exam season."),
            ("4-7-8 Breathing Technique", "breathing", 240, "A simple guided breathing pattern to calm your nervous system."),
            ("Ocean Waves", "music", 600, "Calming ocean sounds for relaxation."),
        ]
        content_objs = []
        for title, type_, duration, description in items:
            obj, _ = WellnessContent.objects.get_or_create(
                title=title, defaults={"type": type_, "duration_seconds": duration, "description": description}
            )
            content_objs.append(obj)
        return content_objs

    def _seed_engagement_and_views(self, students, content_items):
        for student in students[:3]:
            for content in content_items[:2]:
                ResourceView.objects.get_or_create(user=student, content=content)

        tool_types = [
            WellnessToolEngagement.ToolType.BREATHING,
            WellnessToolEngagement.ToolType.RELAXATION,
            WellnessToolEngagement.ToolType.MUSIC,
        ]
        for i, student in enumerate(students):
            tool = tool_types[i % len(tool_types)]
            already_logged = WellnessToolEngagement.objects.filter(
                user=student, tool_type=tool, event_type=WellnessToolEngagement.EventType.COMPLETED
            ).exists()
            if not already_logged:
                WellnessToolEngagement.objects.create(
                    user=student, tool_type=tool, event_type=WellnessToolEngagement.EventType.STARTED, duration_seconds=180
                )
                WellnessToolEngagement.objects.create(
                    user=student, tool_type=tool, event_type=WellnessToolEngagement.EventType.COMPLETED, duration_seconds=180
                )
