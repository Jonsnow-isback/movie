from fastapi import APIRouter, Query, HTTPException, status
from typing import Dict, Any
from app.utils.tmdb import tmdb_client

router = APIRouter(prefix="/movies", tags=["Movies"])

@router.get("/trending")
async def get_trending(
    time_window: str = Query("week", regex="^(day|week)$"),
    page: int = Query(1, ge=1)
):
    """Proxy for TMDB Trending movies."""
    data = await tmdb_client.get_trending(time_window, page)
    return data

@router.get("/popular")
async def get_popular(page: int = Query(1, ge=1)):
    """Proxy for TMDB Popular movies."""
    data = await tmdb_client.get_popular(page)
    return data

@router.get("/top-rated")
async def get_top_rated(page: int = Query(1, ge=1)):
    """Proxy for TMDB Top Rated movies."""
    data = await tmdb_client.get_top_rated(page)
    return data

@router.get("/upcoming")
async def get_upcoming(page: int = Query(1, ge=1)):
    """Proxy for TMDB Upcoming movies."""
    data = await tmdb_client.get_upcoming(page)
    return data

@router.get("/search")
async def search_movies(
    query: str = Query(..., min_length=1),
    page: int = Query(1, ge=1)
):
    """Proxy for TMDB Search movies."""
    data = await tmdb_client.search_movies(query, page)
    return data

@router.get("/{tmdb_id}")
async def get_details(tmdb_id: int):
    """Proxy for TMDB Movie Details, credits, keywords, and videos."""
    details = await tmdb_client.get_movie_details(tmdb_id)
    if not details:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Movie with TMDB ID {tmdb_id} not found."
        )
    return details
