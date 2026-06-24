"""Build authenticated Google API clients from a stored OAuth refresh token.

We never run an interactive flow at runtime. A one-time local authorization
(see scripts/authorize.py) produces a refresh token, which is stored as a
GitHub secret. Here we exchange it for a short-lived access token.
"""
from . import config


def _credentials():
    # Imported lazily so the rest of the package (e.g. message composition and
    # tests) doesn't require the google libraries to be installed/importable.
    from google.oauth2.credentials import Credentials

    missing = [
        name
        for name, val in (
            ("GOOGLE_CLIENT_ID", config.GOOGLE_CLIENT_ID),
            ("GOOGLE_CLIENT_SECRET", config.GOOGLE_CLIENT_SECRET),
            ("GOOGLE_REFRESH_TOKEN", config.GOOGLE_REFRESH_TOKEN),
        )
        if not val
    ]
    if missing:
        raise RuntimeError(
            "Missing Google credentials: " + ", ".join(missing) +
            ". Run scripts/authorize.py once and set them as secrets."
        )

    return Credentials(
        token=None,
        refresh_token=config.GOOGLE_REFRESH_TOKEN,
        client_id=config.GOOGLE_CLIENT_ID,
        client_secret=config.GOOGLE_CLIENT_SECRET,
        token_uri="https://oauth2.googleapis.com/token",
        scopes=config.SCOPES,
    )


def gmail_service():
    from googleapiclient.discovery import build

    return build("gmail", "v1", credentials=_credentials(), cache_discovery=False)


def calendar_service():
    from googleapiclient.discovery import build

    return build("calendar", "v3", credentials=_credentials(), cache_discovery=False)
