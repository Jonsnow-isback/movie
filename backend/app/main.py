import logging
import threading
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base
from app.routes import auth, movies, user, recommendations
from app.ml.train import train_models
from app.ml.recommender import hybrid_recommender
from app.ml.content_based import CONTENT_MODEL_PATH
from app.ml.collaborative import COLLAB_MODEL_PATH

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="REST API server supporting hybrid recommendations and watch profiles.",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production setup
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api")
app.include_router(movies.router, prefix="/api")
app.include_router(user.router, prefix="/api")
app.include_router(recommendations.router, prefix="/api")

def run_training_at_startup():
    """Background startup training runner."""
    logger.info("Starting background ML model training task...")
    try:
        train_models()
        hybrid_recommender.load_models()
        logger.info("Startup ML training finished and models loaded.")
    except Exception as e:
        logger.critical(f"Startup ML training failed: {e}")

@app.on_event("startup")
async def startup_event():
    logger.info("Booting CineMatch AI Backend API server...")
    
    # Check if models are trained and saved
    if os.path.exists(CONTENT_MODEL_PATH) and os.path.exists(COLLAB_MODEL_PATH):
        logger.info("Trained model states found on disk. Loading into memory...")
        loaded = hybrid_recommender.load_models()
        if not loaded:
            logger.warning("Failed to load models from disk. Triggering rebuild...")
            threading.Thread(target=run_training_at_startup, daemon=True).start()
    else:
        logger.info("Trained model files missing on disk. Triggering training...")
        # Run training in separate daemon thread to avoid blocking server boot
        threading.Thread(target=run_training_at_startup, daemon=True).start()

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to CineMatch AI Recommendation API!",
        "models_loaded": hybrid_recommender.is_loaded
    }
