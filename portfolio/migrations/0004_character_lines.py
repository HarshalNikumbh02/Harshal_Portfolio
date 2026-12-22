"""What the cartoon Harshal says. Change these in the admin, not here."""
from django.db import migrations

LINES = {
    "welcome": ["Hi, I'm Harshal! Move your cursor and I'll show you around."],
    "back": ["I'm back! Did you miss me?"],
    "tap": ["Hey, that tickles!", "Careful, I'm running in production.", "Keep scrolling. The good part is below."],
    "sent": ["Got it! I'll reply to the real you by email."],
    "top": [
        "Go on, type something. This keyboard really works.",
        "Press Enter. It takes you to my work.",
        "Yes, my name is on the spacebar.",
    ],
    "top-touch": ["Tap a key. They really press down."],
    "hero-buttons": ["In a hurry? The resume is one page."],
    "work": ["Four projects. Each one has a button you can press."],
    "chronocampus": [
        "Two lectures, one classroom? Not on my watch.",
        "Close a room. The timetable sorts itself out.",
    ],
    "crimesketch-id": [
        "It matches a sketch to stored faces. Mine isn't in there. I checked.",
        "OpenCV does the staring. I just wrote the code.",
    ],
    "propvista": [
        "Buyers, sellers and admins, each with their own flow.",
        "select_related: because the database deserves a rest too.",
    ],
    "fixora": [
        "Tap leaking? Submit, track, resolved.",
        "I built the worker assignment and complaints here.",
    ],
    "done-timetable": ["No clashes! If only my calendar did that."],
    "done-faces": ["Found them! Case closed."],
    "done-estate": ["Approved! Somebody call the movers."],
    "done-tower": ["Fixed! Did they try turning it off and on again?"],
    "skills": ["Press a key to see where I used it."],
    "skill-python": ["My first pick. Indentation is a lifestyle."],
    "skill-sql": ["SELECT best_developer. One row returned."],
    "skill-javascript": ["It moves me. Literally, I'm made of it."],
    "skill-typescript": ["JavaScript, but it reads the instructions first."],
    "skill-django": ["This whole page runs on Django. So do I."],
    "skill-django-rest-framework": ["Scroll down a little. You can call my API."],
    "skill-jwt-authentication": ["Token, please. Okay, you may enter."],
    "skill-crud": ["Create, read, update, and be very careful with the last one."],
    "skill-mongodb": ["CrimeSketch ID keeps its face data here."],
    "skill-query-optimization": ["The fastest query is the one you never run."],
    "skill-css3": ["Yes, I can center a div."],
    "skill-bootstrap": ["Resize the window. I'll wait."],
    "skill-git": ["Commit early, commit often, never commit 'final_final_2'."],
    "skill-testing": ["It works on my machine. And I can prove it."],
    "skill-opencv": ["I see you. Just kidding, your camera is off."],
    "skill-claude": ["A good pair programmer. Never steals my snacks."],
    "experience": [
        "8 API endpoints, 10+ pages, one internship.",
        "Freelancing now, and open to new work.",
    ],
    "learning": ["B.Com, then MCA. I went from balancing books to balancing brackets."],
    "api": ["Go ahead, press one. It's a real request.", "200 OK is my love language."],
    "resume": ["All of me on one page. Well, not the hair."],
    "contact": ["Say hi! I'm friendlier than a 500 error."],
    "form": ["Take your time. I'll stand here quietly."],
    "footer": ["You made it to the end! You'd be great at reading docs."],
}


def fill(apps, schema_editor):
    Line = apps.get_model("portfolio", "CharacterLine")
    Line.objects.bulk_create(
        Line(spot=spot, text=text, order=i)
        for spot, texts in LINES.items()
        for i, text in enumerate(texts)
    )


class Migration(migrations.Migration):
    dependencies = [("portfolio", "0003_characterline")]
    operations = [migrations.RunPython(fill, migrations.RunPython.noop)]
