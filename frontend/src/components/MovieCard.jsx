import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, Calendar, Film } from 'lucide-react';
import { useCineMatchAuth } from '../context/AuthContext';
import { userService } from '../services/api';

const MovieCard = ({ 
  id, 
  title, 
  posterPath, 
  voteAverage, 
  releaseDate, 
  initialIsFavorite = false,
  onFavoriteChanged = null 
}) => {
  const { isSignedIn, signIn } = useCineMatchAuth();
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [isToggling, setIsToggling] = useState(false);

  const tmdbId = parseInt(id, 10);
  const posterUrl = posterPath 
    ? `https://image.tmdb.org/t/p/w342${posterPath}` 
    : null;

  const year = releaseDate ? releaseDate.split('-')[0] : 'N/A';

  const handleFavoriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSignedIn) {
      signIn();
      return;
    }

    setIsToggling(true);
    try {
      if (isFavorite) {
        await userService.removeFavorite(tmdbId);
        setIsFavorite(false);
        if (onFavoriteChanged) onFavoriteChanged(tmdbId, false);
      } else {
        await userService.addFavorite({
          tmdb_id: tmdbId,
          title,
          poster_path: posterPath
        });
        setIsFavorite(true);
        if (onFavoriteChanged) onFavoriteChanged(tmdbId, true);
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Link 
      to={`/movie/${tmdbId}`} 
      className="group block relative rounded-2xl glass-card overflow-hidden hover:-translate-y-2 hover:shadow-glass-hover transition-all duration-300 w-full"
    >
      {/* Poster Image Container */}
      <div className="relative aspect-[2/3] movie-card-zoom overflow-hidden bg-cinema-dark">
        {posterUrl ? (
          <img 
            src={posterUrl} 
            alt={title} 
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => { e.target.src = ''; }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-cinema-dark to-slate-950 flex flex-col items-center justify-center p-4 text-center select-none group-hover:scale-105 transition-transform duration-500 border border-white/5">
            <Film className="w-8 h-8 text-accent/40 mb-2 animate-pulse" />
            <p className="text-xs font-bold text-white/95 line-clamp-3 px-1 leading-snug">{title}</p>
            <span className="text-[9px] uppercase tracking-wider text-accent mt-2 font-semibold">CineMatch AI</span>
          </div>
        )}

        {/* Favorite overlay button */}
        <button
          onClick={handleFavoriteClick}
          disabled={isToggling}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all duration-300 z-10 ${
            isFavorite 
              ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' 
              : 'bg-black/60 text-gray-300 hover:text-white hover:bg-black/80'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        {/* Shimmer gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <p className="text-sm font-semibold text-white truncate">{title}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="flex items-center gap-1 text-xs text-yellow-500 font-medium">
              <Star className="w-3.5 h-3.5 fill-current" />
              {voteAverage ? voteAverage.toFixed(1) : '0.0'}
            </span>
            <span className="flex items-center gap-1 text-xs text-cinema-gray">
              <Calendar className="w-3.5 h-3.5" />
              {year}
            </span>
          </div>
        </div>
      </div>

      {/* Under poster labels (for nice mobile/grid structure) */}
      <div className="p-3">
        <h3 className="text-xs font-semibold text-white truncate group-hover:text-accent transition-colors">
          {title}
        </h3>
        <div className="flex items-center justify-between mt-1 text-[10px] text-cinema-gray">
          <span>{year}</span>
          <span className="flex items-center gap-0.5 text-yellow-500 font-medium">
            <Star className="w-3 h-3 fill-current" />
            {voteAverage ? voteAverage.toFixed(1) : '0.0'}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default MovieCard;
