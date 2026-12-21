
import secrets

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.connection import get_db
from app.schemas.restaurant import (
    RestaurantSetupRequest,
    RestaurantSetupResponse,
)
from app.services.restaurant_setup import (
    RestaurantAlreadySetupError,
    setup_restaurant,
)


router = APIRouter(
    prefix="/setup",
    tags=["Initial Restaurant Setup"],
)


@router.post(
    "/restaurant",
    response_model=RestaurantSetupResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_restaurant(
    data: RestaurantSetupRequest,
    x_setup_secret: str = Header(..., alias="X-Setup-Secret"),
    db: Session = Depends(get_db),
):
    # Verify private setup secret.
    if not secrets.compare_digest(
        x_setup_secret,
        settings.INITIAL_SETUP_SECRET,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid setup secret.",
        )

    try:
        restaurant, owner = setup_restaurant(db, data)

    except RestaurantAlreadySetupError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Restaurant setup has already been completed.",
        )

    return RestaurantSetupResponse(
        message="Restaurant and owner account created successfully.",
        restaurant_id=str(restaurant.id),
        restaurant_name=restaurant.name,
        owner_email=owner.email,
        role=owner.role,
    )
