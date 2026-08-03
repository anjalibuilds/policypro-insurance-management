from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt, get_jwt_identity


def get_own_customer_id():
    """
    Resolve the Customer.id linked to the currently authenticated user.
    Used to scope 'customer' role users to only their own policies/claims/premiums.
    Returns None if the user has no linked customer profile.
    Must be called after verify_jwt_in_request() (e.g. inside a @jwt_required() view).
    """
    from models import Customer  # local import avoids circular import at module load time
    try:
        identity = get_jwt_identity()
        if identity is None:
            return None
        user_id = int(identity)
        customer = Customer.query.filter_by(user_id=user_id).first()
        return customer.id if customer else None
    except (ValueError, TypeError):
        return None


def roles_required(*roles):
    """Restrict an endpoint to one or more roles, e.g. @roles_required('admin', 'agent')"""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            if claims.get("role") not in roles:
                return jsonify({"error": "Forbidden: insufficient role permissions"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def jwt_required_custom(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        return fn(*args, **kwargs)
    return wrapper
