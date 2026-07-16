import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';

const MovieCarousel = ({ movies = [], favoritesList = [], onFavoriteChanged = null }) => {
  const scrollRef = useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  // Check scroll position to display/hide navigation arrows
  const checkScrollPosition = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 10);
      // Give 5px wiggle room for floating point arithmetic in zooms
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    checkScrollPosition();
    window.addEventListener('resize', checkScrollPosition);
    return () => window.removeEventListener('resize', checkScrollPosition);
  }, [movies]);

  const handleScroll = () => {
    checkScrollPosition();
  };

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      // Scroll by 80% of screen width for nice spacing
      const scrollAmount = direction === 'left' ? -clientWidth * 0.8 : clientWidth * 0.8;
      scrollRef.current.scrollBy({
        left: scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (!movies || movies.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 glass-card rounded-2xl border border-white/5 bg-white/2">
        <p className="text-sm text-cinema-gray">No movies available in this list.</p>
      </div>
    );
  }

  const favSet = new Set(favoritesList);

  return (
    <div className="relative group/carousel">
      {/* Scrollable Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex gap-4 md:gap-5 overflow-x-auto overflow-y-hidden py-4 px-1 no-scrollbar snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none' }}
      >
        {movies.map((movie) => {
          // Normalize tmdb id checks from recommendations vs search
          const movieDbId = movie.tmdb_id || movie.id;
          const isFav = favSet.has(movieDbId);
          return (
            <div key={movieDbId} className="w-[150px] sm:w-[180px] md:w-[210px] flex-shrink-0 snap-start">
              <MovieCard
                id={movieDbId}
                title={movie.title}
                posterPath={movie.poster_path}
                voteAverage={movie.vote_average}
                releaseDate={movie.release_date}
                initialIsFavorite={isFav}
                onFavoriteChanged={onFavoriteChanged}
              />
            </div>
          );
        })}
      </div>

      {/* Left Chevron Button */}
      {showLeftArrow && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-2 top-[40%] -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/10 shadow-lg backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all duration-300 z-20 hover:scale-110"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      {/* Right Chevron Button */}
      {showRightArrow && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-2 top-[40%] -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/10 shadow-lg backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all duration-300 z-20 hover:scale-110"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};

export default MovieCarousel;
