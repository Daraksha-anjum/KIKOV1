import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/firebase';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: string;
  lastSeen: string;
}

const PROFILE_STORAGE_KEY_PREFIX = 'kiko_user_profile_';

export const authService = {
  /**
   * Creates/updates a user profile record for persistent user metadata.
   */
  saveOrUpdateUserProfile(user: User, extraFields: Partial<UserProfile> = {}): UserProfile {
    const key = `${PROFILE_STORAGE_KEY_PREFIX}${user.uid}`;
    const existingRaw = localStorage.getItem(key);
    const now = new Date().toISOString();

    let existingProfile: Partial<UserProfile> = {};
    if (existingRaw) {
      try {
        existingProfile = JSON.parse(existingRaw);
      } catch (e) {
        console.warn('[authService] Failed to parse stored profile:', e);
      }
    }

    const profile: UserProfile = {
      uid: user.uid,
      displayName: extraFields.displayName ?? user.displayName ?? existingProfile.displayName ?? null,
      email: user.email ?? existingProfile.email ?? null,
      photoURL: user.photoURL ?? existingProfile.photoURL ?? null,
      createdAt: existingProfile.createdAt || now,
      lastSeen: now,
    };

    localStorage.setItem(key, JSON.stringify(profile));
    return profile;
  },

  /**
   * Retrieves the stored user profile record by UID.
   */
  getUserProfile(uid: string): UserProfile | null {
    const key = `${PROFILE_STORAGE_KEY_PREFIX}${uid}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  },

  /**
   * Sign Up with Email and Password.
   */
  async signUpWithEmail(email: string, password: string, displayName: string): Promise<{ user: User; profile: UserProfile }> {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const user = credential.user;

    if (displayName) {
      await updateProfile(user, { displayName });
    }

    const profile = this.saveOrUpdateUserProfile(user, { displayName });
    return { user, profile };
  },

  /**
   * Log In with Email and Password.
   */
  async loginWithEmail(email: string, password: string): Promise<{ user: User; profile: UserProfile }> {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const user = credential.user;
    const profile = this.saveOrUpdateUserProfile(user);
    return { user, profile };
  },

  /**
   * Log In / Sign Up with Google OAuth.
   */
  async loginWithGoogle(): Promise<{ user: User; profile: UserProfile }> {
    const credential = await signInWithPopup(auth, googleProvider);
    const user = credential.user;
    const profile = this.saveOrUpdateUserProfile(user);
    return { user, profile };
  },

  /**
   * Send Password Reset Email.
   */
  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email);
  },

  /**
   * Log Out User.
   */
  async logoutUser(): Promise<void> {
    await signOut(auth);
  },

  /**
   * Subscribe to Firebase Auth State Changes.
   */
  onAuthChange(callback: (user: User | null, profile: UserProfile | null) => void) {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        const profile = this.saveOrUpdateUserProfile(user);
        callback(user, profile);
      } else {
        callback(null, null);
      }
    });
  },
};
