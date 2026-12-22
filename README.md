# Harshal Nikumbh, Software Developer

Portfolio built with Django, Django REST Framework, Bootstrap and Three.js.
All libraries and fonts are included, so the page loads nothing from other sites.

## Run it

You need Python 3.10 or newer.

    python -m venv venv
    venv\Scripts\activate          # Windows
    source venv/bin/activate       # macOS or Linux
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

Open http://127.0.0.1:8000. `migrate` also fills the database with the resume content.

## Change the content

    python manage.py createsuperuser

Sign in at http://127.0.0.1:8000/admin/ to edit projects, skills, experience and contact
details, and to read contact messages.

The cartoon's remarks are under **Character lines**. Each line has a spot, which matches a
`data-say` name in `home.html`. Several lines for one spot are used in turn.

To replace the resume, put the new PDF in `static/resume/` under the same file name, and
a picture of it in `static/img/resume.webp`.

## Where things are

| Path | What it holds |
| --- | --- |
| `portfolio/models.py`, `admin.py` | Content tables and the admin |
| `portfolio/views.py`, `forms.py` | Page, resume download, contact form |
| `portfolio/api.py`, `serializers.py` | Read-only API under `/api/` |
| `portfolio/migrations/0002_resume_content.py` | Starting content from the resume |
| `static/js/stage.js` | Shared 3D renderer, lighting, camera fitting |
| `static/js/keyboard.js` | The 3D keyboard in the hero |
| `static/js/character.js` | The cartoon that follows the cursor |
| `static/js/models.js` | The four project models |
| `static/css/site.css` | Colours, type and layout |

Run the tests with `python manage.py test`.

## Put it online

**Vercel (free, used for the live site):** import this repository and set `DJANGO_SECRET_KEY`.
Every push to `main` updates the site. Vercel cannot save files, so without a database the admin
is off and the contact form opens the visitor's email app. Set `DATABASE_URL` to a Postgres
database to turn both on, or only the email settings below to have the form email you.

**Render:** push this folder to GitHub, then choose New, Blueprint and pick the repository.
`render.yaml` has the settings.

Render's free plan erases the SQLite file on each deploy or restart. Resume content comes back
through the migration, but admin edits and saved messages are lost. Set `DATABASE_URL` to a
Postgres database to keep them, and add the email settings below.

**Your own server:** set the variables in `.env.example`, run `./build.sh`, then
`gunicorn config.wsgi` behind Nginx with HTTPS.

**Contact emails:** set `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` (a Gmail app password).
Without them, messages are only saved in the admin.
