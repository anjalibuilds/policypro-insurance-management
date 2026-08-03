from marshmallow import Schema, fields, validate


class RegisterSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6))
    role = fields.Str(validate=validate.OneOf(["admin", "agent", "customer"]), load_default="customer")
    phone = fields.Str(load_default=None)


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)


class CustomerSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    dob = fields.Date(allow_none=True)
    phone = fields.Str(allow_none=True)
    address = fields.Str(allow_none=True)
    email = fields.Email(required=True)


class PolicySchema(Schema):
    customer_id = fields.Int(required=True)
    policy_type = fields.Str(required=True, validate=validate.OneOf(
        ["Health", "Life", "Vehicle", "Home", "Travel"]))
    premium_amount = fields.Float(required=True, validate=validate.Range(min=0.01))
    start_date = fields.Date(required=True)
    end_date = fields.Date(required=True)


class ClaimSchema(Schema):
    policy_id = fields.Int(required=True)
    claim_amount = fields.Float(required=True, validate=validate.Range(min=0.01))
    reason = fields.Str(required=True, validate=validate.Length(min=5))


class ClaimReviewSchema(Schema):
    status = fields.Str(required=True, validate=validate.OneOf(["verified", "approved", "rejected"]))
    review_notes = fields.Str(allow_none=True)


class PremiumSchema(Schema):
    policy_id = fields.Int(required=True)
    amount = fields.Float(required=True, validate=validate.Range(min=0.01))
    due_date = fields.Date(required=True)


class PremiumPaySchema(Schema):
    payment_date = fields.Date(load_default=None)
