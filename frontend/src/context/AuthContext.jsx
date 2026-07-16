import React, { createContext, useContext, useState, useEffect } from 'react';
import { ClerkProvider, useUser, useAuth } from '@clerk/clerk-react';
import { setAuthTokenGetter, userService } from '../services/api';

const AuthContext = createContext({
  user: null,
  isSignedIn: false,
  isLoaded: false,
  signIn: () => {},
  signOut: () => {},
  getToken: async () => null,
  isMock: false
});

// A dummy JWT payload that decodes to:
// { "sub": "demo_user", "email": "demo@cinematch.ai", "first_name": "Demo", "last_name": "Explorer" }
const DUMMY_TOKEN = 'header.eyJzdWIiOiJkZW1vX3VzZXIiLCJlbWFpbCI6ImRlbW9AY2luZW1hdGNoLmFpIiwiZmlyc3RfbmFtZSI6IkRlbW8iLCJsYXN0X25hbWUiOiJFeHBsb3JlciJ9.signature';

// Internal Mock Authentication Provider
const MockAuthProvider = ({ children }) => {
  const [isSignedIn, setIsSignedIn] = useState(true);
  const [user, setUser] = useState({
    id: 'demo_user',
    primaryEmailAddress: { emailAddress: 'demo@cinematch.ai' },
    fullName: 'Demo CineMatch Explorer',
    firstName: 'Demo',
    lastName: 'Explorer',
  });

  useEffect(() => {
    // Inject the dummy token getter for Axios
    setAuthTokenGetter(async () => {
      return isSignedIn ? DUMMY_TOKEN : null;
    });
    
    // Auto-sync mock user with backend on launch
    if (isSignedIn) {
      userService.syncUser({
        id: 'demo_user',
        email: 'demo@cinematch.ai',
        name: 'Demo CineMatch Explorer'
      }).catch(err => console.error('Failed to sync mock user:', err));
    }
  }, [isSignedIn]);

  const signIn = () => {
    setIsSignedIn(true);
    setUser({
      id: 'demo_user',
      primaryEmailAddress: { emailAddress: 'demo@cinematch.ai' },
      fullName: 'Demo CineMatch Explorer',
      firstName: 'Demo',
      lastName: 'Explorer',
    });
  };

  const signOut = () => {
    setIsSignedIn(false);
    setUser(null);
  };

  const getToken = async () => {
    return isSignedIn ? DUMMY_TOKEN : null;
  };

  return (
    <AuthContext.Provider value={{
      user,
      isSignedIn,
      isLoaded: true,
      signIn,
      signOut,
      getToken,
      isMock: true
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Clerk Integration Helper Component
const ClerkContextConnector = ({ children }) => {
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut, getToken } = useAuth();

  useEffect(() => {
    if (isLoaded) {
      // Connect Clerk's token generator to Axios
      setAuthTokenGetter(async () => {
        if (!isSignedIn) return null;
        try {
          return await getToken();
        } catch (e) {
          return null;
        }
      });

      // Sync authenticated Clerk user with SQLite backend
      if (isSignedIn && user) {
        userService.syncUser({
          id: user.id,
          email: user.primaryEmailAddress?.emailAddress || '',
          name: user.fullName || ''
        }).catch(err => console.error('Error syncing Clerk user:', err));
      }
    }
  }, [isLoaded, isSignedIn, user, getToken]);

  const customSignIn = () => {
    // Clerk has redirect flow, but we export a placeholder or open modal
    window.location.href = '#/sign-in';
  };

  const mappedUser = user ? {
    id: user.id,
    primaryEmailAddress: { emailAddress: user.primaryEmailAddress?.emailAddress || '' },
    fullName: user.fullName || '',
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    imageUrl: user.imageUrl
  } : null;

  return (
    <AuthContext.Provider value={{
      user: mappedUser,
      isSignedIn: !!isSignedIn,
      isLoaded,
      signIn: customSignIn,
      signOut,
      getToken,
      isMock: false
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Master Auth Provider
export const AuthProvider = ({ children }) => {
  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';

  if (!publishableKey) {
    console.warn("VITE_CLERK_PUBLISHABLE_KEY is not defined in environment variables. Starting in CineMatch Mock Auth Mode.");
    return <MockAuthProvider>{children}</MockAuthProvider>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkContextConnector>
        {children}
      </ClerkContextConnector>
    </ClerkProvider>
  );
};

// Custom hook to access Auth Context
export const useCineMatchAuth = () => useContext(AuthContext);
export default AuthContext;
