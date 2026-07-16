import httpx
import logging
from typing import Dict, Any, List, Optional
from app.config import settings

logger = logging.getLogger(__name__)

# Rich, curated mock movies for fallback when TMDB API is not configured or fails
MOCK_MOVIES = [
    {
        "id": 27205,
        "title": "Inception",
        "overview": "Cobb, a skilled thief who steals valuable secrets from deep within the subconscious during the dream state, is offered a chance to regain his old life as payment for a task considered to be impossible: \"inception\", the implantation of another person's idea into their subconscious.",
        "poster_path": "/o0bgXYg54Z68297b41jOH5Wj37a.jpg",
        "backdrop_path": "/8ZmrCCma5wHhbrWr5K06Um265jn.jpg",
        "release_date": "2010-07-15",
        "vote_average": 8.4,
        "vote_count": 35000,
        "popularity": 120.5,
        "genres": ["Action", "Science Fiction", "Adventure"],
        "runtime": 148,
        "cast": ["Leonardo DiCaprio", "Joseph Gordon-Levitt", "Elliot Page", "Tom Hardy"],
        "director": "Christopher Nolan",
        "keywords": ["dream", "subconscious", "heist", "reality-bending"]
    },
    {
        "id": 155,
        "title": "The Dark Knight",
        "overview": "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets. The partnership proves to be effective, but they soon find themselves prey to a reign of chaos unleashed by a rising criminal mastermind known to the terrified citizens of Gotham as the Joker.",
        "poster_path": "/qJ2tWw35QgoVnBz7mPt8wQdJ4qy.jpg",
        "backdrop_path": "/nMKd8Qdz1HO1bBE2DUU6u1666gR.jpg",
        "release_date": "2008-07-16",
        "vote_average": 8.5,
        "vote_count": 31000,
        "popularity": 135.2,
        "genres": ["Drama", "Action", "Crime", "Thriller"],
        "runtime": 152,
        "cast": ["Christian Bale", "Heath Ledger", "Aaron Eckhart", "Maggie Gyllenhaal"],
        "director": "Christopher Nolan",
        "keywords": ["batman", "joker", "gotham", "vigilante", "chaos"]
    },
    {
        "id": 157336,
        "title": "Interstellar",
        "overview": "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
        "poster_path": "/gEU2Qv0wfd7u0x799nfrt2R3oa1.jpg",
        "backdrop_path": "/xJHokZbljvjC1OH0zL7TfwHSQqa.jpg",
        "release_date": "2014-11-05",
        "vote_average": 8.4,
        "vote_count": 33000,
        "popularity": 150.8,
        "genres": ["Adventure", "Drama", "Science Fiction"],
        "runtime": 169,
        "cast": ["Matthew McConaughey", "Anne Hathaway", "Jessica Chastain", "Michael Caine"],
        "director": "Christopher Nolan",
        "keywords": ["space travel", "wormhole", "black hole", "father-daughter", "time dilation"]
    },
    {
        "id": 680,
        "title": "Pulp Fiction",
        "overview": "A burger-loving hitman, his philosophical partner, a drug-addled gangster's moll, and a washed-up boxer converge in this sprawling, comedic crime caper. Their adventures unfurl in three stories that ingeniously trip back and forth in time.",
        "poster_path": "/d5iIlvFJm0UDVvqvnRaJaIfePHg.jpg",
        "backdrop_path": "/sua755HOfiQA6607v486636CeeG.jpg",
        "release_date": "1994-09-10",
        "vote_average": 8.5,
        "vote_count": 26000,
        "popularity": 90.3,
        "genres": ["Thriller", "Crime"],
        "runtime": 154,
        "cast": ["John Travolta", "Samuel L. Jackson", "Uma Thurman", "Bruce Willis"],
        "director": "Quentin Tarantino",
        "keywords": ["hitman", "non-linear narrative", "drugs", "boxing", "cult classic"]
    },
    {
        "id": 120,
        "title": "The Lord of the Rings: The Fellowship of the Ring",
        "overview": "Young hobbit Frodo Baggins, after inheriting a mysterious ring from his uncle Bilbo, must leave his home in order to keep it from falling into the hands of its evil creator. Along the way, a fellowship is formed to protect Frodo and help him deliver the Ring to the one place it can be destroyed: Mount Doom.",
        "poster_path": "/6oom5QDN2187QZu65AwmgN74xU9.jpg",
        "backdrop_path": "/53b2wR13a7rV7952C2yug57pSIi.jpg",
        "release_date": "2001-12-18",
        "vote_average": 8.4,
        "vote_count": 23000,
        "popularity": 115.1,
        "genres": ["Adventure", "Fantasy", "Action"],
        "runtime": 178,
        "cast": ["Elijah Wood", "Ian McKellen", "Viggo Mortensen", "Orlando Bloom"],
        "director": "Peter Jackson",
        "keywords": ["ring", "hobbit", "elves", "wizards", "middle earth"]
    },
    {
        "id": 603,
        "title": "The Matrix",
        "overview": "Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents who battle the vast and powerful computers who now rule the earth.",
        "poster_path": "/f89U3wL340m2Dkxzjb9uESk8eIS.jpg",
        "backdrop_path": "/o4p86o6H74L7776gW9bU73663n6.jpg",
        "release_date": "1999-03-30",
        "vote_average": 8.2,
        "vote_count": 24000,
        "popularity": 95.4,
        "genres": ["Action", "Science Fiction"],
        "runtime": 136,
        "cast": ["Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss", "Hugo Weaving"],
        "director": "Lana Wachowski",
        "keywords": ["simulation", "cyberpunk", "hacker", "kung fu", "dystopia"]
    },
    {
        "id": 13,
        "title": "Forrest Gump",
        "overview": "A man with a low IQ has accomplished great things in his life and been present during significant historic events—in each case, far exceeding what anyone imagined he could do. Yet, despite all the things he has attained, his one true love Elises him.",
        "poster_path": "/arw2tR3412rv9URhpjL36nAsjft.jpg",
        "backdrop_path": "/qdIMHd4YrV1jpTY7t4as20aUA2A.jpg",
        "release_date": "1994-06-23",
        "vote_average": 8.5,
        "vote_count": 25000,
        "popularity": 85.6,
        "genres": ["Comedy", "Drama", "Romance"],
        "runtime": 142,
        "cast": ["Tom Hanks", "Robin Wright", "Gary Sinise", "Sally Field"],
        "director": "Robert Zemeckis",
        "keywords": ["vietnam war", "running", "shrimp", "alabama", "innocence"]
    },
    {
        "id": 19995,
        "title": "Avatar",
        "overview": "In the 22nd century, a paraplegic Marine is dispatched to the moon Pandora on a unique mission, but becomes torn between following his orders and protecting the world he feels is his home.",
        "poster_path": "/kyeqW6V62BvgzA7VeG32j1hLsTq.jpg",
        "backdrop_path": "/vL516r7l7QZExVn0n7Vaoj2ieor.jpg",
        "release_date": "2009-12-10",
        "vote_average": 7.5,
        "vote_count": 29000,
        "popularity": 140.2,
        "genres": ["Action", "Adventure", "Fantasy", "Science Fiction"],
        "runtime": 162,
        "cast": ["Sam Worthington", "Zoe Saldana", "Sigourney Weaver", "Stephen Lang"],
        "director": "James Cameron",
        "keywords": ["pandora", "alien", "soldier", "nature", "indigenous"]
    },
    {
        "id": 24428,
        "title": "The Avengers",
        "overview": "When an unexpected enemy emerges that threatens global safety and security, Nick Fury, Director of the international peacekeeping agency known as S.H.I.E.L.D., finds himself in need of a team to pull the world back from the brink of disaster. Spanning the globe, a daring recruitment effort begins.",
        "poster_path": "/RYMX2wc7H6Yv46LFI5IQLB8n8q.jpg",
        "backdrop_path": "/9BBGoU1e9uU786g54Z3V89Gk2eor.jpg",
        "release_date": "2012-04-25",
        "vote_average": 7.7,
        "vote_count": 28000,
        "popularity": 130.4,
        "genres": ["Science Fiction", "Action", "Adventure"],
        "runtime": 143,
        "cast": ["Robert Downey Jr.", "Chris Evans", "Mark Ruffalo", "Chris Hemsworth"],
        "director": "Joss Whedon",
        "keywords": ["superhero", "marvel", "alien invasion", "team-up"]
    },
    {
        "id": 11,
        "title": "Star Wars",
        "overview": "Princess Leia is held hostage by the evil Imperial forces in their effort to take over the galactic Empire. Venturesome Luke Skywalker and dashing captain Han Solo team up with the loveable co-pilot Chewbacca, Obi-Wan Kenobi, and the droid duo R2-D2 and C-3PO to rescue the beautiful princess and restore peace and justice in the Galaxy.",
        "poster_path": "/6FfCtAuVAW6XJjZ7e19525EtzWg.jpg",
        "backdrop_path": "/nz8xUe7515gu6Z37ty49ec9i7j7.jpg",
        "release_date": "1977-05-25",
        "vote_average": 8.2,
        "vote_count": 18000,
        "popularity": 80.4,
        "genres": ["Adventure", "Action", "Science Fiction"],
        "runtime": 121,
        "cast": ["Mark Hamill", "Harrison Ford", "Carrie Fisher", "Alec Guinness"],
        "director": "George Lucas",
        "keywords": ["space opera", "force", "jedi", "empire", "rebellion"]
    }
]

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
        if self.api_key and len(self.api_key) > 30: # Check if it is a long read token or standard key
            self.headers["Authorization"] = f"Bearer {self.api_key}"
            self.params = {}
        else:
            self.params = {"api_key": self.api_key}

    def _is_configured(self) -> bool:
        return bool(self.api_key)

    def _get_mock_results(self, limit: int = 10) -> Dict[str, Any]:
        return {
            "page": 1,
            "results": [self._format_mock_movie_to_tmdb(m) for m in MOCK_MOVIES[:limit]],
            "total_pages": 1,
            "total_results": len(MOCK_MOVIES)
        }

    def _format_mock_movie_to_tmdb(self, m: Dict[str, Any]) -> Dict[str, Any]:
        # Formats the local database items into TMDB standard representation
        genre_ids = []
        for g_id, g_name in GENRE_MAP.items():
            if g_name in m.get("genres", []):
                genre_ids.append(g_id)
        return {
            "id": m["id"],
            "title": m["title"],
            "overview": m["overview"],
            "poster_path": m["poster_path"],
            "backdrop_path": m["backdrop_path"],
            "release_date": m["release_date"],
            "vote_average": m["vote_average"],
            "vote_count": m.get("vote_count", 100),
            "popularity": m.get("popularity", 50.0),
            "genre_ids": genre_ids
        }

    async def get_trending(self, time_window: str = "week", page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            return self._get_mock_results()
        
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
                logger.error(f"Error fetching trending movies from TMDB: {e}. Falling back to mocks.")
                return self._get_mock_results()

    async def get_popular(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            return self._get_mock_results()
        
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
                logger.error(f"Error fetching popular movies from TMDB: {e}. Falling back to mocks.")
                return self._get_mock_results()

    async def get_top_rated(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            return self._get_mock_results()
        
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
                logger.error(f"Error fetching top rated movies from TMDB: {e}. Falling back to mocks.")
                return self._get_mock_results()

    async def get_upcoming(self, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            return self._get_mock_results()
        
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
                logger.error(f"Error fetching upcoming movies from TMDB: {e}. Falling back to mocks.")
                return self._get_mock_results()

    async def search_movies(self, query: str, page: int = 1) -> Dict[str, Any]:
        if not query:
            return {"page": 1, "results": [], "total_pages": 1, "total_results": 0}
        
        if not self._is_configured():
            # Perform a simple string contains match on mock movies
            matched = [
                self._format_mock_movie_to_tmdb(m)
                for m in MOCK_MOVIES
                if query.lower() in m["title"].lower() or query.lower() in m["overview"].lower()
            ]
            return {
                "page": 1,
                "results": matched,
                "total_pages": 1,
                "total_results": len(matched)
            }
        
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
                logger.error(f"Error searching movies on TMDB: {e}")
                # Fallback to local filtering
                matched = [
                    self._format_mock_movie_to_tmdb(m)
                    for m in MOCK_MOVIES
                    if query.lower() in m["title"].lower() or query.lower() in m["overview"].lower()
                ]
                return {"page": 1, "results": matched, "total_pages": 1, "total_results": len(matched)}

    async def get_movie_details(self, tmdb_id: int) -> Dict[str, Any]:
        if not self._is_configured():
            for m in MOCK_MOVIES:
                if m["id"] == tmdb_id:
                    # Emulate detailed TMDB details structure
                    return {
                        "id": m["id"],
                        "title": m["title"],
                        "overview": m["overview"],
                        "poster_path": m["poster_path"],
                        "backdrop_path": m["backdrop_path"],
                        "release_date": m["release_date"],
                        "vote_average": m["vote_average"],
                        "vote_count": m.get("vote_count", 100),
                        "genres": [{"id": i, "name": name} for i, name in GENRE_MAP.items() if name in m["genres"]],
                        "runtime": m["runtime"],
                        "credits": {
                            "cast": [{"name": actor, "character": "Actor"} for actor in m["cast"]],
                            "crew": [{"name": m["director"], "job": "Director"}]
                        },
                        "videos": {"results": []},
                        "keywords": {"keywords": [{"id": i, "name": kw} for i, kw in enumerate(m["keywords"])]}
                    }
            return {}

        async with httpx.AsyncClient() as client:
            try:
                # Request details with credits, videos and keywords appended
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
                logger.error(f"Error fetching movie details ({tmdb_id}) from TMDB: {e}")
                # Try finding in mocks
                for m in MOCK_MOVIES:
                    if m["id"] == tmdb_id:
                        return self._format_mock_movie_to_tmdb(m)
                return {}

    async def get_movie_recommendations(self, tmdb_id: int, page: int = 1) -> Dict[str, Any]:
        if not self._is_configured():
            return self._get_mock_results(limit=5)
        
        async with httpx.AsyncClient() as client:
            try:
                params = {**self.params, "page": page}
                response = await client.get(
                    f"{self.base_url}/movie/{tmdb_id}/recommendations",
                    headers=self.headers,
                    params=params,
                    timeout=10.0
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error getting recommendations from TMDB for {tmdb_id}: {e}")
                return self._get_mock_results(limit=5)

tmdb_client = TMDBClient()
