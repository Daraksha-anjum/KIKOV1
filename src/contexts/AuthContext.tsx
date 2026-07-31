import React, { createContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { authService } from '../services/authService';
import type { UserProfile } from '../services/authService';
import { registerDeviceTokenWithBackend, requestNotificationPermissionAndToken } from '../firebase/messaging';

export interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, displayName: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function formatAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    default:
      return err?.message || 'An unexpected authentication error occurred.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = authService.onAuthChange((currentUser, profile) => {
      setUser(currentUser);
      setUserProfile(profile);
      setLoading(false);

      // Trigger device token registration with authenticated Firebase UID upon login / session restore
      if (currentUser) {
        const storedFcmToken = localStorage.getItem('kiko_fcm_token');
        if (storedFcmToken) {
          registerDeviceTokenWithBackend(storedFcmToken, currentUser.uid).catch((err) => {
            console.warn('[AuthContext] Device token re-bind error:', err);
          });
        } else if ('Notification' in window && Notification.permission === 'granted') {
          requestNotificationPermissionAndToken().then((res) => {
            if (res.fcmToken) {
              registerDeviceTokenWithBackend(res.fcmToken, currentUser.uid);
            }
          }).catch((err) => {
            console.warn('[AuthContext] Automatic FCM token fetch warning:', err);
          });
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const clearError = () => setError(null);

  const login = async (email: string, password: string) => {
    setError(null);
    try {
      const { user: loggedUser, profile } = await authService.loginWithEmail(email, password);
      setUser(loggedUser);
      setUserProfile(profile);
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  const signup = async (email: string, password: string, displayName: string) => {
    setError(null);
    try {
      const { user: signedUser, profile } = await authService.signUpWithEmail(email, password, displayName);
      setUser(signedUser);
      setUserProfile(profile);
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  const loginWithGoogle = async () => {
    setError(null);
    try {
      const { user: googleUser, profile } = await authService.loginWithGoogle();
      setUser(googleUser);
      setUserProfile(profile);
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  const resetPassword = async (email: string) => {
    setError(null);
    try {
      await authService.sendPasswordReset(email);
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  const logout = async () => {
    setError(null);
    try {
      await authService.logoutUser();
      setUser(null);
      setUserProfile(null);
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        error,
        login,
        signup,
        loginWithGoogle,
        resetPassword,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
