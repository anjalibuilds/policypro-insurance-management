from datetime import datetime, date
from extensions import db, bcrypt


def gen_policy_number():
    import random
    return f"POL-{datetime.utcnow().strftime('%Y%m')}-{random.randint(10000, 99999)}"


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer")  # admin | agent | customer
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    customer_profile = db.relationship("Customer", backref="user", uselist=False, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode("utf-8")

    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "email": self.email,
            "role": self.role, "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Customer(db.Model):
    __tablename__ = "customers"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    dob = db.Column(db.Date, nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    address = db.Column(db.String(255), nullable=True)
    email = db.Column(db.String(160), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    policies = db.relationship("Policy", backref="customer", cascade="all, delete-orphan")
    documents = db.relationship("Document", backref="customer", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id, "user_id": self.user_id, "name": self.name,
            "dob": self.dob.isoformat() if self.dob else None,
            "phone": self.phone, "address": self.address, "email": self.email,
            "policy_count": len(self.policies),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Policy(db.Model):
    __tablename__ = "policies"
    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("customers.id"), nullable=False)
    policy_type = db.Column(db.String(60), nullable=False)  # Health, Life, Vehicle, Home, Travel
    policy_number = db.Column(db.String(40), unique=True, nullable=False, default=gen_policy_number)
    premium_amount = db.Column(db.Float, nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="active")  # active | expired | cancelled | renewed
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    claims = db.relationship("Claim", backref="policy", cascade="all, delete-orphan")
    premiums = db.relationship("PremiumPayment", backref="policy", cascade="all, delete-orphan")

    def to_dict(self):
        today = date.today()
        days_to_expiry = (self.end_date - today).days if self.end_date else None
        return {
            "id": self.id, "customer_id": self.customer_id,
            "customer_name": self.customer.name if self.customer else None,
            "policy_type": self.policy_type, "policy_number": self.policy_number,
            "premium_amount": self.premium_amount,
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "status": self.status, "days_to_expiry": days_to_expiry,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Claim(db.Model):
    __tablename__ = "claims"
    id = db.Column(db.Integer, primary_key=True)
    policy_id = db.Column(db.Integer, db.ForeignKey("policies.id"), nullable=False)
    claim_amount = db.Column(db.Float, nullable=False)
    reason = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="pending")  # pending | verified | approved | rejected
    submission_date = db.Column(db.DateTime, default=datetime.utcnow)
    reviewed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    review_notes = db.Column(db.Text, nullable=True)

    documents = db.relationship("Document", backref="claim", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id, "policy_id": self.policy_id,
            "policy_number": self.policy.policy_number if self.policy else None,
            "customer_name": self.policy.customer.name if self.policy and self.policy.customer else None,
            "claim_amount": self.claim_amount, "reason": self.reason, "status": self.status,
            "submission_date": self.submission_date.isoformat() if self.submission_date else None,
            "reviewed_by": self.reviewed_by, "review_notes": self.review_notes,
            "document_count": len(self.documents),
        }


class PremiumPayment(db.Model):
    __tablename__ = "premium_payments"
    id = db.Column(db.Integer, primary_key=True)
    policy_id = db.Column(db.Integer, db.ForeignKey("policies.id"), nullable=False)
    payment_date = db.Column(db.Date, nullable=True)
    due_date = db.Column(db.Date, nullable=True)
    amount = db.Column(db.Float, nullable=False)
    payment_status = db.Column(db.String(20), nullable=False, default="pending")  # pending | paid | overdue

    def to_dict(self):
        return {
            "id": self.id, "policy_id": self.policy_id,
            "policy_number": self.policy.policy_number if self.policy else None,
            "customer_name": self.policy.customer.name if self.policy and self.policy.customer else None,
            "payment_date": self.payment_date.isoformat() if self.payment_date else None,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "amount": self.amount, "payment_status": self.payment_status,
        }


class Document(db.Model):
    __tablename__ = "documents"
    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("customers.id"), nullable=True)
    claim_id = db.Column(db.Integer, db.ForeignKey("claims.id"), nullable=True)
    doc_category = db.Column(db.String(30), default="identity")  # identity | policy | claim
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    ocr_text = db.Column(db.Text, nullable=True)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "customer_id": self.customer_id, "claim_id": self.claim_id,
            "doc_category": self.doc_category, "file_name": self.file_name,
            "ocr_text": self.ocr_text,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
        }


class AuditLog(db.Model):
    __tablename__ = "audit_logs"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    action = db.Column(db.String(60), nullable=False)  # created | updated | deleted | approved | rejected
    entity_type = db.Column(db.String(40), nullable=False)  # Policy | Claim | Customer ...
    entity_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "user_id": self.user_id,
            "user_name": self.user.name if self.user else "System",
            "action": self.action, "entity_type": self.entity_type, "entity_id": self.entity_id,
            "details": self.details,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


AuditLog.user = db.relationship("User")
