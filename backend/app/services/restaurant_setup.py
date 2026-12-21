
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant
from app.models.admin_user import AdminUser
from app.schemas.restaurant import RestaurantSetupRequest
from app.utils.security import hash_password


# Fixed PostgreSQL advisory-lock key for initial setup.
SETUP_LOCK_KEY = 82461937


class RestaurantAlreadySetupError(Exception):
    """Raised when a restaurant has already been registered."""


def setup_restaurant(
    db: Session,
    data: RestaurantSetupRequest,
) -> tuple[Restaurant, AdminUser]:

    with db.begin():
        # Prevent simultaneous initial setup requests.
        db.execute(
            text("SELECT pg_advisory_xact_lock(:lock_key)"),
            {"lock_key": SETUP_LOCK_KEY},
        )

        # Check whether a restaurant already exists.
        existing_restaurant = db.scalar(
            select(Restaurant.id).limit(1)
        )

        if existing_restaurant is not None:
            raise RestaurantAlreadySetupError(
                "Restaurant setup has already been completed."
            )

        # Create restaurant.
        restaurant = Restaurant(
            name=data.restaurant_name,
            address=data.address,
            gstin=data.gstin,
            gst_percentage=data.gst_percentage,
        )

        db.add(restaurant)
        db.flush()

        # Create owner account.
        owner = AdminUser(
            restaurant_id=restaurant.id,
            name=data.owner_name,
            email=str(data.owner_email).strip().lower(),
            password_hash=hash_password(data.owner_password),
            role="OWNER",
            is_active=True,
        )

        db.add(owner)
        db.flush()

    return restaurant, owner
