
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.public_order import (
    PublicOrderCreate,
    PublicOrderResponse,
)
from app.services.public_order import (
    InvalidOrderItemsError,
    TableNotFoundError,
    build_order_response,
    create_public_order,
)
from app.models.order import Order
from sqlalchemy import select


router = APIRouter(
    prefix="/public/orders",
    tags=["Public - Orders"],
)


@router.post(
    "",
    response_model=PublicOrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def place_order(
    data: PublicOrderCreate,
    db: Session = Depends(get_db),
):
    try:
        result = create_public_order(db, data)

        db.commit()

        return result

    except TableNotFoundError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )

    except InvalidOrderItemsError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )

    except IntegrityError:
        db.rollback()

        # A simultaneous retry may have created this order already.
        existing_order = db.scalar(
            select(Order).where(
                Order.idempotency_key == data.idempotency_key
            )
        )

        if existing_order:
            return build_order_response(db, existing_order)

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not place this order. Please try again.",
        )
