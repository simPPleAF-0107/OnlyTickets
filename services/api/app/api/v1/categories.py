"""Category API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.modules.events.models import Category
from app.modules.events.schemas import CategoryResponse

router = APIRouter()


@router.get("")
async def list_categories(db: AsyncSession = Depends(get_async_session)):
    """List all active categories."""
    result = await db.execute(
        select(Category).where(Category.is_active == True).order_by(Category.display_order)
    )
    return {
        "success": True,
        "data": [CategoryResponse.model_validate(c) for c in result.scalars().all()],
    }
