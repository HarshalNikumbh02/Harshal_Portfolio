from rest_framework import serializers

from .models import Experience, Profile, Project, SkillGroup


class ProfileSerializer(serializers.ModelSerializer):
    title = serializers.ReadOnlyField(default="Software Developer")

    class Meta:
        model = Profile
        fields = ["name", "title", "summary", "location", "open_to_relocation", "github", "linkedin"]


class ProjectSerializer(serializers.ModelSerializer):
    points = serializers.ReadOnlyField(source="point_list")
    skills = serializers.SlugRelatedField("name", many=True, read_only=True)

    class Meta:
        model = Project
        fields = ["name", "slug", "tagline", "period", "points", "skills", "github", "live"]


class ExperienceSerializer(serializers.ModelSerializer):
    points = serializers.ReadOnlyField(source="point_list")

    class Meta:
        model = Experience
        fields = ["role", "company", "period", "points"]


class SkillGroupSerializer(serializers.ModelSerializer):
    skills = serializers.SlugRelatedField("name", many=True, read_only=True)

    class Meta:
        model = SkillGroup
        fields = ["name", "skills"]
