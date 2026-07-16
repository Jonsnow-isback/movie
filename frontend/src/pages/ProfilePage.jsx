import React, { useEffect, useState } from 'react';
import { User, Heart, Star, History, Check, Save } from 'lucide-react';
import { useCineMatchAuth } from '../context/AuthContext';
import { userService } from '../services/api';

const AVAILABLE_GENRES = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 
  'Drama', 'Family', 'Fantasy', 'Horror', 'Mystery', 
  'Romance', 'Science Fiction', 'Thriller', 'Western'
];

const ProfilePage = () => {
  const { user, signOut } = useCineMatchAuth();

  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefMessage, setPrefMessage] = useState('');

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const [favsData, historyData, ratingsData, prefsData] = await Promise.all([
        userService.getFavorites(),
        userService.getWatchHistory(),
        userService.getRatings(),
        userService.getPreferences()
      ]);

      setFavorites(favsData || []);
      setHistory(historyData || []);
      setRatings(ratingsData || []);
      setSelectedGenres(prefsData.favorite_genres || []);
    } catch (err) {
      console.error('Error fetching profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const handleGenreToggle = (genre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((g) => g !== genre)
        : [...prev, genre]
    );
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    setPrefMessage('');
    try {
      await userService.updatePreferences(selectedGenres);
      setPrefMessage('Preferences updated successfully!');
      setTimeout(() => setPrefMessage(''), 3000);
    } catch (err) {
      console.error('Error updating preferences:', err);
      setPrefMessage('Failed to update preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 py-6 animate-pulse">
        <div className="h-24 bg-white/5 rounded-2xl w-full"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 bg-white/5 rounded-2xl"></div>
          <div className="h-48 bg-white/5 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-4">
      {/* Profile Header Card */}
      <section className="p-6 rounded-2xl glass-card border border-white/5 flex flex-col sm:flex-row items-center gap-6">
        {user?.imageUrl ? (
          <img 
            src={user.imageUrl} 
            alt={user.fullName} 
            className="w-20 h-20 rounded-full object-cover border-2 border-accent"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center text-3xl font-bold text-white">
            {user?.firstName ? user.firstName[0] : 'U'}
          </div>
        )}
        <div className="text-center sm:text-left space-y-1 flex-grow">
          <h1 className="text-2xl font-bold text-white">{user?.fullName || 'CineMatch Explorer'}</h1>
          <p className="text-sm text-cinema-gray">{user?.primaryEmailAddress?.emailAddress || 'explorer@cinematch.ai'}</p>
          <button
            onClick={signOut}
            className="mt-2 text-xs font-semibold text-cinema-red hover:underline"
          >
            Sign Out Account
          </button>
        </div>
      </section>

      {/* Stats Counter Row */}
      <section className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-xl glass-card border border-white/5 text-center space-y-1">
          <Heart className="w-5 h-5 mx-auto text-red-500" />
          <p className="text-xl font-bold text-white">{favorites.length}</p>
          <p className="text-[10px] sm:text-xs text-cinema-gray uppercase tracking-wider">Favorites</p>
        </div>
        <div className="p-4 rounded-xl glass-card border border-white/5 text-center space-y-1">
          <Star className="w-5 h-5 mx-auto text-yellow-500" />
          <p className="text-xl font-bold text-white">{ratings.length}</p>
          <p className="text-[10px] sm:text-xs text-cinema-gray uppercase tracking-wider">Ratings</p>
        </div>
        <div className="p-4 rounded-xl glass-card border border-white/5 text-center space-y-1">
          <History className="w-5 h-5 mx-auto text-blue-500" />
          <p className="text-xl font-bold text-white">{history.length}</p>
          <p className="text-[10px] sm:text-xs text-cinema-gray uppercase tracking-wider">Watched</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Side: Genre Preferences Settings */}
        <div className="p-6 rounded-2xl glass-card border border-white/5 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Favorite Genres
            </h2>
            <p className="text-xs text-cinema-gray mt-0.5">
              Select genres to configure your recommendation cold-start profile
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {AVAILABLE_GENRES.map((genre) => {
              const isSelected = selectedGenres.includes(genre);
              return (
                <button
                  key={genre}
                  onClick={() => handleGenreToggle(genre)}
                  className={`flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    isSelected
                      ? 'bg-accent border-accent text-white shadow-md shadow-accent/20'
                      : 'bg-white/5 border-white/10 text-cinema-gray hover:text-white hover:bg-white/10'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                  {genre}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-white/5 pt-4">
            {prefMessage && (
              <p className={`text-xs font-semibold ${prefMessage.includes('success') ? 'text-green-400' : 'text-cinema-gray'}`}>
                {prefMessage}
              </p>
            )}
            <button
              onClick={handleSavePreferences}
              disabled={savingPrefs}
              className="flex items-center gap-1.5 ml-auto px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-bold rounded-xl shadow-neon-blue transition-colors"
            >
              <Save className="w-4 h-4" />
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>

        {/* Right Side: Ratings Log */}
        <div className="p-6 rounded-2xl glass-card border border-white/5 space-y-6 flex flex-col">
          <h2 className="text-lg font-bold text-white">Your Ratings History</h2>
          
          {ratings.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center text-center py-10 text-cinema-gray">
              <Star className="w-8 h-8 mb-2 text-cinema-gray opacity-30" />
              <p className="text-sm">You haven't rated any movies yet.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {ratings.map((rate) => (
                <div 
                  key={rate.id} 
                  className="flex items-center justify-between p-3 bg-white/3 border border-white/5 rounded-xl text-sm"
                >
                  <span className="font-semibold text-white">Movie ID #{rate.tmdb_id}</span>
                  <div className="flex items-center gap-1.5 text-yellow-500 font-bold">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{rate.rating} / 5</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
