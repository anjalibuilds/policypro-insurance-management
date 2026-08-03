from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from marshmallow import ValidationError
from extensions import db
from models import Claim, Policy, Document
from schemas import ClaimSchema, ClaimReviewSchema
from utils.decorators import roles_required, get_own_customer_id
from utils.audit import log_action
from utils.files import allowed_file, save_upload
from services.email_service import send_claim_status_update
from services.ocr_service import extract_text

claim_bp = Blueprint("claims", __name__, url_prefix="/api/claims")


@claim_bp.route("", methods=["GET"])
@jwt_required()
def list_claims():
    role = get_jwt().get("role")
    status = request.args.get("status")
    policy_id = request.args.get("policy_id")
    page = int(request.args.get("page", 1))
    per_page = min(int(request.args.get("per_page", 10)), 100)

    query = Claim.query
    if status:
        query = query.filter_by(status=status)
    if policy_id:
        query = query.filter_by(policy_id=policy_id)

    if role == "customer":
        # Customers only ever see claims tied to their own policies.
        query = query.join(Policy).filter(Policy.customer_id == (get_own_customer_id() or 0))

    pagination = query.order_by(Claim.submission_date.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "items": [c.to_dict() for c in pagination.items],
        "total": pagination.total, "page": page, "pages": pagination.pages,
    }), 200


@claim_bp.route("/<int:claim_id>", methods=["GET"])
@jwt_required()
def get_claim(claim_id):
    claim = Claim.query.get_or_404(claim_id)
    if get_jwt().get("role") == "customer" and (not claim.policy or claim.policy.customer_id != get_own_customer_id()):
        return jsonify({"error": "Forbidden: you can only view your own claims"}), 403
    result = claim.to_dict()
    result["documents"] = [d.to_dict() for d in claim.documents]
    return jsonify(result), 200


@claim_bp.route("", methods=["POST"])
@jwt_required()
def submit_claim():
    try:
        data = ClaimSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    policy = Policy.query.get_or_404(data["policy_id"])
    if get_jwt().get("role") == "customer" and policy.customer_id != get_own_customer_id():
        return jsonify({"error": "Forbidden: you can only submit claims for your own policies"}), 403
    if policy.status != "active":
        return jsonify({"error": "Claims can only be submitted for active policies"}), 400

    claim = Claim(**data)
    db.session.add(claim)
    db.session.commit()
    log_action(int(get_jwt_identity()), "created", "Claim", claim.id, f"Claim for policy {policy.policy_number}")
    return jsonify(claim.to_dict()), 201


@claim_bp.route("/<int:claim_id>/documents", methods=["POST"])
@jwt_required()
def upload_claim_document(claim_id):
    claim = Claim.query.get_or_404(claim_id)
    if get_jwt().get("role") == "customer" and (not claim.policy or claim.policy.customer_id != get_own_customer_id()):
        return jsonify({"error": "Forbidden: you can only attach documents to your own claims"}), 403
    if "file" not in request.files:
        return jsonify({"error": "No file part in request"}), 400
    file = request.files["file"]
    if file.filename == "" or not allowed_file(file.filename):
        return jsonify({"error": "Invalid or missing file"}), 400

    original, stored, abs_path = save_upload(file, "claims")
    ocr_text = extract_text(abs_path) if abs_path.lower().endswith((".png", ".jpg", ".jpeg")) else None

    doc = Document(claim_id=claim.id, doc_category="claim", file_name=original,
                    file_path=f"claims/{stored}", ocr_text=ocr_text)
    db.session.add(doc)
    db.session.commit()
    log_action(int(get_jwt_identity()), "uploaded", "Document", doc.id, f"Attached to claim {claim.id}")
    return jsonify(doc.to_dict()), 201


@claim_bp.route("/<int:claim_id>/review", methods=["PATCH"])
@roles_required("admin", "agent")
def review_claim(claim_id):
    claim = Claim.query.get_or_404(claim_id)
    try:
        data = ClaimReviewSchema().load(request.get_json(force=True) or {})
    except ValidationError as err:
        return jsonify({"error": "Validation failed", "details": err.messages}), 400

    claim.status = data["status"]
    claim.review_notes = data.get("review_notes")
    claim.reviewed_by = int(get_jwt_identity())
    db.session.commit()

    customer = claim.policy.customer if claim.policy else None
    if customer:
        send_claim_status_update(customer.email, customer.name, claim.policy.policy_number, claim.status)

    log_action(int(get_jwt_identity()), data["status"], "Claim", claim.id, data.get("review_notes"))
    return jsonify(claim.to_dict()), 200
