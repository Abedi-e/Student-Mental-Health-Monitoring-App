from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from . import views
from .views import (
    CalmingMusicListView, 
    WellnessResourceListView, 
    WellnessResourceDetailView
)

urlpatterns = [
    # Auth
    path("register/", views.RegisterView.as_view(), name="register"),
    path("register-anonymous/", views.RegisterAnonymousView.as_view(), name="register-anonymous"),
    path("token/", views.CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", views.MeView.as_view(), name="me"),

    # Counsellors + approval
    path("counsellors/", views.CounsellorListView.as_view(), name="counsellor-list"),
    path("counsellors/pending/", views.PendingCounsellorsView.as_view(), name="counsellor-pending"),
    path("counsellors/<uuid:pk>/approve/", views.ApproveCounsellorView.as_view(), name="counsellor-approve"),

    # Moods
    path("moods/", views.MoodCheckInView.as_view(), name="mood-list-create"),
    path("moods/all/", views.AdminMoodMonitorView.as_view(), name="mood-admin-monitor"),

    # Appointments
    path("appointments/", views.AppointmentListCreateView.as_view(), name="appointment-list-create"),
    path("appointments/<uuid:pk>/", views.AppointmentDetailView.as_view(), name="appointment-detail"),
    path(
        "appointments/mine-as-counsellor/",
        views.CounsellorAppointmentsView.as_view(),
        name="appointment-counsellor-view",
    ),

    # Chat
    path("chatrooms/", views.ChatRoomListCreateView.as_view(), name="chatroom-list-create"),
    path("chatrooms/<uuid:room_id>/messages/", views.MessageListCreateView.as_view(), name="message-list-create"),

    # Wellness content + engagement tracking
    path("wellness-content/", views.WellnessContentListView.as_view(), name="wellness-content-list"),
    path("tool-engagement/", views.WellnessToolEngagementCreateView.as_view(), name="tool-engagement"),
    path("resource-views/", views.ResourceViewCreateView.as_view(), name="resource-views"),

    # Standardized assessments (PSS-10 / DASS-21)
    path("assessment-templates/", views.AssessmentTemplateListView.as_view(), name="assessment-template-list"),
    # ─── FRONTEND ALIAS ALIGNMENT ──────────────────────────────────────────────────
    path("questionnaires/", views.AssessmentTemplateListView.as_view(), name="questionnaire-list"),
    path("assessments/", views.AssessmentSubmissionListCreateView.as_view(), name="assessment-list-create"),

    # Counsellor insights (micro + macro) and admin dashboard
    path("counsellor/students/", views.MyStudentsView.as_view(), name="my-students"),
    path(
        "counsellor/students/<uuid:user_id>/insights/",
        views.StudentInsightsView.as_view(),
        name="student-insights",
    ),
    path("counsellor/campus-insights/", views.CampusInsightsView.as_view(), name="campus-insights"),
    path("admin/dashboard/", views.AdminDashboardView.as_view(), name="admin-dashboard"),

    # New audio and reading resource routes
    path('wellness/music/', CalmingMusicListView.as_view(), name='calming-music-list'),
    path('wellness/resources/', WellnessResourceListView.as_view(), name='wellness-resources-list'),

    # Counselor Configurations (Added to match your frontend API calls)
    path('availability-slots/', views.AvailabilitySlotListCreateView.as_view(), name='availability-slots-list-create'),
    path('availability-slots/<int:pk>/', views.AvailabilitySlotDetailView.as_view(), name='availability-slots-detail'),
]