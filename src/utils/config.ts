import { auth } from '../firebase/firebase';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function getAuthHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
  const uid = auth.currentUser?.uid || 'default_user';
  return {
    'Content-Type': 'application/json',
    'X-User-ID': uid,
    ...customHeaders,
  };
}
