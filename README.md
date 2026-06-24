# Daily Morning Message

A 7:00 AM (Mountain Time) text message with your day's essentials:

- 📅 Today's Google Calendar events
- 📧 Emails worth replying to (unread, person-to-person, last 24h)
- 📁 Volunteer notifications caught in your Spam folder
- 📸 A nudge when you have unread Instagram DMs
- 💪 A motivational line

It runs as a free **GitHub Actions** scheduled job and delivers the text via
**email-to-SMS** through Bell's gateway (`4038500330@txt.bell.ca`), sent from
your Gmail. No paid SMS provider, no servers to maintain.

> **Note on Instagram:** Personal Instagram accounts have no API to read DM
> contents. Instead, this detects Instagram's "you have new messages"
> notification emails in your Gmail and reports that you have unread DMs.

---

## One-time setup (~15 minutes)

### 1. Enable the Google APIs

1. Go to <https://console.cloud.google.com/> and create a project.
2. Enable both **Gmail API** and **Google Calendar API**
   (APIs & Services → Library).
3. APIs & Services → **OAuth consent screen**: choose *External*, add your
   email `xinlei1542@gmail.com` as a **Test user** (this avoids needing app
   verification).
4. APIs & Services → **Credentials** → Create credentials →
   **OAuth client ID** → *Desktop app*. Download the JSON
   (`client_secret.json`).

### 2. Authorize once, on your own computer

```bash
pip install google-auth-oauthlib
python scripts/authorize.py /path/to/client_secret.json
```

A browser opens — log in as `xinlei1542@gmail.com` and approve read-only
access. The script prints three values: `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`.

### 3. Create a Gmail App Password (for sending the text)

1. Turn on 2-Step Verification on `xinlei1542@gmail.com` if it isn't already.
2. Go to <https://myaccount.google.com/apppasswords>, create an app password
   named "Morning Message", and copy the 16-character value.

### 4. Add GitHub repository secrets

Repo → Settings → Secrets and variables → Actions → **New repository secret**.
Add each of these:

| Secret | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | from step 2 |
| `GOOGLE_CLIENT_SECRET` | from step 2 |
| `GOOGLE_REFRESH_TOKEN` | from step 2 |
| `GMAIL_ADDRESS` | `xinlei1542@gmail.com` |
| `GMAIL_APP_PASSWORD` | from step 3 (no spaces) |
| `SMS_TO` | `4038500330@txt.bell.ca` |

### 5. Test it

Repo → **Actions** → *Daily Morning Message* → **Run workflow**.
- Leave **force** on to bypass the 7 AM time guard.
- Tick **dry_run** to print the message in the logs without texting, or leave
  it off to receive a real text.

Once a real run lands on your phone, you're done — it will fire every morning
at 7 AM Mountain automatically.

---

## How it works

- `.github/workflows/morning-message.yml` — cron schedule (fires at both 13:00
  and 14:00 UTC to cover MDT/MST; the script only sends at true 7 AM Edmonton).
- `morning_message/main.py` — composes the message and sends it.
- `morning_message/gmail_client.py` — Gmail queries (important / spam-volunteer / IG).
- `morning_message/calendar_client.py` — today's events.
- `morning_message/motivation.py` — daily rotating quote.
- `morning_message/sms.py` — Gmail SMTP → Bell email-to-SMS gateway.
- `scripts/authorize.py` — one-time OAuth helper.

## Tuning

- **What counts as "important" email?** Edit `IMPORTANT_QUERY` in
  `gmail_client.py` (standard Gmail search syntax).
- **Volunteer keywords in Spam:** edit `SPAM_VOLUNTEER_QUERY`.
- **Quotes:** edit the list in `motivation.py`.
- **Run locally to preview:** `DRY_RUN=1 FORCE=1 python -m morning_message.main`
  (requires the same env vars set locally).

## If texts stop arriving

Canadian carriers sometimes filter email-to-SMS gateways. If Bell starts
dropping them, the cleanest fallback is Twilio — only `sms.py` would need to
change.
