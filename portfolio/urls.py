from django.urls import path

from . import api, views

app_name = "portfolio"

urlpatterns = [
    path("", views.home, name="home"),
    path("contact/", views.contact, name="contact"),
    path("resume/", views.resume, name="resume"),
    path("api/profile/", api.ProfileView.as_view(), name="api-profile"),
    path("api/projects/", api.ProjectList.as_view(), name="api-projects"),
    path("api/projects/<slug:slug>/", api.ProjectDetail.as_view(), name="api-project"),
    path("api/experience/", api.ExperienceList.as_view(), name="api-experience"),
    path("api/skills/", api.SkillList.as_view(), name="api-skills"),
]
