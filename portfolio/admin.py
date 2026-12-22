from django.contrib import admin

from .models import (
    CharacterLine, ContactMessage, Credential, Experience, Profile, Project, Skill, SkillGroup,
)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not Profile.objects.exists()


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ["name", "period", "model_3d", "order"]
    list_editable = ["order"]
    filter_horizontal = ["skills"]
    prepopulated_fields = {"slug": ["name"]}


@admin.register(Experience)
class ExperienceAdmin(admin.ModelAdmin):
    list_display = ["role", "company", "period", "order"]
    list_editable = ["order"]
    filter_horizontal = ["skills"]


class SkillInline(admin.TabularInline):
    model = Skill
    extra = 1


@admin.register(SkillGroup)
class SkillGroupAdmin(admin.ModelAdmin):
    list_display = ["name", "order"]
    list_editable = ["order"]
    inlines = [SkillInline]


@admin.register(Credential)
class CredentialAdmin(admin.ModelAdmin):
    list_display = ["title", "kind", "year", "order"]
    list_editable = ["order"]


@admin.register(CharacterLine)
class CharacterLineAdmin(admin.ModelAdmin):
    list_display = ["spot", "text", "order"]
    list_editable = ["text", "order"]
    list_filter = ["spot"]
    search_fields = ["text"]


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["name", "email", "created", "is_read"]
    list_editable = ["is_read"]
    readonly_fields = ["name", "email", "message", "created"]

    def has_add_permission(self, request):
        return False
