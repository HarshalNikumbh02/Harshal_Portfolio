"""A small read-only API. The "Call my API" section of the page uses it live."""
from rest_framework import generics

from .models import Experience, Profile, Project, SkillGroup
from .serializers import (
    ExperienceSerializer, ProfileSerializer, ProjectSerializer, SkillGroupSerializer,
)


class ProfileView(generics.RetrieveAPIView):
    serializer_class = ProfileSerializer

    def get_object(self):
        return generics.get_object_or_404(Profile.objects.all()[:1])


class ProjectList(generics.ListAPIView):
    queryset = Project.objects.prefetch_related("skills")
    serializer_class = ProjectSerializer


class ProjectDetail(generics.RetrieveAPIView):
    queryset = Project.objects.prefetch_related("skills")
    serializer_class = ProjectSerializer
    lookup_field = "slug"


class ExperienceList(generics.ListAPIView):
    queryset = Experience.objects.all()
    serializer_class = ExperienceSerializer


class SkillList(generics.ListAPIView):
    queryset = SkillGroup.objects.prefetch_related("skills")
    serializer_class = SkillGroupSerializer
