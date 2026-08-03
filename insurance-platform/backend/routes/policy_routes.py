from datetime import date, timedelta
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from marshmallow import ValidationError
from extensions import db
from models import Policy, Customer
from schemas import PolicySchema
from utils.decorators import roles_required, get_own_customer_id
from utils.audit import log_action
from services.qr_service import generate_policy_qr
from services.pdf_service import generate_policy_certificate_pdf

policy_bp = Blueprint("policies", __name__, url_prefix="/api/policies")


def _refresh_expired_statuses():
    """Auto-flag policies whose end_date has passed (Policy Expiry logic)."""
    today = date.today()
    expired = Policy.query.filter(Policy.end_date < today, Policy.status == "active").all()
    for p in expired:
        p.status = "expired"
    if expired:
        db.session.commit()


@policy_bp.route("", methods=["GET"])
@jwt_required()
def list_policies():
    _refresh_expired_statuses()
    role = get_jwt().get("role")
    status = request.args.get("status")
    customer_id = request.args.get("customer_id")
    page = int(request.args.get("page", 1))
    per_page = min(int(request.args.get("per_page", 10)), 100)

    query = Policy.query
    if status:
        query = query.filter_by(status=status)

    if role == "customer":
        # Customers only ever see their own policies, no matter what customer_id is passed.
        query = query.filter_by(customer_id=get_own_customer_id() or 0)
    elif customer_id:
        query = query.filter_by(customer_id=customer_id)

    pagination = query.order_by(Policy.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "items": [p.to_dict() for p in pagination.items],
        "total": pagination.total, "page": page, "pages": pagination.pages,
    }), 200


@policy_bp.route("/expiring-soon", methods=["GET"])
@jwt_required()
def expiring_soon():
    days = int(request.args.get("days", 30))
    today = date.today()
    cutoff = today + timedelta(days=days)
    query = Policy.query.filter(Policy.end_date.between(today, cutoff), Policy.status == "active")
    if get_jwt().get("role") == "customer":
        query = query.filter(Policy.customer_id == (get_own_customer_id() or 0))
    return jsonify([p.to_dict() for p in query.all()]), 200


@policy_bp.route("/<int:policy_id>", methods=["GET"])
@jwt_required()
def get_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    if get_jwt().get("role") == "customer" and policy.customer_id != get_own_customer_id():
        return jsonify({"error": "Forbidden: you can only view your own policies"}), 403
    return jsonify(policy.to_dict()), 200


@policy_bp.route("", methods=["POST"])
@roles_required("admin", "agent")
def create_policy():
    try:
        data = PolicySchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    Customer.query.get_or_404(data["customer_id"])
    if data["end_date"] <= data["start_date"]:
        return jsonify({"error": "End date must be after start date"}), 400

    policy = Policy(**data)
    db.session.add(policy)
    db.session.commit()
    log_action(int(get_jwt_identity()), "created", "Policy", policy.id, f"Created policy {policy.policy_number}")
    return jsonify(policy.to_dict()), 201


@policy_bp.route("/<int:policy_id>", methods=["PUT"])
@roles_required("admin", "agent")
def update_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    try:
        data = PolicySchema(partial=True).load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400
    for k, v in data.items():
        setattr(policy, k, v)
    db.session.commit()
    log_action(int(get_jwt_identity()), "updated", "Policy", policy.id, f"Updated fields: {list(data.keys())}")
    return jsonify(policy.to_dict()), 200


@policy_bp.route("/<int:policy_id>/renew", methods=["POST"])
@roles_required("admin", "agent")
def renew_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    duration = (policy.end_date - policy.start_date).days
    policy.start_date = date.today()
    policy.end_date = date.today() + timedelta(days=duration)
    policy.status = "active"
    db.session.commit()
    log_action(int(get_jwt_identity()), "renewed", "Policy", policy.id, f"Renewed until {policy.end_date}")
    return jsonify(policy.to_dict()), 200


@policy_bp.route("/<int:policy_id>/cancel", methods=["POST"])
@roles_required("admin", "agent")
def cancel_policy(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    policy.status = "cancelled"
    db.session.commit()
    log_action(int(get_jwt_identity()), "cancelled", "Policy", policy.id, None)
    return jsonify(policy.to_dict()), 200


@policy_bp.route("/<int:policy_id>/qr", methods=["GET"])
@jwt_required()
def policy_qr(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    if get_jwt().get("role") == "customer" and policy.customer_id != get_own_customer_id():
        return jsonify({"error": "Forbidden: you can only view your own policies"}), 403
    qr_data_uri = generate_policy_qr(policy)
    return jsonify({"qr_code": qr_data_uri}), 200


@policy_bp.route("/<int:policy_id>/certificate", methods=["GET"])
@jwt_required()
def policy_certificate(policy_id):
    policy = Policy.query.get_or_404(policy_id)
    if get_jwt().get("role") == "customer" and policy.customer_id != get_own_customer_id():
        return jsonify({"error": "Forbidden: you can only view your own policies"}), 403
    qr_data_uri = generate_policy_qr(policy)
    path = generate_policy_certificate_pdf(policy.to_dict(), qr_data_uri)
    return send_file(path, as_attachment=True, download_name=f"{policy.policy_number}_certificate.pdf")
