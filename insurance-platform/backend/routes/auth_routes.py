from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt
from marshmallow import ValidationError
from extensions import db, limiter
from models import User, Customer
from schemas import RegisterSchema, LoginSchema
from utils.audit import log_action

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
@limiter.limit("10 per minute")
def register():
    try:
        data = RegisterSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"error": "An account with this email already exists"}), 409

    user = User(name=data["name"], email=data["email"], role=data.get("role") or "customer")
    user.set_password(data["password"])
    db.session.add(user)
    db.session.flush()

    # Self-registering customers automatically get a linked customer profile
    if user.role == "customer":
        customer = Customer(user_id=user.id, name=user.name, email=user.email, phone=data.get("phone"))
        db.session.add(customer)

    db.session.commit()
    log_action(user.id, "created", "User", user.id, f"Registered as {user.role}")

    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role, "name": user.name})
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
@limiter.limit("20 per minute")
def login():
    try:
        data = LoginSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    user = User.query.filter_by(email=data["email"]).first()
    if not user or not user.check_password(data["password"]):
        return jsonify({"error": "Invalid email or password"}), 401
    if not user.is_active:
        return jsonify({"error": "This account has been deactivated"}), 403

    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role, "name": user.name})
    log_action(user.id, "login", "User", user.id, None)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = User.query.get_or_404(int(get_jwt_identity()))
    result = user.to_dict()
    if user.customer_profile:
        result["customer_id"] = user.customer_profile.id
    return jsonify(result), 200
