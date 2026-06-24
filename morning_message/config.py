"""Central configuration, all driven by environment variables / GitHub secrets."""
import os

# --- Timezone & schedule ---------------------------------------------------
# Alberta observes Mountain Time with DST; this zone handles MST/MDT for us.
TIMEZONE = "America/Edmonton"
SEND_HOUR = 7  # 7 AM local

# --- Google OAuth (Gmail + Calendar, read-only) ----------------------------
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_CLIENT_SECRET", "")
GOOGLE_REFRESH_TOKEN = os.environ.get("GOOGLE_REFRESH_TOKEN", "")

SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/calendar.readonly",
]

# Which calendar to read. "primary" == the account's main calendar.
CALENDAR_ID = os.environ.get("CALENDAR_ID", "primary")

# --- Outbound email-to-SMS (Gmail SMTP -> Bell gateway) --------------------
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587
GMAIL_ADDRESS = os.environ.get("GMAIL_ADDRESS", "xinlei1542@gmail.com")
GMAIL_APP_PASSWORD = os.environ.get("GMAIL_APP_PASSWORD", "")

# Bell email-to-SMS gateway for +1 403 850 0330.
SMS_TO = os.environ.get("SMS_TO", "4038500330@txt.bell.ca")

# --- Behaviour toggles -----------------------------------------------------
# DRY_RUN=1 prints the message instead of sending. FORCE=1 skips the 7am guard.
DRY_RUN = os.environ.get("DRY_RUN", "") == "1"
FORCE = os.environ.get("FORCE", "") == "1"
