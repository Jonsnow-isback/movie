from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import List, Optional

# User Schemas
class UserBase(BaseModel):
    id: str
    email: EmailStr
    name: Optional[str] = None

class UserCreate(UserBase):
    pass

class UserResponse(UserBase):
    created_at: datetime

    class Config:
        from_attributes = True

# Favorite Movie Schemas
class MovieFavoriteCreate(BaseModel):
    tmdb_id: int
    title: str
    poster_path: Optional[str] = None

class MovieFavoriteResponse(MovieFavoriteCreate):
    id: int
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# Watch History Schemas
class MovieWatchHistoryCreate(BaseModel):
    tmdb_id: int
    title: str
    poster_path: Optional[str] = None

class MovieWatchHistoryResponse(MovieWatchHistoryCreate):
    id: int
    user_id: str
    watched_at: datetime

    class Config:
        from_attributes = True

# Rating Schemas
class UserRatingCreate(BaseModel):
    tmdb_id: int
    rating: float  # e.g., 0.5 to 5.0

class UserRatingResponse(UserRatingCreate):
    id: int
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# Preference Schemas
class UserPreferenceUpdate(BaseModel):
    favorite_genres: List[str]

class UserPreferenceResponse(BaseModel):
    user_id: str
    favorite_genres: List[str]
    created_at: datetime

    class Config:
        from_attributes = True

# Recommendation API Response
class HybridRecommendationItem(BaseModel):
    tmdb_id: int
    title: str
    poster_path: Optional[str] = None
    vote_average: float
    release_date: Optional[str] = None
    overview: Optional[str] = None
    genres: List[str] = []
    recommendation_score: float
    reason: str
