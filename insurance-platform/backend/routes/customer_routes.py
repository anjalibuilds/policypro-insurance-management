from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from marshmallow import ValidationError
from sqlalchemy import or_
from extensions import db
from models import Customer, Policy, Claim, PremiumPayment
from schemas import CustomerSchema
from utils.decorators import roles_required
from utils.audit import log_action

customer_bp = Blueprint("customers", __name__, url_prefix="/api/customers")


@customer_bp.route("", methods=["GET"])
@jwt_required()
def list_customers():
    q = request.args.get("q", "").strip()
    page = int(request.args.get("page", 1))
    per_page = min(int(request.args.get("per_page", 10)), 100)

    query = Customer.query
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Customer.name.ilike(like), Customer.email.ilike(like), Customer.phone.ilike(like)))

    pagination = query.order_by(Customer.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "items": [c.to_dict() for c in pagination.items],
        "total": pagination.total, "page": page, "pages": pagination.pages,
    }), 200


@customer_bp.route("/<int:customer_id>", methods=["GET"])
@jwt_required()
def get_customer(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    return jsonify(customer.to_dict()), 200


@customer_bp.route("/<int:customer_id>/history", methods=["GET"])
@jwt_required()
def customer_history(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    policies = Policy.query.filter_by(customer_id=customer_id).all()
    claims = Claim.query.join(Policy).filter(Policy.customer_id == customer_id).all()
    premiums = PremiumPayment.query.join(Policy).filter(Policy.customer_id == customer_id).all()
    return jsonify({
        "customer": customer.to_dict(),
        "policies": [p.to_dict() for p in policies],
        "claims": [c.to_dict() for c in claims],
        "premiums": [p.to_dict() for p in premiums],
    }), 200


@customer_bp.route("", methods=["POST"])
@roles_required("admin", "agent")
def create_customer():
    try:
        data = CustomerSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    customer = Customer(**data)
    db.session.add(customer)
    db.session.commit()
    log_action(int(get_jwt_identity()), "created", "Customer", customer.id,
               f"Registered customer {customer.name}")
    return jsonify(customer.to_dict()), 201


@customer_bp.route("/<int:customer_id>", methods=["PUT"])
@roles_required("admin", "agent")
def update_customer(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    try:
        data = CustomerSchema(partial=True).load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    for k, v in data.items():
        setattr(customer, k, v)
    db.session.commit()
    log_action(int(get_jwt_identity()), "updated", "Customer", customer.id, f"Updated fields: {list(data.keys())}")
    return jsonify(customer.to_dict()), 200


@customer_bp.route("/<int:customer_id>", methods=["DELETE"])
@roles_required("admin")
def delete_customer(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    db.session.delete(customer)
    db.session.commit()
    log_action(int(get_jwt_identity()), "deleted", "Customer", customer_id, None)
    return jsonify({"message": "Customer deleted"}), 200
