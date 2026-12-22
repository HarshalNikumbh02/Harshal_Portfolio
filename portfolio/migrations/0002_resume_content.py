"""Fills a new database with the resume. After that, edit everything in the admin."""
from django.db import migrations

SKILLS = {
    "Languages": ["Python", "SQL", "JavaScript", "TypeScript"],
    "Backend": ["Django", "Django REST Framework", "Django ORM", "REST APIs", "JWT Authentication", "CRUD"],
    "Databases": ["SQLite", "MongoDB", "Relational Schema Design", "Query Optimization"],
    "Frontend": ["HTML5", "CSS3", "Bootstrap", "Django Templates", "Chart.js"],
    "Tools and practices": ["Git", "GitHub", "OpenAPI Documentation", "Requirement Gathering", "Testing", "OpenCV"],
    "AI tools": ["Claude", "Cursor", "ChatGPT", "Gemini", "Antigravity"],
}

GH = "https://github.com/HarshalNikumbh02"

PROJECTS = [
    dict(
        name="ChronoCampus", slug="chronocampus", model_3d="timetable",
        tagline="College timetables that fix their own clashes",
        period="Dec 2026 to present", context="Client project",
        points="Role-based access for administrators, faculty and students.\n"
               "Scheduling logic that detects conflicts and reassigns affected lectures when faculty or classrooms become unavailable.",
        skills=["Python", "Django", "HTML5", "CSS3", "Bootstrap"],
    ),
    dict(
        name="CrimeSketch ID", slug="crimesketch-id", model_3d="faces",
        tagline="Facial sketches matched to stored photos",
        period="Oct 2026 to Dec 2026", context="Client project",
        points="A Django application that matches facial sketches to stored face images using similarity search.\n"
               "Live webcam face matching with OpenCV, with face data stored in MongoDB.",
        skills=["Python", "Django", "OpenCV", "MongoDB"],
    ),
    dict(
        name="PropVista", slug="propvista", model_3d="estate",
        tagline="A real estate marketplace with its own CRM",
        period="Jan 2026 to Jun 2026", context="Internship project",
        points="Separate buyer, seller and admin flows for property listings, moderation and inquiries.\n"
               "JWT authentication, pagination, serializer validation and OpenAPI docs.\n"
               "Fewer repeated queries, using select_related and prefetch_related.",
        skills=["Python", "Django", "Django REST Framework", "SQLite", "REST APIs", "JWT Authentication",
                "OpenAPI Documentation", "Django ORM", "Query Optimization"],
        github=f"{GH}/PropVista", live="https://propvista.duckdns.org/",
    ),
    dict(
        name="Fixora", slug="fixora", model_3d="tower",
        tagline="Home repairs, from complaint to resolved",
        period="Jan 2026 to Jun 2026", context="Internship group project",
        points="A platform with Super Admin, Admin, Resident and Vendor roles, built with the project team.\n"
               "My part: worker assignment, and complaint management covering submission, tracking and resolution.",
        skills=["Python", "Django", "JavaScript", "Bootstrap", "SQL"],
        github=f"{GH}/Fixora", live="https://fixora-app.onrender.com/",
    ),
]

EXPERIENCE = [
    dict(
        role="Freelance Software Developer (Python)", company="Self-employed, remote",
        short_name="freelance work", period="Oct 2026 to present",
        points="Work directly with clients to understand requirements and develop Django-based web applications.\n"
               "Build REST APIs, design databases and integrate backend services with frontend interfaces.",
        skills=["Python", "Django", "REST APIs", "Relational Schema Design", "Requirement Gathering"],
    ),
    dict(
        role="Junior Software Developer Intern, Python Full Stack", company="Sumago Infotech, Nashik",
        short_name="the Sumago Infotech internship", period="Jan 2026 to Jun 2026",
        points="Built and integrated 8 REST API endpoints between the application frontend and backend services.\n"
               "Wrote CRUD operations and SQL queries across 5+ database tables for user management and service tracking.\n"
               "Created 10+ responsive pages with Django Templates, HTML, CSS, JavaScript and Bootstrap.\n"
               "Worked in a team of three developers and used Git and GitHub to manage code changes.",
        skills=["Python", "Django", "REST APIs", "CRUD", "SQL", "Django Templates", "HTML5", "CSS3",
                "JavaScript", "Bootstrap", "Git", "GitHub"],
    ),
]

CREDENTIALS = [
    ("education", "Master of Computer Applications (MCA)", "SVKM's Institute of Technology, Dhule", "2026"),
    ("education", "Bachelor of Commerce (B.Com)", "MSG Arts, Science and Commerce College, Malegaon", "2023"),
    ("certification", "Full Stack Generative and Agentic AI with Python", "Udemy", "In progress"),
    ("certification", "Python Full Stack Development Internship", "Sumago Infotech", "2026"),
    ("certification", "Database Management System (DBMS)", "IIT Kharagpur / NPTEL", "2025"),
]


def fill(apps, schema_editor):
    def model(name):
        return apps.get_model("portfolio", name)

    model("Profile").objects.create(
        name="Harshal Nikumbh",
        intro="I'm a Python and Django developer. I build web applications, "
              "the REST APIs that run them and the databases underneath.",
        summary="Python Developer and MCA graduate with six months of full-stack training and internship "
                "experience and freelance client work. Skilled in Python, Django, Django REST Framework and SQL; "
                "builds REST APIs, designs databases and develops web applications. Currently learning to build "
                "Generative AI and agentic applications with Python.",
        location="Nashik, Maharashtra", open_to_relocation=True,
        email="hnikumbh12@gmail.com", phone="+91 9420405657",
        github=GH, linkedin="https://linkedin.com/in/harshal-nikumbh",
    )

    skills = {}
    for i, (group_name, names) in enumerate(SKILLS.items()):
        group = model("SkillGroup").objects.create(name=group_name, order=i)
        for j, name in enumerate(names):
            skills[name] = model("Skill").objects.create(group=group, name=name, order=j)

    for table, rows in (("Project", PROJECTS), ("Experience", EXPERIENCE)):
        for i, row in enumerate(rows):
            fields = {k: v for k, v in row.items() if k != "skills"}
            item = model(table).objects.create(order=i, **fields)
            item.skills.set([skills[n] for n in row["skills"]])

    for i, (kind, title, issuer, year) in enumerate(CREDENTIALS):
        model("Credential").objects.create(kind=kind, title=title, issuer=issuer, year=year, order=i)


class Migration(migrations.Migration):
    dependencies = [("portfolio", "0001_initial")]
    operations = [migrations.RunPython(fill, migrations.RunPython.noop)]
