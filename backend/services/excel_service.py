import os
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from flask import current_app

HEADER_FILL = PatternFill(start_color="0F2438", end_color="0F2438", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True)


def _autofit(ws):
    for col in ws.columns:
        length = max(len(str(cell.value)) if cell.value is not None else 0 for cell in col)
        ws.column_dimensions[col[0].column_letter].width = min(max(length + 2, 10), 40)


def _write_sheet(ws, headers, rows):
    ws.append(headers)
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center")
    for row in rows:
        ws.append(row)
    _autofit(ws)


def generate_business_report_excel(policies, claims, premiums, customers):
    folder = current_app.config["REPORTS_FOLDER"]
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"business_report_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.xlsx")

    wb = Workbook()
    ws1 = wb.active
    ws1.title = "Policies"
    _write_sheet(ws1, ["Policy #", "Customer", "Type", "Premium", "Start", "End", "Status"],
                 [[p["policy_number"], p["customer_name"], p["policy_type"], p["premium_amount"],
                   p["start_date"], p["end_date"], p["status"]] for p in policies])

    ws2 = wb.create_sheet("Claims")
    _write_sheet(ws2, ["Policy #", "Customer", "Amount", "Reason", "Status", "Submitted"],
                 [[c["policy_number"], c["customer_name"], c["claim_amount"], c["reason"],
                   c["status"], c["submission_date"]] for c in claims])

    ws3 = wb.create_sheet("Premium Payments")
    _write_sheet(ws3, ["Policy #", "Customer", "Amount", "Due Date", "Paid Date", "Status"],
                 [[p["policy_number"], p["customer_name"], p["amount"], p["due_date"],
                   p["payment_date"], p["payment_status"]] for p in premiums])

    ws4 = wb.create_sheet("Customers")
    _write_sheet(ws4, ["Name", "Email", "Phone", "Policies", "Joined"],
                 [[c["name"], c["email"], c["phone"], c["policy_count"], c["created_at"]] for c in customers])

    wb.save(path)
    return path
