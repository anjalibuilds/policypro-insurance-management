import qrcode
import io
import base64


def generate_policy_qr(policy):
    """Generate a QR code (base64 PNG) encoding policy verification data."""
    payload = (
        f"POLICY VERIFICATION\n"
        f"Number: {policy.policy_number}\n"
        f"Type: {policy.policy_type}\n"
        f"Holder: {policy.customer.name if policy.customer else 'N/A'}\n"
        f"Status: {policy.status}\n"
        f"Valid: {policy.start_date} to {policy.end_date}"
    )
    img = qrcode.make(payload)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{encoded}"
