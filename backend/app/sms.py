"""Sends SMS through Twilio. Without Twilio settings nothing is sent and messages are only previewed."""
import base64
import logging
import urllib.parse
import urllib.request

from . import config

log = logging.getLogger("selvam")


def live() -> bool:
    return bool(config.TWILIO_ACCOUNT_SID and config.TWILIO_AUTH_TOKEN and config.TWILIO_FROM)


def allowed(phone: str) -> bool:
    """Only numbers the owner has listed are ever texted, so a public demo cannot message strangers."""
    return phone in config.SMS_ALLOWED_NUMBERS


def send(phone: str, text: str):
    if not (live() and allowed(phone)):
        raise RuntimeError("SMS is not enabled for this number")
    body = urllib.parse.urlencode({"To": phone, "From": config.TWILIO_FROM, "Body": text}).encode()
    auth = base64.b64encode(f"{config.TWILIO_ACCOUNT_SID}:{config.TWILIO_AUTH_TOKEN}".encode()).decode()
    request = urllib.request.Request(
        f"https://api.twilio.com/2010-04-01/Accounts/{config.TWILIO_ACCOUNT_SID}/Messages.json", data=body,
        headers={"Authorization": f"Basic {auth}"})
    with urllib.request.urlopen(request, timeout=15) as response:
        if response.status >= 300:
            raise RuntimeError(f"SMS provider replied {response.status}")
    log.info("SMS sent")
