"""
Email Notification Service
---------------------------
Ships with a 'console' backend (prints/logs the email — safe for dev/demo,
no SMTP credentials required) and an 'smtp' backend for real sending via
Flask-Mail once MAIL_* env vars are configured. Swapping backends requires
no changes to calling code.
"""
import logging
from flask import current_app

logger = logging.getLogger("insurance_platform.email")


def send_email(to, subject, body):
    backend = current_app.config.get("MAIL_BACKEND", "console")
    if backend == "console":
        logger.info(f"\n----- EMAIL (console backend) -----\nTo: {to}\nSubject: {subject}\n\n{body}\n------------------------------------\n")
        return {"status": "sent", "backend": "console"}
    else:
        from flask_mail import Mail, Message
        mail = Mail(current_app)
        msg = Message(subject=subject, recipients=[to], body=body,
                      sender=current_app.config["MAIL_DEFAULT_SENDER"])
        mail.send(msg)
        return {"status": "sent", "backend": "smtp"}


def send_premium_due_reminder(customer_email, customer_name, policy_number, due_date, amount):
    subject = f"Premium Due Reminder — Policy {policy_number}"
    body = (f"Dear {customer_name},\n\nYour premium payment of ₹{amount:.2f} for policy "
            f"{policy_number} is due on {due_date}. Please make the payment before the due date "
            f"to keep your policy active.\n\n— Insurance Management Platform")
    return send_email(customer_email, subject, body)


def send_claim_status_update(customer_email, customer_name, policy_number, status):
    subject = f"Claim Update — Policy {policy_number}"
    body = (f"Dear {customer_name},\n\nYour claim on policy {policy_number} has been marked as "
            f"'{status}'. Log in to the platform to view details.\n\n— Insurance Management Platform")
    return send_email(customer_email, subject, body)
