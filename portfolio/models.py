from django.db import models


class Ordered(models.Model):
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        abstract = True
        ordering = ["order", "pk"]


class Profile(models.Model):
    """One row: the details shown in the hero and contact sections."""

    name = models.CharField(max_length=80)
    intro = models.TextField(help_text="The sentence under the 3D keyboard.")
    summary = models.TextField()
    location = models.CharField(max_length=80)
    open_to_relocation = models.BooleanField(default=True)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True, help_text="Leave empty to hide it.")
    github = models.URLField(blank=True)
    linkedin = models.URLField(blank=True)

    class Meta:
        verbose_name_plural = "profile"

    def __str__(self):
        return self.name


class SkillGroup(Ordered):
    name = models.CharField(max_length=60)

    def __str__(self):
        return self.name


class Skill(Ordered):
    group = models.ForeignKey(SkillGroup, on_delete=models.CASCADE, related_name="skills")
    name = models.CharField(max_length=60, unique=True)

    def __str__(self):
        return self.name


class PointsMixin:
    @property
    def point_list(self):
        return [line.strip() for line in self.points.splitlines() if line.strip()]


class Project(PointsMixin, Ordered):
    class Model3D(models.TextChoices):
        TIMETABLE = "timetable", "Timetable board"
        FACES = "faces", "Sketch and busts"
        ESTATE = "estate", "Property map"
        TOWER = "tower", "Apartment tower"

    name = models.CharField(max_length=60)
    slug = models.SlugField(unique=True)
    tagline = models.CharField(max_length=120)
    period = models.CharField(max_length=60)
    context = models.CharField(max_length=80, help_text="For example: Client project")
    points = models.TextField(help_text="One point per line.")
    skills = models.ManyToManyField(Skill, blank=True, related_name="projects")
    github = models.URLField(blank=True)
    live = models.URLField("live demo", blank=True)
    model_3d = models.CharField("3D model", max_length=20, choices=Model3D.choices)

    def __str__(self):
        return self.name


class Experience(PointsMixin, Ordered):
    role = models.CharField(max_length=100)
    company = models.CharField(max_length=120)
    short_name = models.CharField(max_length=60, help_text="Shown when a skill key is pressed.")
    period = models.CharField(max_length=60)
    points = models.TextField(help_text="One point per line.")
    skills = models.ManyToManyField(Skill, blank=True, related_name="jobs")

    class Meta(Ordered.Meta):
        verbose_name_plural = "experience"

    def __str__(self):
        return f"{self.role}, {self.company}"


class Credential(Ordered):
    class Kind(models.TextChoices):
        EDUCATION = "education", "Education"
        CERTIFICATION = "certification", "Certification"

    kind = models.CharField(max_length=20, choices=Kind.choices)
    title = models.CharField(max_length=140)
    issuer = models.CharField(max_length=140)
    year = models.CharField(max_length=30)

    def __str__(self):
        return self.title


class CharacterLine(Ordered):
    """Something the cartoon Harshal says when the cursor stops on a spot."""

    spot = models.SlugField(
        db_index=True,
        help_text="The data-say name in home.html: top, work, a project slug, skills, "
                  "skill-python, experience, api, resume or contact. Add -touch for a phone-only line.",
    )
    text = models.CharField(max_length=140)

    class Meta(Ordered.Meta):
        ordering = ["spot", "order", "pk"]

    def __str__(self):
        return self.text


class ContactMessage(models.Model):
    name = models.CharField(max_length=80)
    email = models.EmailField()
    message = models.TextField(max_length=4000)
    created = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return f"{self.name} <{self.email}>"
