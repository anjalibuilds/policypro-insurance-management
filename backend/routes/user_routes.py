from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from marshmallow import ValidationError
from extensions import db
from models import User
from schemas import RegisterSchema
from utils.decorators import roles_required
from utils.audit import log_action

user_bp = Blueprint("users", __name__, url_prefix="/api/users")


@user_bp.route("", methods=["GET"])
@roles_required("admin")
def list_users():
    role = request.args.get("role")
    query = User.query
    if role:
        query = query.filter_by(role=role)
    users = query.order_by(User.created_at.desc()).all()
    return jsonify([u.to_dict() for u in users]), 200


@user_bp.route("", methods=["POST"])
@roles_required("admin")
def create_employee():
    """Admins create agent/admin accounts (employee management)."""
    try:
        data = RegisterSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400
    if data.get("role") == "customer":
        return jsonify({"error": "Use /api/auth/register for customer accounts"}), 400
    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"error": "An account with this email already exists"}), 409

    user = User(name=data["name"], email=data["email"], role=data["role"])
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()
    log_action(int(get_jwt_identity()), "created", "User", user.id, f"Employee created with role {user.role}")
    return jsonify(user.to_dict()), 201


@user_bp.route("/<int:user_id>/deactivate", methods=["PATCH"])
@roles_required("admin")
def deactivate_user(user_id):
    user = User.query.get_or_404(user_id)
    user.is_active = False
    db.session.commit()
    log_action(int(get_jwt_identity()), "deactivated", "User", user.id, None)
    return jsonify(user.to_dict()), 200


@user_bp.route("/<int:user_id>/activate", methods=["PATCH"])
@roles_required("admin")
def activate_user(user_id):
    user = User.query.get_or_404(user_id)
    user.is_active = True
    db.session.commit()
    log_action(int(get_jwt_identity()), "activated", "User", user.id, None)
    return jsonify(user.to_dict()), 200
