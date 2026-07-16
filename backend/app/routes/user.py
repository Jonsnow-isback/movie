from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.routes.auth import get_current_user
from app import models, schemas
from app.ml.train import train_models
from app.ml.recommender import hybrid_recommender

router = APIRouter(prefix="/user", tags=["User Actions"])

def retrain_recommender_task(db: Session):
    """Background task to refresh recommendation models with new ratings."""
    try:
        # Load all sqlite ratings
        sql_ratings = db.query(models.UserRating).all()
        # Trigger retraining
        train_models()
        # Reload models in the recommender instance
        hybrid_recommender.load_models()
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Failed to retrain models in background: {e}")

# --- Favorites Endpoints ---

@router.get("/favorites", response_model=List[schemas.MovieFavoriteResponse])
def get_favorites(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retrieve user's favorite movies."""
    return db.query(models.MovieFavorite).filter(models.MovieFavorite.user_id == current_user.id).all()

@router.post("/favorites", response_model=schemas.MovieFavoriteResponse)
def add_favorite(
    favorite_data: schemas.MovieFavoriteCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a movie to user's favorites."""
    # Check if already favorited
    existing = db.query(models.MovieFavorite).filter(
        models.MovieFavorite.user_id == current_user.id,
        models.MovieFavorite.tmdb_id == favorite_data.tmdb_id
    ).first()
    
    if existing:
        return existing
        
    fav = models.MovieFavorite(
        user_id=current_user.id,
        tmdb_id=favorite_data.tmdb_id,
        title=favorite_data.title,
        poster_path=favorite_data.poster_path
    )
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return fav

@router.delete("/favorites/{tmdb_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_favorite(
    tmdb_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove a movie from user's favorites."""
    fav = db.query(models.MovieFavorite).filter(
        models.MovieFavorite.user_id == current_user.id,
        models.MovieFavorite.tmdb_id == tmdb_id
    ).first()
    
    if not fav:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Movie not found in favorites."
        )
        
    db.delete(fav)
    db.commit()
    return

# --- Watch History Endpoints ---

@router.get("/history", response_model=List[schemas.MovieWatchHistoryResponse])
def get_history(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retrieve user's watch history."""
    return db.query(models.MovieWatchHistory).filter(
        models.MovieWatchHistory.user_id == current_user.id
    ).order_by(models.MovieWatchHistory.watched_at.desc()).all()

@router.post("/history", response_model=schemas.MovieWatchHistoryResponse)
def add_to_history(
    history_data: schemas.MovieWatchHistoryCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a movie to watch history."""
    hist = models.MovieWatchHistory(
        user_id=current_user.id,
        tmdb_id=history_data.tmdb_id,
        title=history_data.title,
        poster_path=history_data.poster_path
    )
    db.add(hist)
    db.commit()
    db.refresh(hist)
    return hist

# --- Ratings Endpoints ---

@router.get("/ratings", response_model=List[schemas.UserRatingResponse])
def get_ratings(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retrieve all ratings submitted by the current user."""
    return db.query(models.UserRating).filter(models.UserRating.user_id == current_user.id).all()

@router.post("/ratings", response_model=schemas.UserRatingResponse)
def submit_rating(
    rating_data: schemas.UserRatingCreate,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Submit or update a rating for a movie.
    Triggers background collaborative filter retraining.
    """
    if rating_data.rating < 0.5 or rating_data.rating > 5.0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rating must be between 0.5 and 5.0 stars."
        )

    # Check if user already rated this movie
    rating_record = db.query(models.UserRating).filter(
        models.UserRating.user_id == current_user.id,
        models.UserRating.tmdb_id == rating_data.tmdb_id
    ).first()
    
    if rating_record:
        rating_record.rating = rating_data.rating
    else:
        rating_record = models.UserRating(
            user_id=current_user.id,
            tmdb_id=rating_data.tmdb_id,
            rating=rating_data.rating
        )
        db.add(rating_record)
        
    db.commit()
    db.refresh(rating_record)
    
    # retrain collaborative model asynchronously so page loads instantly
    background_tasks.add_task(retrain_recommender_task, db)
    
    return rating_record

# --- Preferences Endpoints ---

@router.get("/preferences", response_model=schemas.UserPreferenceResponse)
def get_preferences(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retrieve user's favorite genres preferences."""
    pref = db.query(models.UserPreference).filter(models.UserPreference.user_id == current_user.id).first()
    if not pref:
        return schemas.UserPreferenceResponse(
            user_id=current_user.id,
            favorite_genres=[],
            created_at=current_user.created_at
        )
        
    genres_list = [g.strip() for g in pref.favorite_genres.split(",") if g.strip()]
    return schemas.UserPreferenceResponse(
        user_id=pref.user_id,
        favorite_genres=genres_list,
        created_at=pref.created_at
    )

@router.put("/preferences", response_model=schemas.UserPreferenceResponse)
def update_preferences(
    pref_data: schemas.UserPreferenceUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user's favorite genres preferences."""
    pref = db.query(models.UserPreference).filter(models.UserPreference.user_id == current_user.id).first()
    genres_str = ",".join(pref_data.favorite_genres)
    
    if pref:
        pref.favorite_genres = genres_str
    else:
        pref = models.UserPreference(
            user_id=current_user.id,
            favorite_genres=genres_str
        )
        db.add(pref)
        
    db.commit()
    db.refresh(pref)
    
    return schemas.UserPreferenceResponse(
        user_id=pref.user_id,
        favorite_genres=pref_data.favorite_genres,
        created_at=pref.created_at
    )
