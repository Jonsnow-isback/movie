import React from 'react';

// Single movie card placeholder shimmer
export const MovieCardSkeleton = () => {
  return (
    <div className="w-full rounded-2xl border border-white/5 bg-white/2 overflow-hidden animate-pulse">
      {/* Aspect Ratio 2:3 Poster Area */}
      <div className="aspect-[2/3] shimmer-bg w-full"></div>
      <div className="p-3 space-y-2">
        <div className="h-3 shimmer-bg rounded-md w-3/4"></div>
        <div className="flex justify-between items-center">
          <div className="h-2 shimmer-bg rounded-md w-1/4"></div>
          <div className="h-2 shimmer-bg rounded-md w-1/4"></div>
        </div>
      </div>
    </div>
  );
};

// Shimmer grid of movie cards
export const MovieGridSkeleton = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <MovieCardSkeleton key={idx} />
      ))}
    </div>
  );
};

// Carousel loader
export const MovieCarouselSkeleton = ({ count = 6 }) => {
  return (
    <div className="flex gap-4 md:gap-5 overflow-hidden py-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="w-[150px] sm:w-[180px] md:w-[210px] flex-shrink-0">
          <MovieCardSkeleton />
        </div>
      ))}
    </div>
  );
};

// Full Page detailed shimmer
export const MovieDetailsSkeleton = () => {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Banner Area */}
      <div className="h-[25vh] md:h-[45vh] w-full rounded-3xl shimmer-bg"></div>
      
      {/* Layout Content */}
      <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-8">
        <div className="hidden md:block rounded-2xl aspect-[2/3] w-full shimmer-bg"></div>
        <div className="space-y-6">
          <div className="h-8 shimmer-bg rounded-lg w-1/2"></div>
          <div className="flex gap-4">
            <div className="h-4 shimmer-bg rounded-md w-20"></div>
            <div className="h-4 shimmer-bg rounded-md w-16"></div>
            <div className="h-4 shimmer-bg rounded-md w-24"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 shimmer-bg rounded-md w-full"></div>
            <div className="h-4 shimmer-bg rounded-md w-full"></div>
            <div className="h-4 shimmer-bg rounded-md w-3/4"></div>
          </div>
          <div className="pt-6 border-t border-white/5 space-y-4">
            <div className="h-6 shimmer-bg rounded-md w-1/4"></div>
            <div className="flex gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="w-16 h-16 rounded-full shimmer-bg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const LoadingSkeleton = {
  Card: MovieCardSkeleton,
  Grid: MovieGridSkeleton,
  Carousel: MovieCarouselSkeleton,
  Details: MovieDetailsSkeleton
};

export default LoadingSkeleton;
