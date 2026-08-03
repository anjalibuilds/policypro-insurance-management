import os
from flask import Blueprint, request, jsonify, send_from_directory, current_app
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from extensions import db
from models import Document, Customer
from utils.audit import log_action
from utils.decorators import get_own_customer_id
from utils.files import allowed_file, save_upload
from services.ocr_service import extract_text

document_bp = Blueprint("documents", __name__, url_prefix="/api/documents")


@document_bp.route("", methods=["GET"])
@jwt_required()
def list_documents():
    customer_id = request.args.get("customer_id")
    role = get_jwt().get("role")
    query = Document.query
    if role == "customer":
        own_id = get_own_customer_id() or 0
        query = query.filter_by(customer_id=own_id)
    elif customer_id:
        query = query.filter_by(customer_id=customer_id)
    docs = query.order_by(Document.uploaded_at.desc()).all()
    return jsonify([d.to_dict() for d in docs]), 200


@document_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_document():
    role = get_jwt().get("role")
    customer_id = request.form.get("customer_id")
    category = request.form.get("category", "identity")

    if role == "customer":
        own_id = get_own_customer_id()
        if not own_id:
            return jsonify({"error": "No customer profile found"}), 403
        customer_id = own_id
    elif not customer_id:
        return jsonify({"error": "customer_id is required"}), 400

    Customer.query.get_or_404(customer_id)

    if "file" not in request.files:
        return jsonify({"error": "No file part in request"}), 400
    file = request.files["file"]
    if file.filename == "" or not allowed_file(file.filename):
        return jsonify({"error": "Invalid or missing file. Allowed: pdf, png, jpg, jpeg, gif, docx, doc"}), 400

    original, stored, abs_path = save_upload(file, "documents")
    ocr_text = extract_text(abs_path) if abs_path.lower().endswith((".png", ".jpg", ".jpeg")) else None

    doc = Document(customer_id=customer_id, doc_category=category, file_name=original,
                    file_path=f"documents/{stored}", ocr_text=ocr_text)
    db.session.add(doc)
    db.session.commit()
    log_action(int(get_jwt_identity()), "uploaded", "Document", doc.id, f"category={category}")
    return jsonify(doc.to_dict()), 201


@document_bp.route("/<int:doc_id>/download", methods=["GET"])
@jwt_required()
def download_document(doc_id):
    doc = Document.query.get_or_404(doc_id)
    role = get_jwt().get("role")
    if role == "customer":
        own_id = get_own_customer_id()
        is_own = (doc.customer_id == own_id) or (
            doc.claim and doc.claim.policy and doc.claim.policy.customer_id == own_id
        )
        if not is_own:
            return jsonify({"error": "Forbidden: you can only download your own documents"}), 403

    directory = current_app.config["UPLOAD_FOLDER"]
    return send_from_directory(directory, doc.file_path, as_attachment=True, download_name=doc.file_name)


@document_bp.route("/<int:doc_id>", methods=["DELETE"])
@jwt_required()
def delete_document(doc_id):
    doc = Document.query.get_or_404(doc_id)
    role = get_jwt().get("role")
    if role == "customer":
        own_id = get_own_customer_id()
        is_own = (doc.customer_id == own_id) or (
            doc.claim and doc.claim.policy and doc.claim.policy.customer_id == own_id
        )
        if not is_own:
            return jsonify({"error": "Forbidden: you can only delete your own documents"}), 403

    abs_path = os.path.join(current_app.config["UPLOAD_FOLDER"], doc.file_path)
    if os.path.exists(abs_path):
        os.remove(abs_path)
    db.session.delete(doc)
    db.session.commit()
    log_action(int(get_jwt_identity()), "deleted", "Document", doc_id, None)
    return jsonify({"message": "Document deleted"}), 200
