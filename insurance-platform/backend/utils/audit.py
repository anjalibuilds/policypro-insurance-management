import logging
from extensions import db
from models import AuditLog

logger = logging.getLogger("insurance_platform")


def log_action(user_id, action, entity_type, entity_id=None, details=None):
    """Write an audit log row AND emit to the application logger."""
    entry = AuditLog(user_id=user_id, action=action, entity_type=entity_type,
                      entity_id=entity_id, details=details)
    db.session.add(entry)
    db.session.commit()
    logger.info(f"[AUDIT] user={user_id} action={action} entity={entity_type}#{entity_id} details={details}")
    return entry
