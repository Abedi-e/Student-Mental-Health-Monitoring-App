from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import AssessmentTemplate, AssessmentQuestion


class Command(BaseCommand):
    help = "Seeds rephrased PSS-10 and DASS-21 questions directly into the template-linked schema."

    def handle(self, *args, **options):
        # 1. Question sets matching your exact model constraints
        pss_data = [
            {"order": 1, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you felt distressed by an unanticipated event?"},
            {"order": 2, "is_reverse_scored": True,  "subscale": "none", "text": "In the last month, how often have you felt assured of your capacity to manage personal difficulties?"},
            {"order": 3, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you felt unable to manage vital aspects of your life?"},
            {"order": 4, "is_reverse_scored": True,  "subscale": "none", "text": "In the last month, how often have you felt like events were unfolding in your favor?"},
            {"order": 5, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you felt anxious or under pressure?"},
            {"order": 6, "is_reverse_scored": True,  "subscale": "none", "text": "In the last month, how often have you successfully managed minor annoyances in your life?"},
            {"order": 7, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you found yourself struggling to deal with your responsibilities?"},
            {"order": 8, "is_reverse_scored": True,  "subscale": "none", "text": "In the last month, how often have you felt completely in control of your daily affairs?"},
            {"order": 9, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you been irritated by circumstances completely out of your hands?"},
            {"order": 10, "is_reverse_scored": False, "subscale": "none", "text": "Over the past month, how frequently have you felt that problems were compounding to an overwhelming degree?"},
        ]

        dass_data = [
            {"order": 1, "is_reverse_scored": False, "subscale": "stress",     "text": "I found it quite difficult to relax or settle down."},
            {"order": 2, "is_reverse_scored": False, "subscale": "anxiety",    "text": "My mouth frequently felt dry without an obvious physical cause."},
            {"order": 3, "is_reverse_scored": False, "subscale": "depression", "text": "I felt completely unable to experience moments of joy or positivity."},
            {"order": 4, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I experienced noticeable breathing difficulties or sudden breathlessness."},
            {"order": 5, "is_reverse_scored": False, "subscale": "depression", "text": "I struggled immensely to find the motivation or drive to start tasks."},
            {"order": 6, "is_reverse_scored": False, "subscale": "stress",     "text": "I noticed a tendency to react too strongly to minor situations."},
            {"order": 7, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I experienced visible tremors, such as shakiness in my hands."},
            {"order": 8, "is_reverse_scored": False, "subscale": "stress",     "text": "I felt like I was expending a massive amount of nervous energy."},
            {"order": 9, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I felt anxious about panicking or making a poor impression in public."},
            {"order": 10, "is_reverse_scored": False, "subscale": "depression", "text": "I felt as though there was nothing positive waiting for me down the road."},
            {"order": 11, "is_reverse_scored": False, "subscale": "stress",     "text": "I noticed myself becoming easily worked up or restless."},
            {"order": 12, "is_reverse_scored": False, "subscale": "stress",     "text": "I found it genuinely hard to un-wind or rest."},
            {"order": 13, "is_reverse_scored": False, "subscale": "depression", "text": "I felt visibly disheartened, low, and unhappy."},
            {"order": 14, "is_reverse_scored": False, "subscale": "stress",     "text": "I became highly impatient when interrupted or delayed in my tasks."},
            {"order": 15, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I felt a sense of panic mounting closely within me."},
            {"order": 16, "is_reverse_scored": False, "subscale": "depression", "text": "I found myself incapable of building up excitement about any activity."},
            {"order": 17, "is_reverse_scored": False, "subscale": "depression", "text": "I was plagued by feelings that I lacked worth or value as an individual."},
            {"order": 18, "is_reverse_scored": False, "subscale": "stress",     "text": "I felt overly sensitive, irritable, or quick to take offense."},
            {"order": 19, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I was hyper-aware of my racing or fluttering heartbeat despite no exertion."},
            {"order": 20, "is_reverse_scored": False, "subscale": "anxiety",    "text": "I experienced sudden waves of fear or dread without any logical reason."},
            {"order": 21, "is_reverse_scored": False, "subscale": "depression", "text": "I felt that there was no ultimate purpose or meaning left in life."}
        ]

        with transaction.atomic():
            # 2. Get or create templates using exact fields
            pss_template, _ = AssessmentTemplate.objects.get_or_create(
                key="pss10",
                defaults={
                    "name": "Perceived Stress Scale (PSS-10)",
                    "response_scale_max": 4
                }
            )

            dass_template, _ = AssessmentTemplate.objects.get_or_create(
                key="dass21",
                defaults={
                    "name": "Depression Anxiety Stress Scales (DASS-21)",
                    "response_scale_max": 3
                }
            )

            # Helper function using exactly the allowed fields
            def seed_bank(template, items_list):
                items_count = 0
                for item in items_list:
                    # Lookup via unique constraint combo: template + order
                    AssessmentQuestion.objects.update_or_create(
                        template=template,
                        order=item["order"],
                        defaults={
                            "text": item["text"],
                            "subscale": item["subscale"],
                            "is_reverse_scored": item["is_reverse_scored"]
                        }
                    )
                    items_count += 1
                return items_count

            pss_count = seed_bank(pss_template, pss_data)
            dass_count = seed_bank(dass_template, dass_data)

        self.stdout.write(self.style.SUCCESS(
            f"🚀 Seed Successful! Synced {pss_count} questions for PSS-10 and {dass_count} questions for DASS-21."
        ))