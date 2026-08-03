"""
Seed script — creates the database schema and populates it with demo data:
one admin, one agent, three customers (with linked login accounts), policies,
claims, premium payments and a couple of audit log entries, so the app is
immediately explorable after setup.

Run with:  python seed.py
"""
from datetime import date, timedelta
from app import create_app
from extensions import db
from models import User, Customer, Policy, Claim, PremiumPayment, AuditLog


def run():
    app = create_app()
    with app.app_context():
        db.drop_all()
        db.create_all()

        # --- Users ---
        admin = User(name="Anjali Kumari", email="anjali@.com", role="admin")
        admin.set_password("anjali9812")

        agent = User(name="Akash Verma", email="akash@gmail.com", role="agent")
        agent.set_password("akash9812")

        cust_user1 = User(name="Dibyashree", email="dibya@gmail.com", role="customer")
        cust_user1.set_password("dibya9812")

        cust_user2 = User(name="Adarsh Kumar", email="adarsh@gmail.com", role="customer")
        cust_user2.set_password("Customer@123")

        db.session.add_all([admin, agent, cust_user1, cust_user2])
        db.session.flush()

        # --- Customers ---
        c1 = Customer(user_id=cust_user1.id, name="Dibyashree", email="dibya@gmail.com.com",
                      phone="+91 8765490876", address="Bengaluru",
                      dob=date(2005, 9, 9))
        c2 = Customer(user_id=cust_user2.id, name="Adarsh Kumar", email="adarsh@gmail.com",
                      phone="+91 8734567890", address="Delhi",
                      dob=date(1975, 11, 30))
        c3 = Customer(name="Babita Devi", email="babita@gmail.com",
                      phone="+91 9988776655", address="Kolkata",
                      dob=date(1995, 7, 20))
        db.session.add_all([c1, c2, c3])
        db.session.flush()

        # --- Policies ---
        today = date.today()
        p1 = Policy(customer_id=c1.id, policy_type="Health", premium_amount=9500,
                    start_date=today - timedelta(days=600), end_date=today + timedelta(days=165), status="active")
        p2 = Policy(customer_id=c1.id, policy_type="Vehicle", premium_amount=89000,
                    start_date=today - timedelta(days=900), end_date=today - timedelta(days=35), status="expired")
        p3 = Policy(customer_id=c2.id, policy_type="Life", premium_amount=9000,
                    start_date=today - timedelta(days=900), end_date=today + timedelta(days=275), status="active")
        p4 = Policy(customer_id=c3.id, policy_type="Home", premium_amount=6000,
                    start_date=today - timedelta(days=10), end_date=today + timedelta(days=20), status="active")
        p5 = Policy(customer_id=c3.id, policy_type="Travel", premium_amount=1500,
                    start_date=today - timedelta(days=60), end_date=today - timedelta(days=10), status="cancelled")
        db.session.add_all([p1, p2, p3, p4, p5])
        db.session.flush()

        # --- Claims ---
        cl1 = Claim(policy_id=p1.id, claim_amount=12000, reason="Hospitalization for surgery", status="pending")
        cl2 = Claim(policy_id=p3.id, claim_amount=50000, reason="Accidental disability claim",
                    status="approved", reviewed_by=agent.id, review_notes="Verified documents, approved.")
        cl3 = Claim(policy_id=p4.id, claim_amount=3000, reason="Water damage to roof", status="rejected",
                    reviewed_by=agent.id, review_notes="Damage predates policy start date.")
        db.session.add_all([cl1, cl2, cl3])

        # --- Premium payments ---
        pay1 = PremiumPayment(policy_id=p1.id, amount=8500, due_date=today + timedelta(days=15),
                               payment_status="pending")
        pay2 = PremiumPayment(policy_id=p1.id, amount=8500, due_date=today - timedelta(days=180),
                               payment_date=today - timedelta(days=182), payment_status="paid")
        pay3 = PremiumPayment(policy_id=p3.id, amount=15000, due_date=today - timedelta(days=5),
                               payment_status="overdue")
        pay4 = PremiumPayment(policy_id=p4.id, amount=6000, due_date=today - timedelta(days=8),
                               payment_date=today - timedelta(days=9), payment_status="paid")
        db.session.add_all([pay1, pay2, pay3, pay4])

        db.session.add(AuditLog(user_id=admin.id, action="created", entity_type="System", details="Database seeded"))

        db.session.commit()
        print("[OK] Database seeded successfully.")
        print("\nDemo accounts:")
        print("  Admin    -> anjali@gmail.com / anjali9812")
        print("  Agent    -> akash@gmail.com / akash9812")
        print("  Customer -> dibyashree@gmail.com / dibya9812")
        print("  Customer -> adarsh@gmail.com / Customer@123")


if __name__ == "__main__":
    run()
