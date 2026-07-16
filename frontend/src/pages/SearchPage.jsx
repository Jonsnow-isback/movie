import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Loader2 } from 'lucide-react';
import { movieService, userService } from '../services/api';
import { useCineMatchAuth } from '../context/AuthContext';
import MovieCard from '../components/MovieCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  
  const { isSignedIn } = useCineMatchAuth();

  const [inputQuery, setInputQuery] = useState(queryParam);
  const [movies, setMovies] = useState([]);
  const [favorites, setFavorites] = useState([]);
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const fetchResults = async (searchQuery, pageNum, loadMore = false) => {
    if (!searchQuery.trim()) return;
    
    try {
      if (loadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      // Query TMDB search proxy
      const data = await movieService.search(searchQuery, pageNum);
      const results = data.results || [];
      
      if (loadMore) {
        setMovies((prev) => [...prev, ...results]);
      } else {
        setMovies(results);
      }

      setPage(data.page || 1);
      setTotalPages(data.total_pages || 1);

      // Load user favorites to show correctly bookmarked heart states
      if (isSignedIn) {
        const favs = await userService.getFavorites();
        setFavorites(favs.map((f) => f.tmdb_id));
      }
    } catch (err) {
      console.error('Error searching movies:', err);
      setError('Search query failed. Please verify the backend is active.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Re-run search whenever url search query param changes
  useEffect(() => {
    setInputQuery(queryParam);
    if (queryParam) {
      fetchResults(queryParam, 1, false);
    } else {
      setMovies([]);
    }
  }, [queryParam, isSignedIn]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (inputQuery.trim()) {
      setSearchParams({ q: inputQuery.trim() });
    }
  };

  const handleLoadMore = () => {
    if (page < totalPages && !loadingMore) {
      fetchResults(queryParam, page + 1, true);
    }
  };

  const handleFavoriteChanged = (tmdbId, isAdded) => {
    if (isAdded) {
      setFavorites(prev => [...prev, tmdbId]);
    } else {
      setFavorites(prev => prev.filter(id => id !== tmdbId));
    }
  };

  return (
    <div className="space-y-8 py-4">
      {/* Search Input Bar Section */}
      <section className="max-w-2xl mx-auto">
        <form onSubmit={handleSearchSubmit} className="relative">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Search for movies, actors, directors, genres..."
            className="w-full h-12 pl-12 pr-28 rounded-xl glass-input text-white text-sm"
          />
          <Search className="absolute left-4 top-4 w-5 h-5 text-cinema-gray" />
          <button
            type="submit"
            className="absolute right-2 top-2 h-8 px-4 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Search
          </button>
        </form>
      </section>

      {/* Results Header */}
      {queryParam && (
        <div className="border-l-4 border-accent pl-4">
          <h2 className="text-xl font-bold text-white">
            Search Results for "{queryParam}"
          </h2>
          <p className="text-xs text-cinema-gray mt-0.5">
            Showing {movies.length} matching films
          </p>
        </div>
      )}

      {error && (
        <div className="text-center py-10 max-w-sm mx-auto space-y-4">
          <p className="text-cinema-gray">{error}</p>
        </div>
      )}

      {/* Results Grid / Loaders */}
      {loading ? (
        <LoadingSkeleton.Grid />
      ) : movies.length === 0 && queryParam ? (
        <div className="text-center py-20 text-cinema-gray">
          No movies found matching "{queryParam}". Try searching for something else.
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {movies.map((movie) => {
              const isFav = favorites.includes(movie.id);
              return (
                <MovieCard
                  key={movie.id}
                  id={movie.id}
                  title={movie.title}
                  posterPath={movie.poster_path}
                  voteAverage={movie.vote_average}
                  releaseDate={movie.release_date}
                  initialIsFavorite={isFav}
                  onFavoriteChanged={handleFavoriteChanged}
                />
              );
            })}
          </div>

          {/* Load More Trigger */}
          {page < totalPages && (
            <div className="flex justify-center pt-4">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold rounded-xl border border-white/10 transition-colors"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                    Loading More...
                  </>
                ) : (
                  'Load More Movies'
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchPage;
