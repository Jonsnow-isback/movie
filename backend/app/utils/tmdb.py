import httpx
import logging
import os
import pandas as pd
from typing import Dict, Any, List, Optional
from app.config import settings

logger = logging.getLogger(__name__)

# Map genre IDs to text for TMDB response emulation
GENRE_MAP = {
    28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
    99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
    27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
    878: "Science Fiction", 10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western"
}

class TMDBClient:
    def __init__(self):
        self.api_key = settings.TMDB_API_KEY
        self.base_url = settings.TMDB_BASE_URL
        self.headers = {
            "accept": "application/json",
        }
        if self.api_key and len(self.api_key) > 30:
            self.headers["Authorization"] = f"Bearer {self.api_key}"
            self.params = {}
        else:
            self.params = {"api_key": self.api_key}
            
        self.local_movies_df = pd.DataFrame()
        self.local_loaded = False

    def _is_configured(self) -> bool:
        return bool(self.api_key)

    def _load_local_dataset(self):
        """Loads and indexes the MovieLens local dataset for offline searches and lookups."""
        if self.local_loaded:
            return
            
        data_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ml", "data", "ml-latest-small")
        movies_csv = os.path.join(data_dir, "movies.csv")
        links_csv = os.path.join(data_dir, "links.csv")
        
        if os.path.exists(movies_csv) and os.path.exists(links_csv):
            try:
                movies = pd.read_csv(movies_csv)
                links = pd.read_csv(links_csv).dropna(subset=["tmdbId"])
                links["tmdbId"] = links["tmdbId"].astype(int)
                
                # Merge to map MovieLens movieId to TMDB tmdbId
                df = pd.merge(movies, links, on="movieId", how="inner")
                df = df.drop_duplicates(subset=["tmdbId"])
                self.local_movies_df = df
                self.local_loaded = True
                logger.info(f"Offline TMDB Client loaded {len(self.local_movies_df)} local movies successfully.")
            except Exception as e:
                logger.error(f"Failed to load offline dataset in TMDB client: {e}")
        else:
            logger.warning("MovieLens dataset files not found. Local offline search is limited.")

    def _format_local_row_to_tmdb(self, row: pd.Series) -> Dict[str, Any]:
        """Convert a pandas row from links/movies merge into TMDB structure."""
        genres_list = row["genres"].split("|") if isinstance(row["genres"], str) else []
        genre_ids = []
        for g_id, g_name in GENRE_MAP.items():
            if g_name in genres_list:
                genre_ids.append(g_id)
                
        return {
            "id": int(row["tmdbId"]),
            "title": row["title"],
            "overview": f"A classic movie: {row['title']}. (Configure TMDB API key to load full description and trailers.)",
            "poster_path": None,
            "backdrop_path": None,
            "release_date": "N/A",
            "vote_average": 4.0,
            "vote_count": 100,
            "popularity": 50.0,
            "genre_ids": genre_ids
        }

    async def get_trending(self, time_window: str = "week", page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                # Return the first 12 movies in dataset as trending list
                sample = self.local_movies_df.head(12)
                return {
                    "page": 1,
                    "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()],
                    "total_pages": 1,
                    "total_results": len(sample)
                }
            return {"page": 1, "results": [], "total_pages": 1, "total_results": 0}
        
        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "page": page}
                response = await client.get(
                    f"{self.base_url}/trending/movie/{time_window}",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error fetching trending from TMDB: {e}. Falling back to local data.")
                # Fallback to local
                self._load_local_dataset()
                if self.local_loaded:
                    sample = self.local_movies_df.head(12)
                    return {
                        "page": 1,
                        "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]
                    }
                return {"page": 1, "results": []}

    async def get_popular(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                # Take next 12 movies
                sample = self.local_movies_df.iloc[12:24]
                return {
                    "page": 1,
                    "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]
                }
            return {"page": 1, "results": []}
            
        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "page": page}
                response = await client.get(
                    f"{self.base_url}/movie/popular",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error fetching popular: {e}")
                self._load_local_dataset()
                if self.local_loaded:
                    sample = self.local_movies_df.iloc[12:24]
                    return {"page": 1, "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]}
                return {"page": 1, "results": []}

    async def get_top_rated(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                # Take next 12 movies
                sample = self.local_movies_df.iloc[24:36]
                return {
                    "page": 1,
                    "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]
                }
            return {"page": 1, "results": []}
            
        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "page": page}
                response = await client.get(
                    f"{self.base_url}/movie/top_rated",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error fetching top rated: {e}")
                self._load_local_dataset()
                if self.local_loaded:
                    sample = self.local_movies_df.iloc[24:36]
                    return {"page": 1, "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]}
                return {"page": 1, "results": []}

    async def get_upcoming(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                sample = self.local_movies_df.iloc[36:48]
                return {
                    "page": 1,
                    "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]
                }
            return {"page": 1, "results": []}
            
        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "page": page}
                response = await client.get(
                    f"{self.base_url}/movie/upcoming",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error fetching upcoming: {e}")
                self._load_local_dataset()
                if self.local_loaded:
                    sample = self.local_movies_df.iloc[36:48]
                    return {"page": 1, "results": [self._format_local_row_to_tmdb(row) for _, row in sample.iterrows()]}
                return {"page": 1, "results": []}

    async def search_movies(self, query: str, page: int = 1) -> Dict[str, Any]:
        if not query:
            return {"page": 1, "results": [], "total_pages": 1, "total_results": 0}
            
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                # Perform a contains search on the title
                matched = self.local_movies_df[self.local_movies_df["title"].str.contains(query, case=False, na=False)]
                
                # Paginate locally
                page_size = 12
                start_idx = (page - 1) * page_size
                end_idx = start_idx + page_size
                
                page_results = matched.iloc[start_idx:end_idx]
                total_pages = max(1, (len(matched) + page_size - 1) // page_size)
                
                return {
                    "page": page,
                    "results": [self._format_local_row_to_tmdb(row) for _, row in page_results.iterrows()],
                    "total_pages": total_pages,
                    "total_results": len(matched)
                }
            return {"page": 1, "results": [], "total_pages": 1, "total_results": 0}

        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "query": query, "page": page}
                response = await client.get(
                    f"{self.base_url}/search/movie",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error searching on TMDB: {e}. Falling back to local search.")
                self._load_local_dataset()
                if self.local_loaded:
                    matched = self.local_movies_df[self.local_movies_df["title"].str.contains(query, case=False, na=False)]
                    page_results = matched.iloc[0:12]
                    return {
                        "page": 1,
                        "results": [self._format_local_row_to_tmdb(row) for _, row in page_results.iterrows()],
                        "total_pages": 1,
                        "total_results": len(matched)
                    }
                return {"page": 1, "results": []}

    async def get_movie_details(self, tmdb_id: int) -> Dict[str, Any]:
        if not self._is_configured():
            self._load_local_dataset()
            if self.local_loaded:
                matched = self.local_movies_df[self.local_movies_df["tmdbId"] == tmdb_id]
                if not matched.empty:
                    row = matched.iloc[0]
                    genres_list = row["genres"].split("|") if isinstance(row["genres"], str) else []
                    
                    return {
                        "id": tmdb_id,
                        "title": row["title"],
                        "overview": f"A classic movie: {row['title']}. (Configure TMDB API key to load full description, posters and trailers.)",
                        "poster_path": None,
                        "backdrop_path": None,
                        "release_date": "N/A",
                        "vote_average": 4.0,
                        "vote_count": 100,
                        "genres": [{"id": idx, "name": name} for idx, name in enumerate(genres_list)],
                        "runtime": 120,
                        "credits": {
                            "cast": [],
                            "crew": []
                        },
                        "videos": {"results": []},
                        "keywords": {"keywords": []}
                    }
            return {}

        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "append_to_response": "credits,videos,keywords"}
                response = await client.get(
                    f"{self.base_url}/movie/{tmdb_id}",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error fetching details from TMDB: {e}. Falling back to offline lookup.")
                self._load_local_dataset()
                if self.local_loaded:
                    matched = self.local_movies_df[self.local_movies_df["tmdbId"] == tmdb_id]
                    if not matched.empty:
                        row = matched.iloc[0]
                        genres_list = row["genres"].split("|") if isinstance(row["genres"], str) else []
                        return {
                            "id": tmdb_id,
                            "title": row["title"],
                            "overview": f"A classic movie: {row['title']}. (Configure TMDB API key to load full details.)",
                            "genres": [{"id": idx, "name": name} for idx, name in enumerate(genres_list)],
                            "poster_path": None,
                            "backdrop_path": None
                        }
                return {}

    async def get_movie_recommendations(self, tmdb_id: int, page: int = 1) -> Dict[str, Any]:
        self._load_local_dataset()
        if self.local_loaded:
            # Emulate some recommendations from same first characters of genre
            matched = self.local_movies_df.head(6)
            return {
                "page": 1,
                "results": [self._format_local_row_to_tmdb(row) for _, row in matched.iterrows()]
            }
        return {"page": 1, "results": []}

tmdb_client = TMDBClient()
