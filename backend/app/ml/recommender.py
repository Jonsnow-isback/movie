import os
import logging
import asyncio
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.ml.content_based import ContentRecommender
from app.ml.collaborative import CollaborativeRecommender
from app.utils.tmdb import tmdb_client
from app.models import MovieFavorite, UserRating, UserPreference
from app.schemas import HybridRecommendationItem

logger = logging.getLogger(__name__)

class HybridRecommender:
    def __init__(self):
        self.content_rec = ContentRecommender()
        self.collab_rec = CollaborativeRecommender()
        self.is_loaded = False

    def load_models(self) -> bool:
        """Load trained models from disk."""
        content_ok = self.content_rec.load()
        collab_ok = self.collab_rec.load()
        self.is_loaded = content_ok and collab_ok
        return self.is_loaded

    async def recommend_hybrid(
        self, 
        user_id: str, 
        db: Session, 
        top_n: int = 12
    ) -> List[Dict[str, Any]]:
        """
        Produce a list of hybrid movie recommendations for a user.
        Combines Collaborative predictions with Content similarity.
        """
        if not self.is_loaded:
            logger.warning("ML Models are not fully loaded. Running live load...")
            self.load_models()

        # 1. Fetch user data from DB
        db_favorites = db.query(MovieFavorite).filter(MovieFavorite.user_id == user_id).all()
        db_ratings = db.query(UserRating).filter(UserRating.user_id == user_id).all()
        db_preferences = db.query(UserPreference).filter(UserPreference.user_id == user_id).first()

        favorite_ids = [fav.tmdb_id for fav in db_favorites]
        rated_dict = {r.tmdb_id: r.rating for r in db_ratings}
        
        # Merge interaction lists (exclude what user already knows/rated/favorited)
        exclude_ids = set(favorite_ids) | set(rated_dict.keys())

        # --- Case A: Cold Start (No Favorites or Ratings) ---
        if not favorite_ids and not rated_dict:
            logger.info(f"Cold-start recommendations for user {user_id}")
            # If user has set genre preferences
            if db_preferences and db_preferences.favorite_genres:
                pref_genres = [g.strip().lower() for g in db_preferences.favorite_genres.split(",") if g.strip()]
                return await self._recommend_by_preferred_genres(pref_genres, exclude_ids, top_n)
            
            # Default: Return trending/popular movies as fallback
            trending = await tmdb_client.get_trending("week")
            results = trending.get("results", [])[:top_n]
            return [
                {
                    "tmdb_id": m["id"],
                    "title": m["title"],
                    "poster_path": m.get("poster_path"),
                    "vote_average": m.get("vote_average", 0.0),
                    "release_date": m.get("release_date"),
                    "overview": m.get("overview"),
                    "recommendation_score": 0.9 - (idx * 0.05),
                    "reason": "Trending this week"
                }
                for idx, m in enumerate(results)
            ]

        # --- Case B: Hybrid Model Execution ---
        logger.info(f"Generating hybrid recommendations for user {user_id}...")
        
        # 1. Content-Based recommendations based on user's favorite/highly-rated movies
        seed_movies = []
        # Add favorites
        for fid in favorite_ids:
            seed_movies.append((fid, 5.0)) # Treat favorites as highly rated
            
        # Add items rated 4.0 or higher
        for tid, rating in rated_dict.items():
            if rating >= 4.0 and tid not in favorite_ids:
                seed_movies.append((tid, rating))
                
        # Sort seeds by rating
        seed_movies.sort(key=lambda x: x[1], reverse=True)
        # Limit to top 5 seeds to keep calculation fast and focused
        seed_movies = seed_movies[:5]

        # Generate candidates using content similarity
        candidate_scores = {} # tmdb_id -> (cumulative_content_similarity, best_seed_title)
        
        # Helper map of seed details
        seed_titles = {}
        for seed_id, _ in seed_movies:
            # Query details from content model df
            if self.content_rec.tfidf_matrix is not None and seed_id in self.content_rec.tmdb_to_index:
                idx = self.content_rec.tmdb_to_index[seed_id]
                seed_titles[seed_id] = self.content_rec.movies_df.iloc[idx]["title"]
            else:
                seed_titles[seed_id] = f"Movie #{seed_id}"

        for seed_id, weight in seed_movies:
            # Get up to 30 similar movies
            similar = self.content_rec.recommend(seed_id, top_n=30)
            for sim_id, sim_score in similar:
                if sim_id in exclude_ids:
                    continue
                # Weight similarity by seed rating weight (scaled 0-1)
                weighted_sim = sim_score * (weight / 5.0)
                if sim_id not in candidate_scores:
                    candidate_scores[sim_id] = [weighted_sim, seed_titles[seed_id]]
                else:
                    candidate_scores[sim_id][0] += weighted_sim

        # 2. Collaborative filtering rating prediction on candidates
        # If no candidates found from content filtering (e.g. seed ids not in dataset),
        # use the collaborative model's top predictions as candidates.
        if not candidate_scores:
            collab_candidates = self.collab_rec.get_top_n_predictions(user_id, top_n=50, exclude_ids=list(exclude_ids))
            candidate_list = []
            for cid, pred_rating in collab_candidates:
                candidate_list.append({
                    "tmdb_id": cid,
                    "score": pred_rating / 5.0, # Scale to 0-1
                    "reason": "Based on user ratings profile"
                })
        else:
            # Score candidates: blend Content Similarity + Collaborative Prediction
            candidate_list = []
            max_content_score = max(val[0] for val in candidate_scores.values()) if candidate_scores else 1.0
            
            for cid, (content_score, seed_title) in candidate_scores.items():
                # Normalize content score
                norm_content = content_score / max_content_score
                # Predict collaborative rating
                pred_rating = self.collab_rec.predict_rating(user_id, cid)
                norm_collab = pred_rating / 5.0 # Scale 0.5-5.0 rating to 0.1-1.0
                
                # Hybrid score: equal weight (0.5 * content + 0.5 * collaborative)
                hybrid_score = 0.5 * norm_content + 0.5 * norm_collab
                
                candidate_list.append({
                    "tmdb_id": cid,
                    "score": hybrid_score,
                    "reason": f"Similar to {seed_title}"
                })
                
            # Sort candidates by hybrid score descending
            candidate_list.sort(key=lambda x: x["score"], reverse=True)

        # Take top N candidates
        top_candidates = candidate_list[:top_n]
        
        # 3. Enrich movie metadata using TMDB API (concurrent fetches)
        enriched_recommendations = []
        
        async def enrich_movie(cand: Dict[str, Any]):
            tmdb_id = cand["tmdb_id"]
            # Fetch details
            details = await tmdb_client.get_movie_details(tmdb_id)
            if details:
                genres = [g["name"] for g in details.get("genres", [])]
                return {
                    "tmdb_id": tmdb_id,
                    "title": details.get("title", f"Movie #{tmdb_id}"),
                    "poster_path": details.get("poster_path"),
                    "backdrop_path": details.get("backdrop_path"),
                    "vote_average": details.get("vote_average", 0.0),
                    "release_date": details.get("release_date"),
                    "overview": details.get("overview"),
                    "genres": genres,
                    "recommendation_score": round(cand["score"], 3),
                    "reason": cand["reason"]
                }
            return None

        tasks = [enrich_movie(c) for c in top_candidates]
        results = await asyncio.gather(*tasks)
        
        # Filter out failed lookups
        enriched_recommendations = [r for r in results if r is not None]
        return enriched_recommendations

    async def _recommend_by_preferred_genres(
        self, 
        pref_genres: List[str], 
        exclude_ids: set, 
        top_n: int
    ) -> List[Dict[str, Any]]:
        """Fallback recommendation based on matching tags/genres from MovieLens dataset."""
        candidates = []
        if self.content_rec.movies_df.empty:
            # Fallback to popular if local model dataset is not loaded
            pop = await tmdb_client.get_popular()
            return pop.get("results", [])[:top_n]
            
        # Match movies in content movies_df containing preferred genres
        for idx, row in self.content_rec.movies_df.iterrows():
            tmdb_id = int(row["tmdbId"])
            if tmdb_id in exclude_ids:
                continue
                
            row_genres = [g.strip().lower() for g in row["genres"].split("|") if g.strip()]
            matches = len(set(pref_genres) & set(row_genres))
            if matches > 0:
                candidates.append((tmdb_id, matches))
                
        # Sort by match count descending
        candidates.sort(key=lambda x: x[1], reverse=True)
        top_candidates = candidates[:top_n]
        
        # Fetch TMDB metadata
        results = []
        for tmdb_id, match_count in top_candidates:
            details = await tmdb_client.get_movie_details(tmdb_id)
            if details:
                results.append({
                    "tmdb_id": tmdb_id,
                    "title": details.get("title"),
                    "poster_path": details.get("poster_path"),
                    "vote_average": details.get("vote_average", 0.0),
                    "release_date": details.get("release_date"),
                    "overview": details.get("overview"),
                    "recommendation_score": 0.5 + (match_count * 0.1),
                    "reason": f"Matches your interest in {', '.join(pref_genres[:2])}"
                })
        return results

hybrid_recommender = HybridRecommender()
