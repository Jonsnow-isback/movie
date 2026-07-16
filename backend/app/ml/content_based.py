import os
import pandas as pd
import numpy as np
import pickle
import logging
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Dict, Any, Tuple

logger = logging.getLogger(__name__)

MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

CONTENT_MODEL_PATH = os.path.join(MODEL_DIR, "content_model.pkl")

class ContentRecommender:
    def __init__(self):
        self.movies_df = pd.DataFrame()
        self.tfidf_matrix = None
        self.vectorizer = None
        self.tmdb_to_index = {}
        self.index_to_tmdb = {}

    def fit(self, movies_csv_path: str, links_csv_path: str, tags_csv_path: str = None):
        """
        Train Content-Based filtering using MovieLens movies and links.
        Merges genres and tags (if present) to create rich text profiles.
        """
        logger.info("Training Content-Based Recommender...")
        
        # Load Data
        movies = pd.read_csv(movies_csv_path)
        links = pd.read_csv(links_csv_path)
        
        # Drop rows where tmdbId is NaN and convert to integer
        links = links.dropna(subset=["tmdbId"])
        links["tmdbId"] = links["tmdbId"].astype(int)
        
        # Merge movies and links
        df = pd.merge(movies, links, on="movieId", how="inner")
        
        # Clean genres: replace '|' with spaces
        df["genres_clean"] = df["genres"].str.replace("|", " ", regex=False)
        
        # Merge tags if tags.csv is provided
        if tags_csv_path and os.path.exists(tags_csv_path):
            tags = pd.read_csv(tags_csv_path)
            # Group tags by movieId
            tags["tag"] = tags["tag"].astype(str)
            grouped_tags = tags.groupby("movieId")["tag"].apply(lambda x: " ".join(x)).reset_index()
            df = pd.merge(df, grouped_tags, on="movieId", how="left")
            df["tag"] = df["tag"].fillna("")
            df["soup"] = df["title"] + " " + df["genres_clean"] + " " + df["tag"]
        else:
            df["soup"] = df["title"] + " " + df["genres_clean"]
            
        # Clear duplicate TMDB IDs (keep first)
        df = df.drop_duplicates(subset=["tmdbId"])
        df = df.reset_index(drop=True)
        
        # Compute TF-IDF
        self.vectorizer = TfidfVectorizer(stop_words="english", max_features=10000)
        self.tfidf_matrix = self.vectorizer.fit_transform(df["soup"])
        
        # Keep essential data in movies_df to save memory
        self.movies_df = df[["movieId", "tmdbId", "title", "genres"]].copy()
        
        # Build lookup tables
        self.tmdb_to_index = {int(row["tmdbId"]): idx for idx, row in self.movies_df.iterrows()}
        self.index_to_tmdb = {idx: int(row["tmdbId"]) for idx, row in self.movies_df.iterrows()}
        
        logger.info(f"Content-Based model trained successfully with {len(self.movies_df)} movies.")

    def save(self, filepath: str = CONTENT_MODEL_PATH):
        """Save trained tfidf vectorizer, tfidf matrix, and mapping tables to disk."""
        with open(filepath, "wb") as f:
            pickle.dump({
                "movies_df": self.movies_df,
                "tfidf_matrix": self.tfidf_matrix,
                "vectorizer": self.vectorizer,
                "tmdb_to_index": self.tmdb_to_index,
                "index_to_tmdb": self.index_to_tmdb
            }, f)
        logger.info(f"Content-Based model saved to {filepath}")

    def load(self, filepath: str = CONTENT_MODEL_PATH) -> bool:
        """Load trained model from disk."""
        if not os.path.exists(filepath):
            logger.warning(f"No content model found at {filepath}")
            return False
        
        try:
            with open(filepath, "rb") as f:
                data = pickle.load(f)
                self.movies_df = data["movies_df"]
                self.tfidf_matrix = data["tfidf_matrix"]
                self.vectorizer = data["vectorizer"]
                self.tmdb_to_index = data["tmdb_to_index"]
                self.index_to_tmdb = data["index_to_tmdb"]
            logger.info(f"Content-Based model loaded from {filepath}")
            return True
        except Exception as e:
            logger.error(f"Failed to load content model: {e}")
            return False

    def recommend(self, tmdb_id: int, top_n: int = 10) -> List[Tuple[int, float]]:
        """
        Recommend top_n similar TMDB IDs for a given TMDB movie ID.
        Returns a list of tuples (tmdb_id, similarity_score).
        """
        if self.tfidf_matrix is None or not self.tmdb_to_index:
            logger.warning("Content model is not loaded or fit.")
            return []
            
        if tmdb_id not in self.tmdb_to_index:
            logger.debug(f"TMDB ID {tmdb_id} not found in content database.")
            return []
            
        idx = self.tmdb_to_index[tmdb_id]
        
        # Compute cosine similarity for the target movie index
        query_vector = self.tfidf_matrix[idx]
        sim_scores = cosine_similarity(query_vector, self.tfidf_matrix).flatten()
        
        # Sort indices by descending similarity
        related_indices = np.argsort(sim_scores)[::-1]
        
        recommendations = []
        for i in related_indices:
            # Exclude self
            if i == idx:
                continue
            rec_tmdb = self.index_to_tmdb[i]
            score = float(sim_scores[i])
            if score <= 0.05: # Skip very low similarity matches
                continue
            recommendations.append((rec_tmdb, score))
            if len(recommendations) >= top_n:
                break
                
        return recommendations

    def get_genres_by_tmdb_id(self, tmdb_id: int) -> List[str]:
        """Lookup genres list for a given TMDB ID."""
        if self.movies_df.empty or tmdb_id not in self.tmdb_to_index:
            return []
        idx = self.tmdb_to_index[tmdb_id]
        genres_str = self.movies_df.iloc[idx]["genres"]
        if pd.isna(genres_str):
            return []
        return genres_str.split("|")
