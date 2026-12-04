import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "govconnect.settings")

from django.core.asgi import get_asgi_application

django_app = get_asgi_application()


async def app(scope, receive, send):
    if scope["type"] in {"http", "websocket"}:
        path = scope.get("path", "")

        for function_prefix in ("/api/index.py", "/api/index"):
            if path == function_prefix:
                scope["path"] = "/"
                scope["root_path"] = ""
                break
            if path.startswith(function_prefix + "/"):
                scope["path"] = path[len(function_prefix):] or "/"
                scope["root_path"] = ""
                break

    await django_app(scope, receive, send)
