# GovConnect

GovConnect is a Django-based government services portal that connects citizens with departments and public services through a single interface. Citizens can register, submit applications, upload supporting files, view application status, and maintain a profile photo. Staff users can review applications and update their status from the Django admin panel.

## Features

- Citizen registration and login
- Department and service directory
- Application submission with PDF and image uploads
- Application status tracking
- Citizen dashboard with status filters and totals
- Profile photo upload and private profile-photo delivery
- Staff/admin application review and bulk approval or rejection
- Responsive interface with search, sorting, navigation, animations, and accessible controls
- PostgreSQL database for local development and production

## Technology Stack

| Component | Technology |
|---|---|
| Backend framework | Django 5.2.8 |
| Database | PostgreSQL |
| Forms and authentication | Django forms and authentication system |
| Static file serving | Django staticfiles with WhiteNoise |
| Production server | Gunicorn |
| Image processing | Pillow |
| Frontend | HTML, CSS, JavaScript |

## Project Structure

```text
Gov_Bridge/
|-- manage.py
|-- requirements.txt
|-- render.yaml
|-- .gitignore
|-- govconnect/
|   |-- settings.py
|   |-- urls.py
|   |-- asgi.py
|   |-- wsgi.py
|   `-- __init__.py
|-- portal/
|   |-- models.py
|   |-- storage.py
|   |-- views.py
|   |-- forms.py
|   |-- urls.py
|   |-- admin.py
|   |-- apps.py
|   |-- tests.py
|   |-- migrations/
|   |-- templates/portal/
|   `-- static/portal/
|-- media/
|   `-- profile_photos/
`-- staticfiles/
```

## Local Setup on Windows

Open PowerShell in the project directory.

```powershell
cd C:\Users\HP\Desktop\Gov_Bridge
```

Create and activate a virtual environment:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, allow the current process to run scripts:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Apply migrations:

```powershell
python manage.py migrate
```

Create an administrator account:

```powershell
python manage.py createsuperuser
```

Start the development server:

