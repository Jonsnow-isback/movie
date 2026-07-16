import React, { useEffect, useState } from 'react';
import { Sparkles, TrendingUp, Flame, Star, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCineMatchAuth } from '../context/AuthContext';
import { movieService, recommendationService, userService } from '../services/api';
import MovieCarousel from '../components/MovieCarousel';
import LoadingSkeleton from '../components/LoadingSkeleton';

const HomePage = () => {
  const { isSignedIn, user } = useCineMatchAuth();
  
  const [hybridRecs, setHybridRecs] = useState([]);
  const [trending, setTrending] = useState([]);
  const [popular, setPopular] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [favorites, setFavorites] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch TMDB proxy lists in parallel
      const [trendingData, popularData, topRatedData] = await Promise.all([
        movieService.getTrending('week'),
        movieService.getPopular(),
        movieService.getTopRated()
      ]);

      setTrending(trendingData.results || []);
      setPopular(popularData.results || []);
      setTopRated(topRatedData.results || []);

      // If user is logged in, load personalized data
      if (isSignedIn) {
        const [recsData, favsData] = await Promise.all([
          recommendationService.getHybridRecommendations(12),
          userService.getFavorites()
        ]);
        setHybridRecs(recsData || []);
        setFavorites((favsData || []).map(f => f.tmdb_id));
      } else {
        setHybridRecs([]);
        setFavorites([]);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [isSignedIn]);

  // Sync favorites toggles dynamically across all carousels
  const handleFavoriteChanged = (tmdbId, isAdded) => {
    if (isAdded) {
      setFavorites(prev => [...prev, tmdbId]);
    } else {
      setFavorites(prev => prev.filter(id => id !== tmdbId));
    }
  };

  if (loading) {
    return (
      <div className="space-y-12 py-6">
        <div className="space-y-4">
          <div className="h-6 bg-white/5 w-1/4 rounded animate-pulse"></div>
          <LoadingSkeleton.Carousel />
        </div>
        <div className="space-y-4">
          <div className="h-6 bg-white/5 w-1/4 rounded animate-pulse"></div>
          <LoadingSkeleton.Carousel />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 max-w-md mx-auto">
        <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-full text-red-500">
          <Star className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white">Dashboard Unavailable</h3>
        <p className="text-sm text-cinema-gray">
          {error}
        </p>
        <button
          onClick={fetchDashboardData}
          className="px-6 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // Check if user is in cold-start (e.g. AI recs are just trending because user has no favorites/ratings)
  const isColdStart = isSignedIn && hybridRecs.length > 0 && hybridRecs.every(r => r.reason === 'Trending this week');

  return (
    <div className="space-y-12 py-4">
      {/* Welcome & Call-To-Action Banner */}
      {isSignedIn ? (
        <div className="p-6 rounded-2xl glass-card border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              Welcome back, {user?.firstName || 'Movie Lover'}! <Sparkles className="w-5 h-5 text-accent animate-pulse" />
            </h2>
            <p className="text-sm text-cinema-gray mt-1">
              Your AI recommendations are ready. CineMatch checks your favorites and ratings to learn your tastes.
            </p>
          </div>
          {isColdStart && (
            <Link
              to="/profile"
              className="flex items-center gap-2 px-5 py-2.5 bg-accent/10 border border-accent/30 text-accent hover:bg-accent/20 text-sm font-semibold rounded-xl transition-all self-start md:self-auto"
            >
              <Sliders className="w-4 h-4" />
              Configure Genre Preferences
            </Link>
          )}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-accent/20 via-blue-900/15 to-transparent border border-accent/20">
          <h2 className="text-xl font-bold text-white">Unlock AI-Powered Recommendations</h2>
          <p className="text-sm text-cinema-gray mt-1 max-w-2xl">
            CineMatch AI tracks your watch profile. Sign in to bookmark movies, submit ratings, and train your 
            custom collaborative SVD model in real-time.
          </p>
        </div>
      )}

      {/* AI Recommendations Section */}
      {isSignedIn && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-l-4 border-accent pl-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                CineMatch Hybrid AI Recs
                <Sparkles className="w-4 h-4 text-accent" />
              </h2>
              <p className="text-xs text-cinema-gray mt-0.5">Custom SVD + Content similarity algorithm</p>
            </div>
          </div>
          <MovieCarousel
            movies={hybridRecs}
            favoritesList={favorites}
            onFavoriteChanged={handleFavoriteChanged}
          />
        </section>
      )}

      {/* Trending Movies */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-l-4 border-blue-500 pl-4">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          <h2 className="text-xl font-bold text-white">Trending Movies</h2>
        </div>
        <MovieCarousel
          movies={trending}
          favoritesList={favorites}
          onFavoriteChanged={handleFavoriteChanged}
        />
      </section>

      {/* Popular Movies */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-l-4 border-cyan-400 pl-4">
          <Flame className="w-5 h-5 text-cyan-400" />
          <h2 className="text-xl font-bold text-white">Popular Releases</h2>
        </div>
        <MovieCarousel
          movies={popular}
          favoritesList={favorites}
          onFavoriteChanged={handleFavoriteChanged}
        />
      </section>

      {/* Top Rated Movies */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-l-4 border-yellow-500 pl-4">
          <Star className="w-5 h-5 text-yellow-500" />
          <h2 className="text-xl font-bold text-white">All-Time Top Rated</h2>
        </div>
        <MovieCarousel
          movies={topRated}
          favoritesList={favorites}
          onFavoriteChanged={handleFavoriteChanged}
        />
      </section>
    </div>
  );
};

export default HomePage;
