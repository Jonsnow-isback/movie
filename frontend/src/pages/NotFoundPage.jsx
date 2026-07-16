import React from 'react';
import { Link } from 'react-router-dom';
import { Film, ArrowLeft } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4">
      <div className="max-w-md w-full glass-card rounded-2xl p-8 border border-white/5 bg-white/2 text-center space-y-6 animate-pop-in">
        <div className="relative mx-auto bg-accent/10 border border-accent/30 p-4 rounded-2xl w-fit text-accent">
          <Film className="w-12 h-12" />
          <span className="absolute -top-1 -right-1 bg-cinema-red text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            404
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold text-white">Scene Not Found</h1>
          <p className="text-sm text-cinema-gray">
            The page you are looking for has been cut from the final reel. It may have moved or no longer exists.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 w-full py-3 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-xl transition-all shadow-neon-blue"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