```powershell
python manage.py runserver
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a browser. The admin panel is available at [http://127.0.0.1:8000/admin/](http://127.0.0.1:8000/admin/).

Deactivate the virtual environment when finished:

```powershell
deactivate
```

## Database and Relationships

The database is PostgreSQL. Set `DATABASE_URL` for a hosted or production database, or use `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGHOST`, `PGPORT`, and `PGSSLMODE` for a local or custom PostgreSQL server.

### Department

- Stores a department name and description.
- One department can contain many services.

### Service

- Belongs to one department.
- Stores a service name and description.

### Application

- Belongs to a citizen (`User`) and a `Service`.
- Stores the applicant name, details, status, submission time, optional PDF, and optional image.
- Status values are `Pending`, `Under Review`, `Approved`, and `Rejected`.
- PDF uploads are limited to 10 MB and must use the `.pdf` extension.
- Images are limited to 5 MB and support JPG, JPEG, PNG, and WebP.

### UserProfile

- One profile belongs to one Django `User`.
- Stores an optional JPG, JPEG, PNG, or WebP profile photo up to 5 MB.

Deleting a user or department cascades according to the foreign-key relationships: applications and services connected to the deleted record are removed.

## Application Workflow

1. A visitor opens the home or department page.
2. The visitor registers or logs in.
3. The citizen selects a service and submits an application.
4. The application is saved with status `Pending`.
5. The citizen views the application and status from the dashboard or tracking page.
6. A staff user opens Django Admin.
7. The staff user reviews attachments and changes or approves/rejects the application.
8. The citizen sees the updated status in the dashboard.

Application attachments are private. Regular users may download or view attachments only when they own the application; staff users may access them.

## Routes

| URL | Name | Access | Working |
|---|---|---|---|
| `/` | `home` | Public | Displays department/service/citizen/application totals and public content |
| `/about/` | `about` | Public | Displays project and architecture information |
| `/departments/` | `departments` | Public | Lists departments and services |
| `/register/` | `register` | Public | Creates a user, signs them in, and opens the dashboard |
| `/login/` | `login` | Public | Authenticates citizens; staff are redirected to admin |
| `/dashboard/` | `dashboard` | Logged in | Shows the user's applications and status totals |
| `/apply/` | `apply` | Logged in | Displays and processes the application form |
| `/track/<id>/` | `track` | Application owner | Displays one application and its status |
| `/applications/<id>/attachment/<type>/` | `application_attachment` | Owner or staff | Serves the application document or image |
| `/profile/` | `profile` | Logged in | Updates the profile photo and shows profile totals |
| `/profile/photo/` | `profile_photo` | Logged in owner | Privately serves the user's profile photo |
| `/logout/` | `logout` | POST | Logs out and redirects home |
| `/save-preference/` | `save_preference` | POST | Saves light/compact preference in a session and cookie |
| `/profile-info/` | `profile_info` | Public | Returns a plain-text project description |
| `/admin/` | Django Admin | Staff | Manages users, departments, services, and applications |

## Component File Guide

### Project-Level Files

| File | Purpose |
|---|---|
| `manage.py` | Django command-line entry point. Sets `govconnect.settings` and forwards commands to Django. |
| `requirements.txt` | Python dependencies used by the project. |
| `.gitignore` | Excludes virtual environments, environment variables, uploads, collected static files, and cache from version control. |

### `govconnect/`

| File | Purpose |
|---|---|
| `settings.py` | Configures apps, middleware, templates, PostgreSQL, authentication redirects, static/media storage, security, and environment variables. |
| `urls.py` | Defines `/admin/`, `/login/`, and includes all routes from `portal.urls`. |
| `asgi.py` | ASGI entry point for asynchronous servers. |
| `wsgi.py` | WSGI entry point for Gunicorn and other WSGI servers. |
| `__init__.py` | Marks `govconnect` as a Python package. |

### `portal/`

| File | Purpose |
|---|---|
| `models.py` | Defines departments, services, applications, profile photos, and upload validators. |
| `views.py` | Implements public pages, registration/login/logout, dashboard, application tracking, uploads, profile handling, preferences, and private file responses. |
| `forms.py` | Defines registration, application, and profile-photo forms plus field validation. |
| `urls.py` | Maps portal URL paths to view functions and names. |
| `admin.py` | Configures Django Admin lists, search, filters, attachment links, and approval/rejection actions. |
| `apps.py` | Registers the `portal` Django application. |
| `tests.py` | Contains Django test cases for pages, authentication, applications, uploads, permissions, and status flows. |
| `storage.py` | Stores uploads in private Vercel Blob storage when deployed on Vercel; local development uses Django filesystem storage. |

### `portal/migrations/`

| File | Purpose |
|---|---|
| `0001_initial.py` | Creates `Department`, `Service`, and `Application`. |
| `0002_application_document_application_image.py` | Adds document and image fields to applications. |
| `0003_userprofile.py` | Creates the one-to-one `UserProfile` model. |
| `__init__.py` | Marks the migration directory as a Python package. |

### `portal/templates/`

| File | Purpose |
|---|---|
| `portal/base.html` | Shared layout containing metadata, navigation, messages, main content blocks, and footer. |
| `portal/home.html` | Landing page, metrics, and interoperability visualization. |
| `portal/about.html` | Project purpose and portal component information. |
| `portal/departments.html` | Searchable department directory with expandable service lists. |
| `portal/register.html` | Citizen registration form. |
| `portal/login.html` | Citizen and staff login form. |
| `portal/dashboard.html` | User application totals, status breakdown, filtering, sorting, and quick view. |
| `portal/apply.html` | Application form with service summary and upload fields. |
| `portal/track.html` | Detailed status and timeline for one application. |
| `portal/profile.html` | Profile details, application totals, and photo upload. |
| `portal/includes/dept_icon.html` | Reusable department icon selected by department name. |
| `404.html` | Custom page used for 404 responses. |

### `portal/static/portal/`

| File | Purpose |
|---|---|
| `css/style.css` | Main responsive visual design system used by the templates. |
| `style.css` | Legacy standalone stylesheet retained in the project; templates currently load `css/style.css`. |
| `js/main.js` | Navigation, toast notifications, counters, department search, dashboard filters/modals, form UI, and accessibility behavior. |
| `js/network-bg.js` | Animated hero network canvas and interoperability diagram highlighting. |
| `images/banking-hub.svg` | Illustrative banking/hub graphic used on project pages. |
| `images/banking-payments.svg` | Illustrative payments graphic. |
| `images/banking-treasury.svg` | Illustrative treasury graphic. |

### Generated/Runtime Directories

| Path | Purpose |
|---|---|
| `media/` | Runtime uploads for application files and profile photos. |
| `staticfiles/` | Files generated by `collectstatic` for deployment. |
| `venv/` | Local Python virtual environment. It is not normally committed. |

## Common Terminal Commands

### Virtual Environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
deactivate
```

