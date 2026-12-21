from fastapi import HTTPException, Request, status

from app.core.config import settings
from app.utils.jwt import verify_access_token


def get_current_admin(request: Request) -> str:
    token = request.cookies.get("access_token")

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    try:
        payload = verify_access_token(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )

    email = payload.get("sub")

    if (
        not isinstance(email, str)
        or email.strip().lower() != settings.DEV_ADMIN_EMAIL.strip().lower()
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )

    return email