import React, { useEffect, useState } from 'react';
import { Heart, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { userService } from '../services/api';
import MovieCard from '../components/MovieCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

const FavoritesPage = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await userService.getFavorites();
      setFavorites(data || []);
    } catch (err) {
      console.error('Error fetching favorites:', err);
      setError('Failed to load favorites. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleFavoriteRemoved = (tmdbId) => {
    // Instantly remove from local list when bookmark is toggled off
    setFavorites((prev) => prev.filter((f) => f.tmdb_id !== tmdbId));
  };

  if (loading) {
    return (
      <div className="space-y-6 py-6">
        <div className="h-6 bg-white/5 w-1/4 rounded animate-pulse"></div>
        <LoadingSkeleton.Grid />
      </div>
    );
  }

  return (
    <div className="space-y-8 py-4">
      <div className="border-l-4 border-accent pl-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Your Bookmarked Movies</h1>
          <p className="text-xs text-cinema-gray mt-0.5">These movies serve as anchors for Content similarity scoring</p>
        </div>
        <span className="text-xs font-bold px-3 py-1 bg-accent/15 border border-accent/30 text-accent rounded-full">
          {favorites.length} {favorites.length === 1 ? 'Movie' : 'Movies'}
        </span>
      </div>

      {error && (
        <div className="text-center py-10 max-w-sm mx-auto space-y-4">
          <p className="text-sm text-cinema-gray">{error}</p>
          <button onClick={fetchFavorites} className="px-4 py-2 bg-accent text-white text-xs font-bold rounded-lg">
            Retry
          </button>
        </div>
      )}

      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 max-w-md mx-auto glass-card rounded-2xl p-8 border border-white/5 bg-white/1">
          <div className="bg-white/5 p-4 rounded-full text-cinema-gray">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white">Your list is empty</h3>
          <p className="text-sm text-cinema-gray">
            Add movies to your favorites. They will appear here and instantly train the CineMatch AI engine 
            to identify similar content.
          </p>
          <Link
            to="/"
            className="flex items-center gap-1.5 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-xl shadow-neon-blue transition-all"
          >
            <Search className="w-4 h-4" />
            Discover Movies
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
          {favorites.map((movie) => (
            <MovieCard
              key={movie.tmdb_id}
              id={movie.tmdb_id}
              title={movie.title}
              posterPath={movie.poster_path}
              voteAverage={0} // We don't save vote average in the simple bookmark record
              releaseDate=""
              initialIsFavorite={true}
              onFavoriteChanged={handleFavoriteRemoved}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
