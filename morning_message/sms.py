"""Send the morning message as a text via Gmail SMTP -> Bell email-to-SMS gateway."""
import smtplib
from email.mime.text import MIMEText

from . import config


def send_sms(body: str) -> None:
    if config.DRY_RUN:
        print("----- DRY RUN: message not sent -----")
        print(f"To: {config.SMS_TO}")
        print(body)
        print("-------------------------------------")
        return

    if not config.GMAIL_APP_PASSWORD:
        raise RuntimeError("GMAIL_APP_PASSWORD is not set.")

    # Carrier gateways treat the email body as the SMS text. No subject keeps
    # it clean (some gateways prepend the subject otherwise).
    msg = MIMEText(body, _charset="utf-8")
    msg["From"] = config.GMAIL_ADDRESS
    msg["To"] = config.SMS_TO
    msg["Subject"] = ""

    with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT) as server:
        server.starttls()
        server.login(config.GMAIL_ADDRESS, config.GMAIL_APP_PASSWORD)
        server.sendmail(config.GMAIL_ADDRESS, [config.SMS_TO], msg.as_string())
    print(f"Sent morning message to {config.SMS_TO}")
