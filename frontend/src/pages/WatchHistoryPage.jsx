import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Eye, Calendar, ArrowRight } from 'lucide-react';
import { userService } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';

const WatchHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await userService.getWatchHistory();
      setHistory(data || []);
    } catch (err) {
      console.error('Error loading history:', err);
      setError('Failed to retrieve watch history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const formatDate = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 py-6 animate-pulse">
        <div className="h-6 bg-white/5 w-1/4 rounded"></div>
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 bg-white/5 rounded-xl w-full"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8 py-4">
      <div className="border-l-4 border-accent pl-4">
        <h1 className="text-2xl font-bold text-white">Your Watch History</h1>
        <p className="text-xs text-cinema-gray mt-0.5">Chronological record of movies you've inspected</p>
      </div>

      {error && (
        <div className="text-center py-10 max-w-sm mx-auto">
          <p className="text-cinema-gray">{error}</p>
        </div>
      )}

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 max-w-md mx-auto glass-card rounded-2xl p-8 border border-white/5 bg-white/1">
          <div className="bg-white/5 p-4 rounded-full text-cinema-gray">
            <History className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white">No history recorded</h3>
          <p className="text-sm text-cinema-gray">
            Your watch history tracks pages you view. Start clicking on movie cards to explore 
            details and begin recording history.
          </p>
          <Link
            to="/"
            className="flex items-center gap-1.5 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-xl transition-all"
          >
            Start Exploring
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4 max-w-3xl">
          {history.map((record, idx) => (
            <div 
              key={record.id || idx} 
              className="flex items-center justify-between p-4 rounded-xl glass-card border border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex items-center gap-4">
                {record.poster_path ? (
                  <img 
                    src={`https://image.tmdb.org/t/p/w92${record.poster_path}`} 
                    alt={record.title} 
                    className="w-10 h-14 object-cover rounded-md flex-shrink-0"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/92x138?text=Poster'; }}
                  />
                ) : (
                  <div className="w-10 h-14 bg-white/10 rounded-md flex items-center justify-center text-[8px] text-cinema-gray">No poster</div>
                )}
                <div>
                  <h3 className="text-sm font-bold text-white hover:text-accent transition-colors">
                    <Link to={`/movie/${record.tmdb_id}`}>{record.title}</Link>
                  </h3>
                  <div className="flex items-center gap-1 text-[10px] text-cinema-gray mt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Viewed on {formatDate(record.watched_at)}</span>
                  </div>
                </div>
              </div>

              <Link
                to={`/movie/${record.tmdb_id}`}
                className="p-2 rounded-lg text-cinema-gray hover:text-white hover:bg-white/5 transition-colors"
                title="View details"
              >
                <Eye className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WatchHistoryPage;
