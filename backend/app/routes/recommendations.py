from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.routes.auth import get_current_user
from app import models, schemas
from app.ml.recommender import hybrid_recommender

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])

@router.get("/hybrid", response_model=List[schemas.HybridRecommendationItem])
async def get_hybrid_recommendations(
    top_n: int = Query(12, ge=1, le=50),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get customized Hybrid recommendations.
    Blends Collaborative Filtering predictions and Content-Based similarity.
    Falls back to user genre preferences (or trending/popular list) on cold start.
    """
    recs = await hybrid_recommender.recommend_hybrid(current_user.id, db, top_n=top_n)
    return recs
