"""Compose and send the daily 7 AM morning message."""
import datetime
import sys
from zoneinfo import ZoneInfo

from . import config, gmail_client
from .calendar_client import todays_events
from .motivation import daily_quote
from .sms import send_sms

# Carrier gateways may split long bodies into multiple texts. Keep it tidy.
MAX_LISTED = 5


def _seven_am_in_alberta() -> bool:
    now = datetime.datetime.now(ZoneInfo(config.TIMEZONE))
    return now.hour == config.SEND_HOUR


def compose() -> str:
    tz = ZoneInfo(config.TIMEZONE)
    today = datetime.datetime.now(tz)

    important, spam_volunteer, has_ig_dm = gmail_client.gather()
    events = todays_events()

    lines = [f"☀️ Good morning! {today.strftime('%a %b %-d')}", ""]

    # Calendar
    lines.append("\U0001F4C5 Today's calendar:")
    if events:
        for ev in events[:MAX_LISTED]:
            lines.append(f"• {ev.when} {ev.title}")
        if len(events) > MAX_LISTED:
            lines.append(f"• +{len(events) - MAX_LISTED} more")
    else:
        lines.append("• Nothing scheduled \U0001F389")
    lines.append("")

    # Emails to reply to
    lines.append(f"\U0001F4E7 Emails to reply to ({len(important)}):")
    if important:
        for em in important[:MAX_LISTED]:
            lines.append(f"• {em.sender}: {em.subject}")
        if len(important) > MAX_LISTED:
            lines.append(f"• +{len(important) - MAX_LISTED} more")
    else:
        lines.append("• Inbox is clear ✅")

    # Volunteer mail caught in Spam
    if spam_volunteer:
        lines.append("")
        lines.append("\U0001F4C1 Volunteer mail in Spam:")
        for em in spam_volunteer[:MAX_LISTED]:
            lines.append(f"• {em.sender}: {em.subject}")

    # Instagram nudge
    if has_ig_dm:
        lines.append("")
        lines.append("\U0001F4F8 You have unread Instagram DMs")

    # Motivation
    lines.append("")
    lines.append(f"\U0001F4AA {daily_quote()}")

    return "\n".join(lines)


def main() -> int:
    if not _seven_am_in_alberta() and not config.FORCE:
        now = datetime.datetime.now(ZoneInfo(config.TIMEZONE))
        print(f"Local time is {now:%H:%M} {config.TIMEZONE}, not {config.SEND_HOUR}:00. Skipping.")
        return 0

    message = compose()
    send_sms(message)
    return 0


if __name__ == "__main__":
    sys.exit(main())
