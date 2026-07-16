import os
import pandas as pd
import numpy as np
import pickle
import logging
from typing import List, Dict, Any, Tuple, Optional

logger = logging.getLogger(__name__)

# Try importing surprise, handle import failure for Windows environment robustness
SURPRISE_AVAILABLE = False
try:
    from surprise import SVD, Dataset, Reader
    SURPRISE_AVAILABLE = True
except ImportError:
    logger.warning("scikit-surprise library not available. Falling back to custom NumPy Matrix Factorization (SVD).")

MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

COLLAB_MODEL_PATH = os.path.join(MODEL_DIR, "collab_model.pkl")

class NumPyMatrixFactorization:
    """
    Pure NumPy SVD/Matrix Factorization using SGD.
    Implements: r_hat_ui = mu + b_u + b_i + P_u . Q_i
    """
    def __init__(self, n_factors=20, lr=0.005, reg=0.02, epochs=15):
        self.n_factors = n_factors
        self.lr = lr
        self.reg = reg
        self.epochs = epochs
        
        self.mu = 0.0
        self.b_u = {}
        self.b_i = {}
        self.P = {}
        self.Q = {}
        
        self.user_mapping = {}
        self.item_mapping = {}

    def fit(self, ratings_df: pd.DataFrame):
        """
        Train using SGD. ratings_df columns must include: user_id, tmdb_id, rating
        """
        logger.info("Training Custom NumPy Matrix Factorization model...")
        
        # Reset and create mapping tables
        self.user_mapping = {uid: idx for idx, uid in enumerate(ratings_df["user_id"].unique())}
        self.item_mapping = {iid: idx for idx, iid in enumerate(ratings_df["tmdb_id"].unique())}
        
        n_users = len(self.user_mapping)
        n_items = len(self.item_mapping)
        
        if n_users == 0 or n_items == 0:
            logger.warning("Empty rating dataset. Cannot train Custom NumPy SVD.")
            return

        self.mu = float(ratings_df["rating"].mean())
        
        # Initialize biases and latent factor vectors
        self.b_u = np.zeros(n_users)
        self.b_i = np.zeros(n_items)
        
        # Small random initialization
        self.P = np.random.normal(0, 0.1, (n_users, self.n_factors))
        self.Q = np.random.normal(0, 0.1, (n_items, self.n_factors))
        
        # Convert ratings to internal indices for fast SGD loop
        u_indices = ratings_df["user_id"].map(self.user_mapping).values
        i_indices = ratings_df["tmdb_id"].map(self.item_mapping).values
        ratings = ratings_df["rating"].values
        
        # SGD Loop
        for epoch in range(self.epochs):
            loss = 0
            for u, i, r in zip(u_indices, i_indices, ratings):
                # Predict
                r_hat = self.mu + self.b_u[u] + self.b_i[i] + np.dot(self.P[u], self.Q[i])
                err = r - r_hat
                
                loss += err**2
                
                # Update Biases
                self.b_u[u] += self.lr * (err - self.reg * self.b_u[u])
                self.b_i[i] += self.lr * (err - self.reg * self.b_i[i])
                
                # Update Latent Factors
                P_old = self.P[u].copy()
                self.P[u] += self.lr * (err * self.Q[i] - self.reg * self.P[u])
                self.Q[i] += self.lr * (err * P_old - self.reg * self.Q[i])
                
            rmse = np.sqrt(loss / len(ratings))
            logger.debug(f"Epoch {epoch+1}/{self.epochs} - RMSE: {rmse:.4f}")
            
        logger.info(f"Custom NumPy SVD model trained successfully on {len(ratings_df)} ratings.")

    def predict(self, user_id: Any, item_id: Any) -> float:
        # Get internal indices
        u_idx = self.user_mapping.get(user_id)
        i_idx = self.item_mapping.get(item_id)
        
        # Fallbacks for cold-start (unseen users or items)
        b_u_val = self.b_u[u_idx] if u_idx is not None else 0.0
        b_i_val = self.b_i[i_idx] if i_idx is not None else 0.0
        p_val = self.P[u_idx] if u_idx is not None else np.zeros(self.n_factors)
        q_val = self.Q[i_idx] if i_idx is not None else np.zeros(self.n_factors)
        
        pred = self.mu + b_u_val + b_i_val + np.dot(p_val, q_val)
        
        # Clip to valid rating range
        return float(np.clip(pred, 0.5, 5.0))


