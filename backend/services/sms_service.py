"""
SMS Reminder Service (mock implementation, as specified in the bonus features).
Logs the outgoing message the same way a real gateway (Twilio/MSG91) would
accept it — swap send_sms's body for a real API call when credentials exist.
"""
import logging

logger = logging.getLogger("insurance_platform.sms")


def send_sms(phone_number, message):
    if not phone_number:
        return {"status": "skipped", "reason": "no phone number on file"}
    logger.info(f"\n----- SMS (mock gateway) -----\nTo: {phone_number}\nMessage: {message}\n-------------------------------\n")
    return {"status": "sent", "backend": "mock", "to": phone_number}


def send_premium_due_sms(phone_number, policy_number, due_date, amount):
    message = f"Reminder: Premium of Rs.{amount:.2f} for policy {policy_number} is due on {due_date}."
    return send_sms(phone_number, message)
