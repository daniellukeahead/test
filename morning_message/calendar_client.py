"""Read today's Google Calendar events (read-only)."""
from __future__ import annotations

import datetime
from dataclasses import dataclass
from zoneinfo import ZoneInfo

from . import config
from .google_auth import calendar_service


@dataclass
class Event:
    when: str   # "9:00 AM" or "All day"
    title: str


def _format_start(start: dict, tz: ZoneInfo) -> str:
    if "dateTime" in start:
        dt = datetime.datetime.fromisoformat(start["dateTime"]).astimezone(tz)
        return dt.strftime("%-I:%M %p")
    return "All day"


def todays_events() -> list[Event]:
    tz = ZoneInfo(config.TIMEZONE)
    now = datetime.datetime.now(tz)
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + datetime.timedelta(days=1)

    svc = calendar_service()
    resp = (
        svc.events()
        .list(
            calendarId=config.CALENDAR_ID,
            timeMin=start_of_day.isoformat(),
            timeMax=end_of_day.isoformat(),
            singleEvents=True,
            orderBy="startTime",
        )
        .execute()
    )

    events: list[Event] = []
    for item in resp.get("items", []):
        if item.get("status") == "cancelled":
            continue
        events.append(
            Event(
                when=_format_start(item.get("start", {}), tz),
                title=item.get("summary", "(no title)"),
            )
        )
    return events
