import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App Settings
    APP_NAME: str = "CineMatch AI"
    DEBUG: bool = True
    PORT: int = 8000
    
    # Database Settings
    DATABASE_URL: str = "sqlite:///./cinematch.db"
    
    # TMDB API Settings
    # Users can set TMDB_API_KEY in their environment. If empty, mock responses will be served.
    TMDB_API_KEY: str = os.getenv("TMDB_API_KEY", "")
    TMDB_BASE_URL: str = "https://api.themoviedb.org/3"
    
    # Clerk Authentication Settings
    # To run offline/mock, keep these empty.
    CLERK_API_URL: str = "https://api.clerk.com/v1"
    CLERK_SECRET_KEY: str = os.getenv("CLERK_SECRET_KEY", "")
    CLERK_PUBLISHABLE_KEY: str = os.getenv("CLERK_PUBLISHABLE_KEY", "")
    CLERK_JWT_VERIFICATION_ENABLED: bool = False  # Set to True once keys are configured

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