### Dependency Management

```powershell
python -m pip install -r requirements.txt
python -m pip install --upgrade pip
python -m pip freeze
python -m pip freeze > requirements.txt
```

### Django Server

```powershell
python manage.py runserver
python manage.py runserver 127.0.0.1:8001
python manage.py runserver 0.0.0.0:8000
```

### Database and Migrations

```powershell
python manage.py makemigrations
python manage.py migrate
python manage.py showmigrations
python manage.py sqlmigrate portal 0001
python manage.py migrate portal 0001
```

### Users and Admin

```powershell
python manage.py createsuperuser
python manage.py changepassword <username>
```

### Django Shell and Checks

```powershell
python manage.py shell
python manage.py check
python manage.py check --deploy
python manage.py test
python manage.py test portal
python manage.py test portal.tests.GovConnectTests
```

Example shell operations:

```python
from portal.models import Department, Service
Department.objects.all()
Service.objects.select_related("department").count()
```

### Static Files

```powershell
python manage.py collectstatic
python manage.py collectstatic --clear --noinput
python manage.py findstatic portal/css/style.css
```

### Development Cleanup

```powershell
Get-ChildItem -Recurse -Include *.pyc -Force | Remove-Item -Force
Get-ChildItem -Recurse -Directory -Include __pycache__ -Force | Remove-Item -Recurse -Force
```

## Environment Variables

Configure these before a production deployment:

| Variable | Default | Purpose |
|---|---|---|
| `SECRET_KEY` | Development-only key | Django cryptographic signing key |
| `DEBUG` | `True` | Enables Django debug behavior when set to true/1/yes/on |
| `ALLOWED_HOSTS` | `127.0.0.1,localhost` | Comma-separated hostnames accepted by Django |
| `DATABASE_URL` | PostgreSQL connection URL | Preferred production connection string |
| `PGDATABASE` | `govconnect` | Local PostgreSQL database name |
| `PGUSER` | `postgres` | Local PostgreSQL username |
| `PGPASSWORD` | Empty | Local PostgreSQL password |
| `PGHOST` | `localhost` | Local PostgreSQL host |
| `PGPORT` | `5432` | Local PostgreSQL port |
| `PGSSLMODE` | `prefer` | PostgreSQL SSL mode |
| `BLOB_READ_WRITE_TOKEN` | Set by Vercel | Private Vercel Blob credentials; never commit or share this token |
| `BLOB_STORE_ID` | Set by Vercel when using OIDC | Private Blob store identifier used with Vercel OIDC |
| `CSRF_TRUSTED_ORIGINS` | Empty | Comma-separated trusted HTTPS origins used with `DEBUG=False` |

