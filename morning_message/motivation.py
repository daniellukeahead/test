"""One motivational line per day, rotating deterministically by day-of-year."""
import datetime

from zoneinfo import ZoneInfo

from . import config

QUOTES = [
    "Small steps every day add up to big results.",
    "You don't have to be great to start, but you have to start to be great.",
    "Discipline is choosing what you want most over what you want now.",
    "The secret of getting ahead is getting started.",
    "Done is better than perfect. Make progress today.",
    "Your future is created by what you do today, not tomorrow.",
    "Be stronger than your excuses.",
    "Dream big. Start small. Act now.",
    "Progress, not perfection.",
    "One day or day one — you decide.",
    "The comeback is always stronger than the setback.",
    "You are capable of more than you know.",
    "A little progress each day adds up to big results.",
    "Focus on the step in front of you, not the whole staircase.",
    "Hard work beats talent when talent doesn't work hard.",
    "Make today so awesome that yesterday gets jealous.",
    "Believe you can and you're halfway there.",
    "Energy and persistence conquer all things.",
    "Don't watch the clock; do what it does — keep going.",
    "Today is a fresh start. Make it count.",
]


def daily_quote() -> str:
    today = datetime.datetime.now(ZoneInfo(config.TIMEZONE))
    return QUOTES[today.timetuple().tm_yday % len(QUOTES)]
