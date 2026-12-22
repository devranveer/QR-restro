
from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.core.config import settings
from app.core.auth import get_current_admin
from app.schemas.auth import LoginRequest
from app.services.auth import verify_dev_admin
from app.utils.jwt import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
def login(data: LoginRequest, response: Response):

    if not verify_dev_admin(data.email, data.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(data.email)

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )

    return {
        "message": "Login successful",
        "email": data.email,
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )

    return {"message": "Logout successful"}


@router.get("/me")
def get_admin_profile(
    email: str = Depends(get_current_admin),
):
    return {
        "authenticated": True,
        "email": email,
        "role": "OWNER",
    }
