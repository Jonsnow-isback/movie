import React from 'react';
import { Compass, Sparkles, Heart, HelpCircle, Server, Code } from 'lucide-react';

const AboutPage = () => {
  return (
    <div className="space-y-12 py-4 max-w-4xl mx-auto">
      {/* Header Banner */}
      <section className="text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
          Inside the Recommendation Engines
        </h1>
        <p className="text-sm sm:text-base text-cinema-gray max-w-xl mx-auto">
          CineMatch AI uses dual-model hybrid intelligence to map the math of human preference.
        </p>
      </section>

      {/* Content based section */}
      <section className="p-6 rounded-2xl glass-card border border-white/5 space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-blue-500/10 p-3 rounded-xl text-blue-400 border border-blue-500/20">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">1. Content-Based Filtering (TF-IDF + Cosine Similarity)</h2>
            <p className="text-xs text-cinema-gray mt-0.5">Focuses on metadata properties of movies</p>
          </div>
        </div>

        <div className="text-sm text-cinema-gray space-y-4 leading-relaxed">
          <p>
            The Content-Based Filter models movie properties. For each movie, CineMatch builds a textual 
            "soup" containing the title, genres, and user tags from MovieLens.
          </p>
          <div className="p-4 bg-white/3 rounded-xl font-mono text-xs border border-white/5 text-white/95">
            Soup = Title + Cleaned_Genres + Tag_Keywords
            <br />
            Example: "Inception Action Science Fiction dream subconscious heist heist-thriller"
          </div>
          <p>
            It converts these soups into numeric vectors using **TF-IDF (Term Frequency-Inverse Document Frequency)** 
            which measures the relative uniqueness of each term. Similarity between two movies \(A\) and \(B\) is then calculated 
            using the **Cosine Similarity** of their TF-IDF vectors:
          </p>
          <div className="p-4 bg-white/3 rounded-xl font-mono text-xs border border-white/5 text-center text-white/95">
            Cosine Similarity(A, B) = (A · B) / (||A|| ||B||)
          </div>
        </div>
      </section>

      {/* Collaborative section */}
      <section className="p-6 rounded-2xl glass-card border border-white/5 space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 p-3 rounded-xl text-cyan-400 border border-cyan-500/20">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">2. Collaborative Filtering (Matrix Factorization SVD)</h2>
            <p className="text-xs text-cinema-gray mt-0.5">Focuses on user interaction histories and ratings matrices</p>
          </div>
        </div>

        <div className="text-sm text-cinema-gray space-y-4 leading-relaxed">
          <p>
            Unlike content filtering, Collaborative Filtering learns patterns directly from user ratings. It makes predictions 
            about movies you haven't seen by comparing your ratings history with other users.
          </p>
          <p>
            We implement **SVD (Singular Value Decomposition)**. SVD projects users and movies into a shared low-dimensional 
            latent factor space. The rating \(\hat{r}_{ui}\) that user \(u\) would give to movie \(i\) is predicted by:
          </p>
          <div className="p-4 bg-white/3 rounded-xl font-mono text-xs border border-white/5 text-center text-white/95 leading-normal">
            \(\hat{r}_{ui} = \mu + b_u + b_i + P_u \cdot Q_i\)
            <br />
            <span className="text-[10px] text-cinema-gray">
              Where \(\mu\) is global mean rating, \(b_u\) is user bias, \(b_i\) is movie bias, \(P_u\) is user factor vector, and \(Q_i\) is movie factor vector.
            </span>
          </div>
          <p>
            These vectors are trained on 100,000 ratings using **Stochastic Gradient Descent (SGD)**. Minimizing prediction error:
          </p>
          <div className="p-4 bg-white/3 rounded-xl font-mono text-xs border border-white/5 text-center text-white/95">
            Error(u, i) = r_ui - \hat{r}_{ui}
          </div>
        </div>
      </section>

      {/* Hybrid Section */}
      <section className="p-6 rounded-2xl glass-card border border-white/5 space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-purple-500/10 p-3 rounded-xl text-purple-400 border border-purple-500/20">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">3. Hybrid Recommendations Aggregation</h2>
            <p className="text-xs text-cinema-gray mt-0.5">Blending models to solve the Cold-Start challenge</p>
          </div>
        </div>

        <div className="text-sm text-cinema-gray space-y-4 leading-relaxed">
          <p>
            Recommender systems suffer from the **Cold-Start problem**: new users without ratings or new movies without 
            reviews have no matrix values. To overcome this, CineMatch AI blends both filters:
          </p>
          <ul className="list-disc list-inside space-y-2 text-xs border-l border-white/10 pl-4 py-2">
            <li>
              <strong>Cold-Start (New User):</strong> The engine recommends trending hits, or filters catalog items 
              matching selected favorite genres in the profile.
            </li>
            <li>
              <strong>Active User Profile:</strong> The system takes highly-rated movies and bookmarks as "seeds" to discover candidate 
              recommendations using content similarity. It then ranks these candidates by blending Content Similarity scores 
              and Collaborative rating predictions.
            </li>
          </ul>
          <div className="p-4 bg-white/3 rounded-xl font-mono text-xs border border-white/5 text-center text-white/95">
            Hybrid Score = 0.5 * Normalized_Content_Sim + 0.5 * Normalized_Collab_Prediction
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
