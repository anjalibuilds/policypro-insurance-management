from datetime import date
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from marshmallow import ValidationError
from extensions import db
from models import PremiumPayment, Policy
from schemas import PremiumSchema, PremiumPaySchema
from utils.decorators import roles_required, get_own_customer_id
from utils.audit import log_action
from services.email_service import send_premium_due_reminder
from services.sms_service import send_premium_due_sms

premium_bp = Blueprint("premiums", __name__, url_prefix="/api/premiums")


def _flag_overdue():
    today = date.today()
    overdue = PremiumPayment.query.filter(
        PremiumPayment.due_date < today, PremiumPayment.payment_status == "pending"
    ).all()
    for p in overdue:
        p.payment_status = "overdue"
    if overdue:
        db.session.commit()


@premium_bp.route("", methods=["GET"])
@jwt_required()
def list_premiums():
    _flag_overdue()
    role = get_jwt().get("role")
    status = request.args.get("status")
    policy_id = request.args.get("policy_id")
    page = int(request.args.get("page", 1))
    per_page = min(int(request.args.get("per_page", 10)), 100)

    query = PremiumPayment.query
    if status:
        query = query.filter_by(payment_status=status)
    if policy_id:
        query = query.filter_by(policy_id=policy_id)

    if role == "customer":
        # Customers only ever see premiums tied to their own policies.
        query = query.join(Policy).filter(Policy.customer_id == (get_own_customer_id() or 0))

    pagination = query.order_by(PremiumPayment.due_date.asc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "items": [p.to_dict() for p in pagination.items],
        "total": pagination.total, "page": page, "pages": pagination.pages,
    }), 200


@premium_bp.route("", methods=["POST"])
@roles_required("admin", "agent")
def create_premium():
    try:
        data = PremiumSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400
    Policy.query.get_or_404(data["policy_id"])
    premium = PremiumPayment(**data, payment_status="pending")
    db.session.add(premium)
    db.session.commit()
    log_action(int(get_jwt_identity()), "created", "PremiumPayment", premium.id, None)
    return jsonify(premium.to_dict()), 201


@premium_bp.route("/<int:premium_id>/pay", methods=["PATCH"])
@jwt_required()
def pay_premium(premium_id):
    premium = PremiumPayment.query.get_or_404(premium_id)
    if get_jwt().get("role") == "customer" and (not premium.policy or premium.policy.customer_id != get_own_customer_id()):
        return jsonify({"error": "Forbidden: you can only pay your own premiums"}), 403
    try:
        data = PremiumPaySchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    premium.payment_date = data.get("payment_date") or date.today()
    premium.payment_status = "paid"
    db.session.commit()
    log_action(int(get_jwt_identity()), "paid", "PremiumPayment", premium.id, None)
    return jsonify(premium.to_dict()), 200


@premium_bp.route("/<int:premium_id>/remind", methods=["POST"])
@roles_required("admin", "agent")
def send_reminder(premium_id):
    """Bonus feature: Email + SMS premium due reminders."""
    premium = PremiumPayment.query.get_or_404(premium_id)
    policy = premium.policy
    customer = policy.customer if policy else None
    if not customer:
        return jsonify({"error": "No customer associated with this policy"}), 400

    email_result = send_premium_due_reminder(customer.email, customer.name, policy.policy_number,
                                              premium.due_date, premium.amount)
    sms_result = send_premium_due_sms(customer.phone, policy.policy_number, premium.due_date, premium.amount)
    log_action(int(get_jwt_identity()), "reminder_sent", "PremiumPayment", premium.id, None)
    return jsonify({"email": email_result, "sms": sms_result}), 200
