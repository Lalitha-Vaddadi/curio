from email.message import EmailMessage
from email.utils import parseaddr
import logging
import smtplib
import time
from typing import Optional, Tuple

import httpx

from app.config import get_settings

logger = logging.getLogger("curio.email")


def _extract_provider_error(resp: httpx.Response, provider: str) -> str:
    """Return a concise, secret-free failure reason from an email API response."""
    detail = ""
    try:
        data = resp.json()
        if isinstance(data, dict):
            detail = str(data.get("message") or data.get("error") or data.get("code") or "")
    except Exception:
        detail = (resp.text or "")[:180]
    lowered = detail.lower()
    if provider == "Resend" and (
        "testing emails" in lowered
        or "own email address" in lowered
        or "verify a domain" in lowered
        or resp.status_code == 403
    ):
        return (
            "Resend blocked delivery: onboarding@resend.dev only sends to your own Resend account email "
            "until a domain is verified (or switch to Brevo API key)."
        )
    return f"{provider} rejected delivery (HTTP {resp.status_code}): {detail[:140]}".strip()


def _post_with_retry(url: str, headers: dict, json_payload: dict) -> httpx.Response:
    """Retry once on transient network timeouts, 429 rate limits, or 5xx upstream errors."""
    last_exc: Optional[Exception] = None
    for attempt in range(2):
        try:
            resp = httpx.post(url, headers=headers, json=json_payload, timeout=15.0)
            if resp.status_code not in {429, 500, 502, 503, 504} or attempt == 1:
                return resp
            time.sleep(0.8)
        except (httpx.TimeoutException, httpx.TransportError) as exc:
            last_exc = exc
            if attempt == 0:
                time.sleep(0.8)
                continue
            raise
    assert last_exc is not None
    raise last_exc


def send_verification_email_with_status(
    to_email: str, display_name: str, code: str
) -> Tuple[bool, Optional[str], Optional[str]]:
    """Send 6-digit verification email via Resend HTTPS, Brevo HTTPS, or SMTP.

    Returns (email_sent, dev_code_if_dev_mode, error_reason_if_failed).
    """
    settings = get_settings()
    subject = f"Curio verification code: {code}"
    text_body = (
        f"Hi {display_name},\n\n"
        f"Welcome to Curio — Explore things that interest you.\n\n"
        f"Your 6-digit verification code is: {code}\n"
        f"This code expires in 15 minutes.\n"
    )
    html_body = (
        f"<div style='font-family:sans-serif;padding:24px;background:#FAF7F0;color:#141413;border:1.5px solid #D6CFC0;border-radius:16px'>"
        f"<h2 style='margin:0 0 6px;color:#141413'>Curio</h2>"
        f"<p style='color:#545149;margin:0 0 18px;font-style:italic'>Explore things that interest you.</p>"
        f"<p style='margin:0 0 12px'>Hi {display_name}, your 6-digit verification code is:</p>"
        f"<div style='display:inline-block;padding:10px 18px;background:#FACC15;border:1.5px solid #141413;border-radius:12px;font-size:28px;font-weight:800;letter-spacing:6px;color:#141413'>{code}</div>"
        f"<p style='color:#545149;font-size:12px;margin-top:16px'>This code expires in 15 minutes.</p></div>"
    )

    last_error: Optional[str] = None

    # 1. Resend HTTP API (works over HTTPS port 443 on Render free tier)
    if settings.resend_api_key:
        try:
            resp = _post_with_retry(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json_payload={
                    "from": settings.smtp_from or "Curio <onboarding@resend.dev>",
                    "to": [to_email],
                    "subject": subject,
                    "html": html_body,
                    "text": text_body,
                },
            )
            if resp.is_success:
                return True, None, None
            last_error = _extract_provider_error(resp, "Resend")
            logger.error("Resend email delivery failed (%s): %s", resp.status_code, resp.text[:300])
        except Exception as exc:
            last_error = f"Resend request error: {exc}"
            logger.error("Resend email delivery failed: %s", exc)

    # 2. Brevo HTTP API (works over HTTPS port 443, 300 free/day, works with single verified Gmail/sender)
    if settings.brevo_api_key:
        try:
            parsed_name, parsed_email = parseaddr(settings.smtp_from or "")
            sender_email = parsed_email if "@" in parsed_email else "noreply@curio.app"
            sender_name = parsed_name or "Curio"
            resp = _post_with_retry(
                "https://api.brevo.com/v3/smtp/email",
                headers={
                    "api-key": settings.brevo_api_key,
                    "Content-Type": "application/json",
                },
                json_payload={
                    "sender": {"name": sender_name, "email": sender_email},
                    "to": [{"email": to_email, "name": display_name}],
                    "subject": subject,
                    "htmlContent": html_body,
                    "textContent": text_body,
                },
            )
            if resp.is_success:
                return True, None, None
            last_error = _extract_provider_error(resp, "Brevo")
            logger.error("Brevo email delivery failed (%s): %s", resp.status_code, resp.text[:300])
        except Exception as exc:
            last_error = f"Brevo request error: {exc}"
            logger.error("Brevo email delivery failed: %s", exc)

    # 3. Standard SMTP (note: Render free tier blocks outbound SMTP ports)
    if settings.smtp_host:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.smtp_from
            msg["To"] = to_email
            msg.set_content(text_body)
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
                server.starttls()
                if settings.smtp_user and settings.smtp_password:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
            return True, None, None
        except Exception as exc:
            last_error = f"SMTP delivery failed (Render free tier blocks outbound SMTP): {exc}"
            logger.error("SMTP email delivery failed: %s", exc)

    if not last_error:
        last_error = "No email provider configured (set BREVO_API_KEY or RESEND_API_KEY on Render)."

    logger.info("Email not delivered for %s: %s", to_email, last_error)
    if settings.app_env == "development":
        return False, code, last_error
    return False, None, last_error


def send_verification_email(to_email: str, display_name: str, code: str) -> Tuple[bool, Optional[str]]:
    """Backward-compatible wrapper returning (email_sent, dev_code)."""
    sent, dev_code, _ = send_verification_email_with_status(to_email, display_name, code)
    return sent, dev_code
