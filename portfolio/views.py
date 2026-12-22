import logging
from datetime import timedelta

from django.conf import settings
from django.contrib import messages
from django.core.mail import EmailMessage
from django.http import FileResponse, JsonResponse
from django.shortcuts import redirect, render
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST

from .forms import ContactForm
from .models import (
    CharacterLine, ContactMessage, Credential, Experience, Profile, Project, SkillGroup,
)

logger = logging.getLogger(__name__)

RESUME = settings.BASE_DIR / "static" / "resume" / "Harshal_Nikumbh_Software_Developer_Resume.pdf"
MAX_MESSAGES_PER_HOUR = 40


def character_lines():
    spots = {}
    for spot, text in CharacterLine.objects.values_list("spot", "text"):
        spots.setdefault(spot, []).append(text)
    return spots


def page_context(form=None):
    return {
        "profile": Profile.objects.first(),
        "projects": Project.objects.prefetch_related("skills"),
        "experience": Experience.objects.all(),
        "skill_groups": SkillGroup.objects.prefetch_related("skills__projects", "skills__jobs"),
        "education": Credential.objects.filter(kind=Credential.Kind.EDUCATION),
        "certifications": Credential.objects.filter(kind=Credential.Kind.CERTIFICATION),
        "character_lines": character_lines(),
        "form": form or ContactForm(),
        "contact_form_works": settings.CONTACT_FORM_WORKS,
    }


@require_GET
def home(request):
    return render(request, "portfolio/home.html", page_context())


@require_GET
def resume(request):
    """Open the PDF in the browser, or save it with ?download=1."""
    return FileResponse(
        RESUME.open("rb"), as_attachment="download" in request.GET, filename=RESUME.name
    )


@require_POST
def contact(request):
    """Works with JavaScript (JSON reply) and without it (redirect back to the page)."""
    wants_json = "application/json" in request.headers.get("Accept", "")
    form = ContactForm(request.POST)

    if not form.is_valid():
        if wants_json:
            return JsonResponse({"errors": form.errors}, status=400)
        return render(request, "portfolio/home.html", page_context(form), status=400)

    if not form.cleaned_data["website"]:
        problem = deliver(form)
        if problem:
            text, status = problem
            if wants_json:
                return JsonResponse({"errors": {"__all__": [text]}}, status=status)
            messages.error(request, text)
            return redirect("/#contact")

    text = "Message sent. I'll reply by email."
    if wants_json:
        return JsonResponse({"message": text}, status=201)
    messages.success(request, text)
    return redirect("/#contact")


def deliver(form):
    """Save and email a message. Returns (text, status) if it could not be delivered."""
    direct = f"Email {settings.CONTACT_EMAIL} instead."
    if not settings.CONTACT_FORM_WORKS:
        return f"This form can't send messages right now. {direct}", 503
    if not settings.DATABASE_WRITABLE:
        # The email is the only copy, so a failure has to be reported.
        return None if notify(form.save(commit=False)) else (f"The message didn't send. {direct}", 502)

    an_hour_ago = timezone.now() - timedelta(hours=1)
    if ContactMessage.objects.filter(created__gte=an_hour_ago).count() >= MAX_MESSAGES_PER_HOUR:
        return f"The form is busy right now. {direct}", 429
    notify(form.save())  # Already saved, so a mail failure loses nothing.
    return None


def notify(entry):
    """Email a message on. Returns whether it was sent."""
    try:
        EmailMessage(
            subject=f"Portfolio message from {entry.name}",
            body=f"{entry.message}\n\n{entry.name}\n{entry.email}",
            to=[settings.CONTACT_EMAIL],
            reply_to=[entry.email],
        ).send()
    except Exception:
        logger.exception("Contact message was not emailed")
        return False
    return True
