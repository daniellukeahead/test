"""One-time local OAuth helper.

Run this ONCE on your own computer to authorize read-only access to Gmail and
Calendar. It opens a browser, you log in as xinlei1542@gmail.com, and it prints
a refresh token. Copy that token (plus your client id/secret) into GitHub
secrets. The scheduled job then runs forever without any further login.

Usage:
    pip install google-auth-oauthlib
    python scripts/authorize.py /path/to/client_secret.json
"""
import sys

from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/calendar.readonly",
]


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python scripts/authorize.py <client_secret.json>")
        return 1

    flow = InstalledAppFlow.from_client_secrets_file(sys.argv[1], SCOPES)
    # access_type=offline + prompt=consent guarantees we get a refresh token.
    creds = flow.run_local_server(
        port=0, access_type="offline", prompt="consent"
    )

    print("\n=== Copy these into GitHub repository secrets ===")
    print(f"GOOGLE_CLIENT_ID     = {creds.client_id}")
    print(f"GOOGLE_CLIENT_SECRET = {creds.client_secret}")
    print(f"GOOGLE_REFRESH_TOKEN = {creds.refresh_token}")
    print("=================================================")
    return 0


if __name__ == "__main__":
    sys.exit(main())
