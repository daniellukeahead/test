"""Read Gmail for: emails worth replying to, volunteer mail in Spam, and the
Instagram unread-DM nudge. All read-only."""
from __future__ import annotations

from dataclasses import dataclass

from .google_auth import gmail_service


@dataclass
class Email:
    sender: str   # display name if available, else address
    subject: str


# "Important to reply to" is a heuristic: unread, in the inbox, from the last
# day, excluding the bulk categories Gmail already files away (promotions,
# social, updates, forums). That leaves real person-to-person mail.
IMPORTANT_QUERY = (
    "is:unread in:inbox newer_than:1d "
    "-category:promotions -category:social -category:updates -category:forums"
)

# Volunteer notifications sometimes land in Spam.
SPAM_VOLUNTEER_QUERY = "in:spam newer_than:1d (volunteer OR volunteering OR shift)"

# Instagram's "you have new messages" notification emails. Instagram/Meta send
# these from the facebookmail.com / instagram.com domains.
INSTAGRAM_QUERY = (
    "newer_than:1d from:(facebookmail.com OR mail.instagram.com OR instagram.com) "
    '(message OR messages OR "waiting for you")'
)


def _header(headers: list[dict], name: str) -> str:
    for h in headers:
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""


def _clean_sender(raw: str) -> str:
    # "Jane Doe <jane@x.com>" -> "Jane Doe"; "jane@x.com" -> "jane@x.com"
    raw = raw.strip()
    if "<" in raw:
        name = raw.split("<", 1)[0].strip().strip('"')
        return name or raw.split("<", 1)[1].rstrip(">")
    return raw


def _fetch(svc, query: str, limit: int = 10) -> list[Email]:
    resp = (
        svc.users()
        .messages()
        .list(userId="me", q=query, maxResults=limit)
        .execute()
    )
    out: list[Email] = []
    for ref in resp.get("messages", []):
        msg = (
            svc.users()
            .messages()
            .get(
                userId="me",
                id=ref["id"],
                format="metadata",
                metadataHeaders=["From", "Subject"],
            )
            .execute()
        )
        headers = msg.get("payload", {}).get("headers", [])
        out.append(
            Email(
                sender=_clean_sender(_header(headers, "From")),
                subject=_header(headers, "Subject") or "(no subject)",
            )
        )
    return out


def gather():
    """Return (important_emails, spam_volunteer_emails, has_instagram_dm)."""
    svc = gmail_service()
    important = _fetch(svc, IMPORTANT_QUERY)
    spam_volunteer = _fetch(svc, SPAM_VOLUNTEER_QUERY)
    instagram = _fetch(svc, INSTAGRAM_QUERY, limit=1)
    return important, spam_volunteer, bool(instagram)
