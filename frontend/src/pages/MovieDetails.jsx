import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Heart, Calendar, Clock, Film, Play, User as UserIcon } from 'lucide-react';
import { useCineMatchAuth } from '../context/AuthContext';
import { movieService, userService } from '../services/api';
import MovieCarousel from '../components/MovieCarousel';
import LoadingSkeleton from '../components/LoadingSkeleton';

const MovieDetails = () => {
  const { id } = useParams();
  const tmdbId = parseInt(id, 10);
  const { isSignedIn, signIn } = useCineMatchAuth();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isFavorite, setIsFavorite] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [favoritesList, setFavoritesList] = useState([]);
  const [similarMovies, setSimilarMovies] = useState([]);

  useEffect(() => {
    const fetchMovieData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch details from TMDB proxy
        const details = await movieService.getDetails(tmdbId);
        setMovie(details);

        // Load similar movies
        const similar = await movieService.getTrending('week'); // Fallback similarity query
        setSimilarMovies((similar.results || []).slice(0, 10));

        // If authenticated, sync favorites, rating, and watch history
        if (isSignedIn) {
          const [favs, ratings] = await Promise.all([
            userService.getFavorites(),
            userService.getRatings(),
          ]);

          const isFav = favs.some((f) => f.tmdb_id === tmdbId);
          setIsFavorite(isFav);
          setFavoritesList(favs.map((f) => f.tmdb_id));

          const ratingRecord = ratings.find((r) => r.tmdb_id === tmdbId);
          setUserRating(ratingRecord ? ratingRecord.rating : 0);

          // Add to watch history
          await userService.addToWatchHistory({
            tmdb_id: tmdbId,
            title: details.title,
            poster_path: details.poster_path,
          });
        }
      } catch (err) {
        console.error('Error fetching movie details:', err);
        setError('Failed to load movie details. Verify the backend server is active.');
      } finally {
        setLoading(false);
      }
    };

    fetchMovieData();
  }, [tmdbId, isSignedIn]);

  const handleFavoriteToggle = async () => {
    if (!isSignedIn) {
      signIn();
      return;
    }

    try {
      if (isFavorite) {
        await userService.removeFavorite(tmdbId);
        setIsFavorite(false);
      } else {
        await userService.addFavorite({
          tmdb_id: tmdbId,
          title: movie.title,
          poster_path: movie.poster_path,
        });
        setIsFavorite(true);
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  const handleRateMovie = async (ratingVal) => {
    if (!isSignedIn) {
      signIn();
      return;
    }

    try {
      await userService.submitRating(tmdbId, ratingVal);
      setUserRating(ratingVal);
    } catch (err) {
      console.error('Error rating movie:', err);
    }
  };

  if (loading) {
    return <LoadingSkeleton.Details />;
  }

  if (error || !movie) {
    return (
      <div className="text-center py-20 max-w-md mx-auto space-y-4">
        <h3 className="text-xl font-bold text-white">Movie Not Found</h3>
        <p className="text-cinema-gray">{error || 'Unable to locate movie details.'}</p>
        <Link to="/" className="inline-block px-6 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg">
          Back to Home
        </Link>
      </div>
    );
  }

  // Find trailer YouTube key
  const videos = movie.videos?.results || [];
  const trailer = videos.find((v) => v.type === 'Trailer' && v.site === 'YouTube') || videos[0];

  const cast = (movie.credits?.cast || []).slice(0, 6);
  const director = movie.credits?.crew?.find((c) => c.job === 'Director')?.name || 'Unknown';
  
  const backdropUrl = movie.backdrop_path 
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` 
    : '';

  return (
    <div className="space-y-10 py-4">
      {/* Hero Banner with backdrop image */}
      <div className="relative h-[30vh] md:h-[50vh] rounded-3xl overflow-hidden border border-white/5 shadow-glass bg-cinema-dark">
        {backdropUrl && (
          <img 
            src={backdropUrl} 
            alt={movie.title}
            className="w-full h-full object-cover object-center opacity-45"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent flex flex-col justify-end p-6 md:p-10">
          <div className="space-y-4 max-w-3xl">
            <h1 className="text-3xl md:text-5xl font-black text-white font-sans tracking-tight">
              {movie.title}
            </h1>
            
            <div className="flex flex-wrap items-center gap-4 text-xs md:text-sm text-cinema-gray">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4 text-accent" />
                {movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-accent" />
                {movie.runtime ? `${movie.runtime} min` : 'N/A'}
              </span>
              <span className="flex items-center gap-1 text-yellow-500 font-semibold">
                <Star className="w-4 h-4 fill-current" />
                {movie.vote_average ? movie.vote_average.toFixed(1) : '0.0'} ({movie.vote_count || 0} votes)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Info Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8">
        {/* Left Side: Poster and Quick Actions */}
        <div className="space-y-6">
          <div className="rounded-2xl overflow-hidden border border-white/5 shadow-glass aspect-[2/3] bg-cinema-dark">
            <img
              src={movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : 'https://via.placeholder.com/300x450?text=No+Poster'}
              alt={movie.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Favorites & Ratings Widget */}
          <div className="p-5 rounded-2xl glass-card border border-white/5 space-y-4 text-center">
            <button
              onClick={handleFavoriteToggle}
              className={`w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 border transition-all ${
                isFavorite
                  ? 'bg-red-500 hover:bg-red-600 text-white border-red-500 shadow-md shadow-red-500/10'
                  : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'Favorited' : 'Add to Favorites'}
            </button>

            {/* AI Rating Stars */}
            <div className="pt-2 border-t border-white/5">
              <p className="text-xs text-cinema-gray mb-2">Rate to update AI Recommendations</p>
              <div className="flex justify-center items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRateMovie(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 text-yellow-500 focus:outline-none transition-transform hover:scale-115"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        (hoverRating || userRating) >= star ? 'fill-current' : 'text-gray-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {userRating > 0 && (
                <p className="text-xs text-accent font-semibold mt-1">You rated this: {userRating} / 5</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Details, Trailer & Cast */}
        <div className="space-y-8">
          {/* Overview */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white border-l-4 border-accent pl-3">Synopsis</h2>
            <p className="text-sm text-cinema-gray leading-relaxed">{movie.overview || 'No description available.'}</p>
          </section>

          {/* Director and Genres */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-white/5 py-4">
            <div>
              <p className="text-xs text-cinema-gray">Director</p>
              <p className="text-sm font-semibold text-white mt-0.5">{director}</p>
            </div>
            <div>
              <p className="text-xs text-cinema-gray">Genres</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {movie.genres?.map((g) => (
                  <span key={g.id} className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 bg-white/5 border border-white/10 rounded-full text-white">
                    {g.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Trailer Section */}
          {trailer && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white border-l-4 border-blue-500 pl-3 flex items-center gap-2">
                Official Trailer <Play className="w-4 h-4 text-blue-500" />
              </h2>
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-glass border border-white/5">
                <iframe
                  src={`https://www.youtube.com/embed/${trailer.key}`}
                  title={`${movie.title} Trailer`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                ></iframe>
              </div>
            </section>
          )}

          {/* Cast */}
          {cast.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-white border-l-4 border-cyan-400 pl-3">Top Cast</h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {cast.map((actor, idx) => (
                  <div key={idx} className="flex flex-col items-center text-center space-y-2">
                    {actor.profile_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                        alt={actor.name}
                        className="w-16 h-16 rounded-full object-cover border border-white/10 shadow-md"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-cinema-gray">
                        <UserIcon className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-white truncate max-w-[80px]">{actor.name}</p>
                      <p className="text-[10px] text-cinema-gray truncate max-w-[80px]">{actor.character}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Similar Movies Carousel */}
      <section className="space-y-4 pt-4">
        <h2 className="text-xl font-bold text-white border-l-4 border-yellow-500 pl-3">Similar Movies You May Like</h2>
        <MovieCarousel
          movies={similarMovies}
          favoritesList={favoritesList}
        />
      </section>
    </div>
  );
};

export default MovieDetails;