class CollaborativeRecommender:
    def __init__(self):
        self.model = None
        self.using_surprise = False
        self.movie_ids = []  # List of all known TMDB movie IDs in the rating dataset

    def fit(self, ratings_df: pd.DataFrame):
        """
        Train the collaborative model.
        ratings_df columns must include: user_id, tmdb_id, rating
        """
        self.movie_ids = ratings_df["tmdb_id"].unique().tolist()
        
        if SURPRISE_AVAILABLE:
            try:
                logger.info("Training Collaborative Filter with Surprise SVD...")
                reader = Reader(rating_scale=(0.5, 5.0))
                # Surprise expects user, item, rating columns in order
                dataset = Dataset.load_from_df(ratings_df[["user_id", "tmdb_id", "rating"]], reader)
                trainset = dataset.build_full_trainset()
                
                self.model = SVD(n_factors=30, n_epochs=20, random_state=42)
                self.model.fit(trainset)
                self.using_surprise = True
                logger.info("Surprise SVD model fit successfully.")
                return
            except Exception as e:
                logger.error(f"Failed to fit Surprise SVD: {e}. Falling back to NumPy SVD.")
                
        # Pure-NumPy implementation fallback
        self.model = NumPyMatrixFactorization(n_factors=20, epochs=15)
        self.model.fit(ratings_df)
        self.using_surprise = False

    def predict_rating(self, user_id: str, tmdb_id: int) -> float:
        """Predict the rating a user would give to a movie."""
        if self.model is None:
            return 3.0 # Neutral default
            
        if self.using_surprise:
            try:
                # Surprise uses est parameter for predicted rating
                prediction = self.model.predict(str(user_id), int(tmdb_id))
                return float(prediction.est)
            except Exception as e:
                logger.error(f"Error predicting with Surprise SVD: {e}")
                return 3.0
        else:
            return self.model.predict(user_id, tmdb_id)

    def save(self, filepath: str = COLLAB_MODEL_PATH):
        """Save trained model to disk."""
        with open(filepath, "wb") as f:
            pickle.dump({
                "model": self.model,
                "using_surprise": self.using_surprise,
                "movie_ids": self.movie_ids
            }, f)
        logger.info(f"Collaborative model saved to {filepath}")

    def load(self, filepath: str = COLLAB_MODEL_PATH) -> bool:
        """Load trained model from disk."""
        if not os.path.exists(filepath):
            logger.warning(f"No collaborative model found at {filepath}")
            return False
            
        try:
            with open(filepath, "rb") as f:
                data = pickle.load(f)
                self.model = data["model"]
                self.using_surprise = data["using_surprise"]
                self.movie_ids = data["movie_ids"]
            logger.info(f"Collaborative model loaded from {filepath} (Using surprise: {self.using_surprise})")
            return True
        except Exception as e:
            logger.error(f"Failed to load collaborative model: {e}")
            return False
            
    def get_top_n_predictions(self, user_id: str, top_n: int = 10, exclude_ids: List[int] = None) -> List[Tuple[int, float]]:
        """
        Rank all known movies for a user based on predicted rating.
        Returns a list of tuples (tmdb_id, predicted_rating).
        """
        if exclude_ids is None:
            exclude_ids = []
            
        predictions = []
        for tmdb_id in self.movie_ids:
            if tmdb_id in exclude_ids:
                continue
            pred_rating = self.predict_rating(user_id, tmdb_id)
            predictions.append((tmdb_id, pred_rating))
            
        # Sort by predicted rating descending
        predictions.sort(key=lambda x: x[1], reverse=True)
        return predictions[:top_n]
