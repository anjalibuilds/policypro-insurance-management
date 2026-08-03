import os
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from flask import current_app

NAVY = colors.HexColor("#0F2438")
GOLD = colors.HexColor("#B8863A")


def _doc_setup(filename):
    folder = current_app.config["REPORTS_FOLDER"]
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename)
    doc = SimpleDocTemplate(path, pagesize=A4, topMargin=20 * mm, bottomMargin=20 * mm)
    return doc, path


def _header(title):
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleStyle", parent=styles["Title"], textColor=NAVY, fontSize=20)
    sub_style = ParagraphStyle("SubStyle", parent=styles["Normal"], textColor=colors.grey, fontSize=9)
    elements = [
        Paragraph("Insurance Management Platform", title_style),
        Paragraph(title, ParagraphStyle("H2", parent=styles["Heading2"], textColor=GOLD)),
        Paragraph(f"Generated on {datetime.utcnow().strftime('%d %b %Y, %H:%M UTC')}", sub_style),
        Spacer(1, 10 * mm),
    ]
    return elements


def _table(data, col_widths=None):
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D8DCE1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F6F8")]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t


def generate_business_report_pdf(stats, policies, claims):
    doc, path = _doc_setup(f"business_report_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.pdf")
    elements = _header("Monthly Business Report")

    summary_data = [["Metric", "Value"]] + [[k, str(v)] for k, v in stats.items()]
    elements.append(_table(summary_data, col_widths=[300, 150]))
    elements.append(Spacer(1, 10 * mm))

    styles = getSampleStyleSheet()
    elements.append(Paragraph("Recent Policies", ParagraphStyle("H3", parent=styles["Heading3"], textColor=NAVY)))
    elements.append(Spacer(1, 3 * mm))
    policy_data = [["Policy #", "Customer", "Type", "Premium", "Status"]] + [
        [p["policy_number"], p["customer_name"], p["policy_type"], f"₹{p['premium_amount']:.0f}", p["status"]]
        for p in policies
    ]
    elements.append(_table(policy_data))
    elements.append(Spacer(1, 10 * mm))

    elements.append(Paragraph("Recent Claims", ParagraphStyle("H3b", parent=styles["Heading3"], textColor=NAVY)))
    elements.append(Spacer(1, 3 * mm))
    claim_data = [["Policy #", "Customer", "Amount", "Status"]] + [
        [c["policy_number"], c["customer_name"], f"₹{c['claim_amount']:.0f}", c["status"]]
        for c in claims
    ]
    elements.append(_table(claim_data))

    doc.build(elements)
    return path


def generate_policy_certificate_pdf(policy_dict, qr_data_uri=None):
    import base64
    from reportlab.platypus import Image as RLImage
    doc, path = _doc_setup(f"policy_certificate_{policy_dict['policy_number']}.pdf")
    elements = _header("Policy Certificate")
    styles = getSampleStyleSheet()

    rows = [
        ["Policy Number", policy_dict["policy_number"]],
        ["Policy Type", policy_dict["policy_type"]],
        ["Policyholder", policy_dict["customer_name"]],
        ["Premium Amount", f"₹{policy_dict['premium_amount']:.2f}"],
        ["Start Date", policy_dict["start_date"]],
        ["End Date", policy_dict["end_date"]],
        ["Status", policy_dict["status"].upper()],
    ]
    elements.append(_table(rows, col_widths=[180, 270]))
    elements.append(Spacer(1, 10 * mm))

    tmp_path = None
    try:
        if qr_data_uri:
            img_bytes = base64.b64decode(qr_data_uri.split(",")[1])
            tmp_path = path + ".qr.png"
            with open(tmp_path, "wb") as f:
                f.write(img_bytes)
            elements.append(Paragraph("Scan to verify this policy:", styles["Normal"]))
            elements.append(Spacer(1, 3 * mm))
            elements.append(RLImage(tmp_path, width=35 * mm, height=35 * mm))

        doc.build(elements)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
    return path
