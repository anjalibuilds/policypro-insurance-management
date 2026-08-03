from datetime import date, timedelta
from flask import Blueprint, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from sqlalchemy import func, extract
from extensions import db
from models import Policy, Claim, PremiumPayment, Customer, AuditLog, User
from utils.decorators import roles_required
from services.pdf_service import generate_business_report_pdf
from services.excel_service import generate_business_report_excel

report_bp = Blueprint("reports", __name__, url_prefix="/api/reports")


def _admin_dashboard():
    """Business-wide overview: revenue, headcount, portfolio health, growth."""
    active_policies = Policy.query.filter_by(status="active").count()
    expired_policies = Policy.query.filter_by(status="expired").count()
    cancelled_policies = Policy.query.filter_by(status="cancelled").count()
    total_customers = Customer.query.count()
    total_employees = User.query.filter(User.role.in_(["admin", "agent"])).count()

    claim_counts = dict(db.session.query(Claim.status, func.count(Claim.id)).group_by(Claim.status).all())
    total_premium_collected = db.session.query(func.sum(PremiumPayment.amount)).filter(
        PremiumPayment.payment_status == "paid"
    ).scalar() or 0
    overdue_amount = db.session.query(func.sum(PremiumPayment.amount)).filter(
        PremiumPayment.payment_status == "overdue"
    ).scalar() or 0

    six_months_ago = date.today() - timedelta(days=180)
    growth_rows = db.session.query(
        extract("year", Customer.created_at).label("y"),
        extract("month", Customer.created_at).label("m"),
        func.count(Customer.id)
    ).filter(Customer.created_at >= six_months_ago).group_by("y", "m").order_by("y", "m").all()
    customer_growth = [{"period": f"{int(y)}-{int(m):02d}", "count": c} for y, m, c in growth_rows if y is not None and m is not None]

    type_rows = db.session.query(Policy.policy_type, func.count(Policy.id)).group_by(Policy.policy_type).all()
    policy_type_breakdown = [{"type": t, "count": c} for t, c in type_rows]

    return {
        "role": "admin",
        "active_policies": active_policies,
        "expired_policies": expired_policies,
        "cancelled_policies": cancelled_policies,
        "total_customers": total_customers,
        "total_employees": total_employees,
        "claim_counts": claim_counts,
        "total_premium_collected": total_premium_collected,
        "overdue_amount": overdue_amount,
        "customer_growth": customer_growth,
        "policy_type_breakdown": policy_type_breakdown,
    }


def _agent_dashboard():
    """Operational queue: what the agent needs to action today — verify, review, follow up."""
    total_customers = Customer.query.count()
    active_policies = Policy.query.filter_by(status="active").count()
    expiring_soon = Policy.query.filter(
        Policy.status == "active", Policy.end_date.between(date.today(), date.today() + timedelta(days=30))
    ).count()

    claim_counts = dict(db.session.query(Claim.status, func.count(Claim.id)).group_by(Claim.status).all())
    pending_claims = Claim.query.filter_by(status="pending").order_by(Claim.submission_date.desc()).limit(6).all()

    overdue_premiums = PremiumPayment.query.filter_by(payment_status="overdue").order_by(
        PremiumPayment.due_date.asc()
    ).limit(6).all()

    return {
        "role": "agent",
        "total_customers": total_customers,
        "active_policies": active_policies,
        "expiring_soon": expiring_soon,
        "claim_counts": claim_counts,
        "pending_claims": [c.to_dict() for c in pending_claims],
        "overdue_premiums": [p.to_dict() for p in overdue_premiums],
    }


def _customer_dashboard(user_id):
    """Personal snapshot, scoped strictly to this customer's own records."""
    customer = Customer.query.filter_by(user_id=user_id).first()
    if not customer:
        return {"role": "customer", "no_profile": True}

    policies = Policy.query.filter_by(customer_id=customer.id).all()
    policy_ids = [p.id for p in policies]

    active_policies = sum(1 for p in policies if p.status == "active")
    upcoming_premiums = PremiumPayment.query.filter(
        PremiumPayment.policy_id.in_(policy_ids), PremiumPayment.payment_status.in_(["pending", "overdue"])
    ).order_by(PremiumPayment.due_date.asc()).all() if policy_ids else []

    claims = Claim.query.filter(Claim.policy_id.in_(policy_ids)).order_by(
        Claim.submission_date.desc()
    ).all() if policy_ids else []

    return {
        "role": "customer",
        "customer_name": customer.name,
        "active_policies": active_policies,
        "total_policies": len(policies),
        "policies": [p.to_dict() for p in policies],
        "upcoming_premiums": [p.to_dict() for p in upcoming_premiums],
        "claims": [c.to_dict() for c in claims],
        "pending_claims": sum(1 for c in claims if c.status == "pending"),
    }


@report_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def dashboard():
    role = get_jwt().get("role")
    if role == "admin":
        payload = _admin_dashboard()
    elif role == "agent":
        payload = _agent_dashboard()
    else:
        payload = _customer_dashboard(int(get_jwt_identity()))
    return jsonify(payload), 200


@report_bp.route("/audit-logs", methods=["GET"])
@roles_required("admin")
def audit_logs():
    logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(200).all()
    return jsonify([l.to_dict() for l in logs]), 200


def _stats_and_snapshots():
    stats = {
        "Active Policies": Policy.query.filter_by(status="active").count(),
        "Expired Policies": Policy.query.filter_by(status="expired").count(),
        "Total Customers": Customer.query.count(),
        "Total Claims": Claim.query.count(),
        "Premium Collected": f"₹{(db.session.query(func.sum(PremiumPayment.amount)).filter(PremiumPayment.payment_status=='paid').scalar() or 0):.2f}",
    }
    policies = [p.to_dict() for p in Policy.query.order_by(Policy.created_at.desc()).limit(50).all()]
    claims = [c.to_dict() for c in Claim.query.order_by(Claim.submission_date.desc()).limit(50).all()]
    premiums = [p.to_dict() for p in PremiumPayment.query.order_by(PremiumPayment.due_date.desc()).limit(50).all()]
    customers = [c.to_dict() for c in Customer.query.order_by(Customer.created_at.desc()).limit(50).all()]
    return stats, policies, claims, premiums, customers


@report_bp.route("/export/pdf", methods=["GET"])
@roles_required("admin", "agent")
def export_pdf():
    stats, policies, claims, _, _ = _stats_and_snapshots()
    path = generate_business_report_pdf(stats, policies, claims)
    return send_file(path, as_attachment=True, download_name="business_report.pdf")


@report_bp.route("/export/excel", methods=["GET"])
@roles_required("admin", "agent")
def export_excel():
    _, policies, claims, premiums, customers = _stats_and_snapshots()
    path = generate_business_report_excel(policies, claims, premiums, customers)
    return send_file(path, as_attachment=True, download_name="business_report.xlsx")
