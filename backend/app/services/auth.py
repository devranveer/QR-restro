import secrets

from app.core.config import settings


def verify_dev_admin(email: str, password: str) -> bool:
    email_valid = secrets.compare_digest(
        email.strip().lower(),
        settings.DEV_ADMIN_EMAIL.strip().lower(),
    )

    password_valid = secrets.compare_digest(
        password,
        settings.DEV_ADMIN_PASSWORD,
    )

    return email_valid and password_valid