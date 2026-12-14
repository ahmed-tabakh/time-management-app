from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404


def spa_index(request):
    """Serve the built React index.html for client-side routes."""
    candidates = []

    static_root = getattr(settings, "STATIC_ROOT", None)
    if static_root:
        candidates.append(Path(static_root) / "index.html")

    candidates.extend(
        Path(directory) / "index.html"
        for directory in getattr(settings, "STATICFILES_DIRS", [])
    )

    for candidate in candidates:
        if candidate.is_file():
            return FileResponse(open(candidate, "rb"), content_type="text/html")

    raise Http404("Frontend build not found. Run `npm run build` first.")
