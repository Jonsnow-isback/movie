import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Film, Search, Heart, History, User, Settings, Info, 
  LogOut, LogIn, Menu, X, Star, Sparkles
} from 'lucide-react';
import { useCineMatchAuth } from '../context/AuthContext';
import { movieService } from '../services/api';

const Layout = ({ children }) => {
  const { user, isSignedIn, signIn, signOut, isMock } = useCineMatchAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const autocompleteRef = useRef(null);

  // Handle click outside to close search suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch search autocomplete suggestions
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const data = await movieService.search(searchQuery.trim());
        const results = data.results || [];
        setSuggestions(results.slice(0, 5));
      } catch (err) {
        console.error('Error fetching autocomplete:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const navItems = [
    { label: 'Home', path: '/', icon: Film },
    { label: 'Favorites', path: '/favorites', icon: Heart, requiresAuth: true },
    { label: 'Watch History', path: '/history', icon: History, requiresAuth: true },
    { label: 'Profile', path: '/profile', icon: User, requiresAuth: true },
    { label: 'About', path: '/about', icon: Info },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-navbar h-16 flex items-center justify-between px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-white font-sans group">
          <div className="bg-accent p-1.5 rounded-lg group-hover:bg-accent-hover transition-colors">
            <Film className="w-5 h-5 text-white" />
          </div>
          <span className="bg-gradient-to-r from-white to-blue-400 bg-clip-text text-transparent">CineMatch</span>
          <span className="text-accent text-xs font-semibold px-1 py-0.5 rounded border border-accent/30 bg-accent/10">AI</span>
        </Link>

        {/* Search Autocomplete Form */}
        <div ref={autocompleteRef} className="hidden md:block relative w-96">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Search movies, cast, genres..."
                className="w-full h-10 pl-10 pr-4 text-sm rounded-full glass-input text-white"
              />
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-cinema-gray" />
            </div>
          </form>

          {/* Autocomplete Suggestions Box */}
          {showSuggestions && (searchQuery.trim().length >= 2) && (
            <div className="absolute top-12 left-0 right-0 glass-card rounded-2xl overflow-hidden p-2 z-50">
              {isSearching ? (
                <div className="text-sm p-4 text-cinema-gray flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-accent border-t-transparent animate-spin"></div>
                  Searching...
                </div>
              ) : suggestions.length === 0 ? (
                <div className="text-sm p-4 text-cinema-gray">No movies found.</div>
              ) : (
                <div className="flex flex-col gap-1">
                  {suggestions.map((movie) => (
                    <button
                      key={movie.id}
                      onClick={() => {
                        setShowSuggestions(false);
                        setSearchQuery('');
                        navigate(`/movie/${movie.id}`);
                      }}
                      className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-xl text-left w-full transition-colors"
                    >
                      {movie.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w92${movie.poster_path}`}
                          alt={movie.title}
                          className="w-8 h-12 object-cover rounded-md flex-shrink-0"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/92x138?text=Poster'; }}
                        />
                      ) : (
                        <div className="w-8 h-12 bg-white/10 rounded-md flex items-center justify-center text-[10px] text-cinema-gray">No image</div>
                      )}
                      <div className="overflow-hidden">
                        <p className="text-sm font-semibold text-white truncate">{movie.title}</p>
                        <div className="flex items-center gap-2 text-xs text-cinema-gray mt-0.5">
                          <span>{movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</span>
                          <span className="flex items-center gap-0.5 text-yellow-500">
                            <Star className="w-3 h-3 fill-yellow-500" />
                            {movie.vote_average ? movie.vote_average.toFixed(1) : '0.0'}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right side navigation & user tools */}
        <div className="hidden md:flex items-center gap-6">
          <nav className="flex items-center gap-6">
            {navItems.map((item) => {
              if (item.requiresAuth && !isSignedIn) return null;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`text-sm font-medium transition-colors ${
                    isActive ? 'text-accent font-semibold' : 'text-cinema-gray hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* User Profile Button */}
          <div className="flex items-center gap-3 border-l border-white/10 pl-6">
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link to="/profile" className="flex items-center gap-2 group">
                  {user?.imageUrl ? (
                    <img src={user.imageUrl} alt={user.fullName} className="w-8 h-8 rounded-full object-cover border border-accent" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-sm font-semibold text-white">
                      {user?.firstName ? user.firstName[0] : 'U'}
                    </div>
                  )}
                  <span className="text-sm font-medium text-cinema-gray group-hover:text-white transition-colors">
                    {user?.firstName || 'Explorer'}
                  </span>
                </Link>
                <button
                  onClick={signOut}
                  title="Logout"
                  className="p-1.5 rounded-lg text-cinema-gray hover:text-white hover:bg-white/5 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={signIn}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-full shadow-neon-blue transition-all"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
            {isMock && isSignedIn && (
              <span className="text-[10px] text-accent/80 font-bold px-1.5 py-0.5 rounded-full border border-accent/30 bg-accent/5">
                MOCK AUTH
              </span>
            )}
          </div>
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="md:hidden p-2 rounded-lg text-cinema-gray hover:text-white focus:outline-none"
        >
          {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Mobile Drawer Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 bg-background/95 backdrop-blur-lg pt-20 px-6 flex flex-col md:hidden animate-fade-in">
          {/* Mobile search bar */}
          <form onSubmit={handleSearchSubmit} className="mb-8">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="w-full h-11 pl-11 pr-4 rounded-full glass-input text-white text-sm"
              />
              <Search className="absolute left-4 top-3.5 w-4 h-4 text-cinema-gray" />
            </div>
          </form>

          <nav className="flex flex-col gap-6 text-lg font-medium">
            {navItems.map((item) => {
              if (item.requiresAuth && !isSignedIn) return null;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 py-2 ${
                    isActive ? 'text-accent font-bold' : 'text-cinema-gray hover:text-white'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto mb-8 border-t border-white/10 pt-6">
            {isSignedIn ? (
              <div className="flex flex-col gap-4">
                <Link 
                  to="/profile" 
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3"
                >
                  {user?.imageUrl ? (
                    <img src={user.imageUrl} alt={user.fullName} className="w-10 h-10 rounded-full object-cover border border-accent" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-base font-semibold text-white">
                      {user?.firstName ? user.firstName[0] : 'U'}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-white">{user?.fullName}</p>
                    <p className="text-xs text-cinema-gray">{user?.primaryEmailAddress?.emailAddress}</p>
                  </div>
                </Link>
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    signOut();
                  }}
                  className="flex items-center gap-2 text-cinema-gray hover:text-cinema-red py-2 text-left"
                >
                  <LogOut className="w-5 h-5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  signIn();
                }}
                className="flex items-center justify-center gap-2 w-full py-3 bg-accent hover:bg-accent-hover text-white font-bold rounded-xl shadow-neon-blue transition-all"
              >
                <LogIn className="w-5 h-5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-grow pt-20 pb-12 px-4 md:px-8 max-w-7xl mx-auto w-full">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-xs text-cinema-gray">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; {new Date().getFullYear()} CineMatch AI. Built with React, FastAPI & ML.</p>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-white transition-colors">About</Link>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub</a>
            <a href="https://themoviedb.org" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">TMDB API</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