PowerShell example:

```powershell
$env:SECRET_KEY = "replace-with-a-long-random-secret"
$env:DEBUG = "False"
$env:ALLOWED_HOSTS = "example.com,www.example.com"
$env:DATABASE_URL = "postgresql://postgres:password@localhost:5432/govconnect"
$env:CSRF_TRUSTED_ORIGINS = "https://example.com,https://www.example.com"
```

Clear a variable when switching environments:

```powershell
Remove-Item Env:DEBUG
```

## Static and Media Files

Templates load static assets through Django's `{% static %}` tag. Source assets are located in `portal/static/`.

For production:

```powershell
python manage.py collectstatic --noinput
```

WhiteNoise is enabled to serve collected static assets. Local uploads are stored under `media/`. On Vercel, uploads use a private Vercel Blob store; elsewhere, configure persistent storage with appropriate backup and access controls.

## Production

Set a real secret key, `DEBUG=False`, an exact host allowlist, and trusted origins. Configure HTTPS and persistent media storage. Run Django checks before starting.

```powershell
python manage.py check --deploy
python manage.py collectstatic --noinput
python manage.py migrate
```

On a Linux or Unix host, Gunicorn can serve the WSGI application:

```bash
gunicorn govconnect.wsgi:application --bind 0.0.0.0:8000
```

Gunicorn is also included in `requirements.txt`, but Windows deployments commonly use a compatible reverse proxy and Windows WSGI/ASGI hosting option instead of running Gunicorn natively.

## Deploying on Render

The repository includes a Render Blueprint in `render.yaml`. It creates a Django web service, collects static files during the build, runs database migrations when the service starts, and starts the app with Gunicorn.

The Blueprint creates a managed PostgreSQL database and attaches it to the web service through `DATABASE_URL`. A persistent disk remains mounted at `/var/data` for uploaded media. Applying the Blueprint may require the PostgreSQL database plan configured in `render.yaml`.

To deploy:

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the GitHub repository.
3. Review the `govconnect` web service and persistent disk from `render.yaml`, then apply the Blueprint.
4. Wait for the build and deploy to finish. Render sets the service hostname; Django uses it for allowed-host and CSRF checks.
5. Create an administrator account from the service Shell:

   ```bash
   python manage.py createsuperuser
   ```

The Blueprint generates `SECRET_KEY` and sets `DEBUG=False`. If you attach a custom domain, add its hostname to `ALLOWED_HOSTS` and its HTTPS origin to `CSRF_TRUSTED_ORIGINS` in the Render environment settings.

## Deploying on Vercel

Vercel's function filesystem is temporary, so Vercel deployments require a private Blob store for user uploads. From the linked Vercel project, create and connect one with:

```powershell
vercel blob create-store govconnect-files --access private --yes
```

The command connects the store to the project's environments and configures Blob credentials (a read-write token, or a store ID paired with Vercel OIDC). Django uses the Vercel Blob Python SDK for uploads and downloads; access remains behind the existing authenticated profile-photo and application-attachment routes. Vercel deployments fail clearly if no Blob credentials are configured. Local `runserver` continues using the `media/` directory.

Vercel detects the Django project from `manage.py` and uses `govconnect.wsgi.application`. Connect the project to the GitHub repository for automatic deployments on push, or deploy the current branch manually:

```powershell
vercel --prod
```

Ensure the Vercel project has `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` configured for Production before deploying.

Vercel Hobby includes 1 GB of Blob storage, 10,000 simple operations, 2,000 advanced operations, and 10 GB of Blob data transfer. The Hobby plan does not charge for Blob overages, but Blob access may be unavailable after a limit is exceeded.

## Resetting a Local Development Database

Only use this when the current local database can be discarded.

```powershell
python manage.py migrate
python manage.py createsuperuser
```

The database can instead be reset while preserving migration history by using Django shell operations or a separate test database.
