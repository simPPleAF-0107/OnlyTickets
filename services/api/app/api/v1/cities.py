"""City API routes."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.modules.locations.models import City

router = APIRouter()


@router.get("")
async def list_cities(db: AsyncSession = Depends(get_async_session)):
    """List all active cities."""
    result = await db.execute(
        select(City).where(City.is_active == True).order_by(City.display_order, City.name)
    )
    cities = result.scalars().all()
    return {
        "success": True,
        "data": [
            {
                "id": c.id,
                "name": c.name,
                "state": c.state,
                "slug": c.slug,
                "is_popular": c.is_popular,
                "image_url": c.image_url,
            }
            for c in cities
        ],
    }


@router.get("/popular")
async def popular_cities(db: AsyncSession = Depends(get_async_session)):
    """List popular cities."""
    result = await db.execute(
        select(City)
        .where(City.is_active == True, City.is_popular == True)
        .order_by(City.display_order)
    )
    cities = result.scalars().all()
    return {
        "success": True,
        "data": [
            {
                "id": c.id,
                "name": c.name,
                "state": c.state,
                "slug": c.slug,
                "image_url": c.image_url,
            }
            for c in cities
        ],
    }


@router.get("/search")
async def search_cities(
    q: str = Query(min_length=1),
    db: AsyncSession = Depends(get_async_session),
):
    """Search cities by name."""
    result = await db.execute(
        select(City)
        .where(City.is_active == True, City.name.ilike(f"%{q}%"))
        .order_by(City.name)
        .limit(20)
    )
    cities = result.scalars().all()
    return {
        "success": True,
        "data": [
            {"id": c.id, "name": c.name, "state": c.state, "slug": c.slug}
            for c in cities
        ],
    }
