from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)  # Clerk User ID
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    favorites = relationship("MovieFavorite", back_populates="user", cascade="all, delete-orphan")
    watch_history = relationship("MovieWatchHistory", back_populates="user", cascade="all, delete-orphan")
    ratings = relationship("UserRating", back_populates="user", cascade="all, delete-orphan")

class MovieFavorite(Base):
    __tablename__ = "movie_favorites"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    tmdb_id = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    poster_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="favorites")

    __table_args__ = (UniqueConstraint('user_id', 'tmdb_id', name='_user_favorite_uc'),)

class MovieWatchHistory(Base):
    __tablename__ = "movie_watch_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    tmdb_id = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    poster_path = Column(String, nullable=True)
    watched_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="watch_history")

class UserRating(Base):
    __tablename__ = "user_ratings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    tmdb_id = Column(Integer, nullable=False)
    rating = Column(Float, nullable=False)  # 0.5 to 5.0
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="ratings")

    __table_args__ = (UniqueConstraint('user_id', 'tmdb_id', name='_user_rating_uc'),)

class UserPreference(Base):
    __tablename__ = "user_preferences"

    user_id = Column(String, primary_key=True, index=True)
    favorite_genres = Column(String, nullable=True)  # Comma-separated list of genre names or IDs
    created_at = Column(DateTime, default=datetime.utcnow)
