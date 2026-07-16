import os
import zipfile
import urllib.request
import pandas as pd
import logging
from app.ml.content_based import ContentRecommender, CONTENT_MODEL_PATH
from app.ml.collaborative import CollaborativeRecommender, COLLAB_MODEL_PATH

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
MOVIELENS_URL = "http://files.grouplens.org/datasets/movielens/ml-latest-small.zip"
ZIP_PATH = os.path.join(DATA_DIR, "ml-latest-small.zip")
EXTRACT_DIR = os.path.join(DATA_DIR, "ml-latest-small")

def download_and_extract_dataset():
    """Downloads MovieLens small dataset if it does not exist."""
    os.makedirs(DATA_DIR, exist_ok=True)
    
    if not os.path.exists(ZIP_PATH):
        logger.info(f"Downloading MovieLens dataset from {MOVIELENS_URL}...")
        try:
            urllib.request.urlretrieve(MOVIELENS_URL, ZIP_PATH)
            logger.info("Download completed successfully.")
        except Exception as e:
            logger.error(f"Failed to download MovieLens dataset: {e}")
            raise e
            
    if not os.path.exists(EXTRACT_DIR) or len(os.listdir(EXTRACT_DIR)) < 4:
        logger.info("Extracting MovieLens dataset...")
        try:
            with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
                zip_ref.extractall(DATA_DIR)
            logger.info(f"Extraction complete. Files extracted to {DATA_DIR}")
            
            # The zip extracts into a folder named "ml-latest-small" under DATA_DIR.
            # Let's align path references
            nested_dir = os.path.join(DATA_DIR, "ml-latest-small")
            if os.path.exists(nested_dir):
                # Ensure files are in the right folder reference
                logger.info(f"Dataset files verified in {nested_dir}")
        except Exception as e:
            logger.error(f"Failed to extract zip file: {e}")
            raise e

def train_models():
    """Train and save recommendations models based on MovieLens dataset."""
    download_and_extract_dataset()
    
    # Paths to files
    movies_csv = os.path.join(EXTRACT_DIR, "movies.csv")
    links_csv = os.path.join(EXTRACT_DIR, "links.csv")
    tags_csv = os.path.join(EXTRACT_DIR, "tags.csv")
    ratings_csv = os.path.join(EXTRACT_DIR, "ratings.csv")
    
    if not (os.path.exists(movies_csv) and os.path.exists(links_csv) and os.path.exists(ratings_csv)):
        # Sometimes extraction produces a double folder like backend/app/ml/data/ml-latest-small/ml-latest-small
        double_folder = os.path.join(EXTRACT_DIR, "ml-latest-small")
        if os.path.exists(double_folder):
            movies_csv = os.path.join(double_folder, "movies.csv")
            links_csv = os.path.join(double_folder, "links.csv")
            tags_csv = os.path.join(double_folder, "tags.csv")
            ratings_csv = os.path.join(double_folder, "ratings.csv")
        else:
            raise FileNotFoundError("Extracted dataset files could not be located.")

    # 1. Fit Content-Based Recommender
    content_rec = ContentRecommender()
    content_rec.fit(movies_csv, links_csv, tags_csv)
    content_rec.save(CONTENT_MODEL_PATH)
    
    # 2. Fit Collaborative Recommender
    # We load links.csv to map MovieLens movieIds to TMDB movieIds
    links = pd.read_csv(links_csv).dropna(subset=["tmdbId"])
    links["tmdbId"] = links["tmdbId"].astype(int)
    
    ratings = pd.read_csv(ratings_csv)
    # Prefix Movielens users to avoid collisions with Clerk userIds
    ratings["user_id"] = "ml_" + ratings["userId"].astype(str)
    
    # Merge ratings and links to map to tmdbId
    ratings_merged = pd.merge(ratings, links, on="movieId", how="inner")
    
    # Keep only user_id, tmdb_id, rating
    ratings_final = ratings_merged[["user_id", "tmdbId", "rating"]].rename(columns={"tmdbId": "tmdb_id"})
    
    collab_rec = CollaborativeRecommender()
    collab_rec.fit(ratings_final)
    collab_rec.save(COLLAB_MODEL_PATH)
    
    logger.info("Model training process completed successfully.")

if __name__ == "__main__":
    train_models()
