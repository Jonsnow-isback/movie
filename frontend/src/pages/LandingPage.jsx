import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Film, Compass, Heart, ArrowRight } from 'lucide-react';
import { useCineMatchAuth } from '../context/AuthContext';
import { movieService } from '../services/api';

const LandingPage = () => {
  const { isSignedIn, signIn } = useCineMatchAuth();
  const navigate = useNavigate();
  const [featuredMovies, setFeaturedMovies] = useState([]);

  // Redirect to home if already logged in
  useEffect(() => {
    if (isSignedIn) {
      navigate('/');
    }
  }, [isSignedIn, navigate]);

  // Load a few featured movies to show on the landing page
  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const data = await movieService.getTrending('week');
        setFeaturedMovies((data.results || []).slice(0, 6));
      } catch (err) {
        console.error('Error loading landing featured movies:', err);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="flex flex-col gap-16 py-8 md:py-16 text-center max-w-5xl mx-auto">
      {/* Hero Header Section */}
      <section className="flex flex-col items-center gap-6 animate-fade-in">
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-accent/30 bg-accent/5 text-accent text-xs font-semibold tracking-wide">
          <Sparkles className="w-3.5 h-3.5" />
          The Future of Movie Discovery
        </div>
        
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none font-sans max-w-3xl">
          Find Your Perfect Film With{' '}
          <span className="bg-gradient-to-r from-blue-500 via-accent to-cyan-400 bg-clip-text text-transparent">
            CineMatch AI
          </span>
        </h1>
        
        <p className="text-base sm:text-lg text-cinema-gray max-w-2xl mt-2">
          An advanced, hybrid AI-powered recommendation system. We combine text metadata profiles (TF-IDF) 
          and ratings patterns (Matrix Factorization) to recommend films you'll actually love.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mt-6">
          <button
            onClick={signIn}
            className="flex items-center justify-center gap-2 px-8 py-3.5 bg-accent hover:bg-accent-hover text-white font-bold rounded-xl shadow-neon-blue transition-all group"
          >
            Start Exploring Now
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* Feature Highlighting Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        <div className="p-6 rounded-2xl glass-card border border-white/5 space-y-4">
          <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-xl w-fit text-blue-400">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Content Filtering</h3>
          <p className="text-sm text-cinema-gray">
            Analyzes descriptions, themes, genres, cast members, and directors using TF-IDF 
            to identify structural movie matches.
          </p>
        </div>

        <div className="p-6 rounded-2xl glass-card border border-white/5 space-y-4">
          <div className="bg-cyan-500/10 border border-cyan-500/30 p-3 rounded-xl w-fit text-cyan-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Collaborative SVD</h3>
          <p className="text-sm text-cinema-gray">
            Leverages patterns from 100,000 ratings in the MovieLens dataset. It predicts how you'll 
            rate unseen movies based on similar users' behaviors.
          </p>
        </div>

        <div className="p-6 rounded-2xl glass-card border border-white/5 space-y-4">
          <div className="bg-purple-500/10 border border-purple-500/30 p-3 rounded-xl w-fit text-purple-400">
            <Heart className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Hybrid Synthesis</h3>
          <p className="text-sm text-cinema-gray">
            Combines content profiling and rating SVD matrices into a unified hybrid score. Overcomes 
            the cold-start problem by falling back to preferences.
          </p>
        </div>
      </section>

      {/* Featured movies preview */}
      <section className="space-y-6">
        <div className="text-left border-l-4 border-accent pl-4">
          <h2 className="text-2xl font-bold text-white">Featured Cinematic Hits</h2>
          <p className="text-sm text-cinema-gray">Sign in to add these to your watchlist and seed your AI engine.</p>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {featuredMovies.map((movie) => (
            <div 
              key={movie.id} 
              onClick={signIn}
              className="group cursor-pointer relative aspect-[2/3] rounded-xl overflow-hidden bg-cinema-dark border border-white/5"
            >
              <img 
                src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`} 
                alt={movie.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => { e.target.src = 'https://via.placeholder.com/342x513?text=Poster'; }}
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-3 text-center">
                <p className="text-xs font-semibold text-white">{movie.title}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
