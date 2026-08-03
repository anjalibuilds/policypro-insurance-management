import os
import logging
from flask import Flask, jsonify
from config import config_map
from extensions import db, migrate, bcrypt, jwt, cors, cache, limiter


def create_app(env=None):
    app = Flask(__name__)
    env = env or os.environ.get("FLASK_ENV", "development")
    app.config.from_object(config_map.get(env, config_map["default"]))

    # --- Logging (bonus feature: Python logging module) ---
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )

    # --- Extensions ---
    db.init_app(app)
    migrate.init_app(app, db)
    bcrypt.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}}, supports_credentials=True)
    cache.init_app(app)
    limiter.init_app(app)

    os.makedirs(app.config["DOCUMENTS_FOLDER"], exist_ok=True)
    os.makedirs(app.config["CLAIMS_FOLDER"], exist_ok=True)
    os.makedirs(app.config["REPORTS_FOLDER"], exist_ok=True)

    # --- Blueprints ---
    from routes.auth_routes import auth_bp
    from routes.customer_routes import customer_bp
    from routes.policy_routes import policy_bp
    from routes.claim_routes import claim_bp
    from routes.premium_routes import premium_bp
    from routes.document_routes import document_bp
    from routes.report_routes import report_bp
    from routes.user_routes import user_bp

    for bp in (auth_bp, customer_bp, policy_bp, claim_bp, premium_bp, document_bp, report_bp, user_bp):
        app.register_blueprint(bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "service": "Insurance Management Platform API"}), 200

    # --- Error handlers ---
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad request"}), 400

    @app.errorhandler(500)
    def server_error(e):
        app.logger.exception("Unhandled server error")
        return jsonify({"error": "Internal server error"}), 500

    @jwt.expired_token_loader
    def expired_token(jwt_header, jwt_payload):
        return jsonify({"error": "Token has expired, please log in again"}), 401

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return jsonify({"error": "Invalid authentication token"}), 401

    @jwt.unauthorized_loader
    def missing_token(reason):
        return jsonify({"error": "Missing authentication token"}), 401

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
