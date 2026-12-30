from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.schemas.outlet import OutletCreate, OutletSummary
from app.schemas.restaurant import RestaurantUpdate
from app.services.outlet import (
    OutletNotFoundError,
    create_outlet,
    get_outlet,
    list_outlets,
    outlet_summary,
    update_outlet,
)


router = APIRouter(
    prefix="/admin/outlets",
    tags=["Admin - Outlets"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=list[OutletSummary])
def read_outlets(db: Session = Depends(get_db)):
    return list_outlets(db)


@router.post(
    "",
    response_model=OutletSummary,
    status_code=status.HTTP_201_CREATED,
)
def add_outlet(
    data: OutletCreate,
    db: Session = Depends(get_db),
):
    outlet = create_outlet(db, data)
    db.commit()
    db.refresh(outlet)

    return outlet_summary(db, outlet)


@router.get("/{outlet_id}", response_model=OutletSummary)
def read_outlet(
    outlet_id: UUID,
    db: Session = Depends(get_db),
):
    try:
        outlet = get_outlet(db, outlet_id)
        return outlet_summary(db, outlet)

    except OutletNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )


@router.patch("/{outlet_id}", response_model=OutletSummary)
def edit_outlet(
    outlet_id: UUID,
    data: RestaurantUpdate,
    db: Session = Depends(get_db),
):
    try:
        outlet = update_outlet(db, outlet_id, data)
        db.commit()
        db.refresh(outlet)

        return outlet_summary(db, outlet)

    except OutletNotFoundError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )
