import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import type { Messaging } from 'firebase/messaging';
import { app } from './firebase';
import { API_BASE_URL, getAuthHeaders } from '../utils/config';

export interface NotificationDiagnosticsState {
  firebaseInitialized: boolean;
  permissionStatus: NotificationPermission | 'unsupported';
  swRegistered: boolean;
  fcmToken: string | null;
  error: string | null;
}

let messagingInstance: Messaging | null = null;

export const initMessaging = async (): Promise<Messaging | null> => {
  const supported = await isSupported();
  if (supported && !messagingInstance) {
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
};

export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!('serviceWorker' in navigator)) {
    console.warn('[FCM Bootstrap] Service Workers are not supported in this browser.');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
    });
    // Guarantee Service Worker is fully active and ready before fetching FCM token
    await navigator.serviceWorker.ready;
    console.log('[FCM Bootstrap] Service Worker registered & active with scope:', registration.scope);
    return registration;
  } catch (error) {
    console.error('[FCM Bootstrap Error] Service Worker registration failed:', error);
    return null;
  }
};

export const registerDeviceTokenWithBackend = async (token: string, userId?: string) => {
  try {
    const cleanToken = token.trim();
    const resolvedUserId = userId || (await import('./firebase')).auth.currentUser?.uid || 'default_user';
    console.log('[FCM Backend Registration] Sending token to backend for user:', resolvedUserId, cleanToken.substring(0, 20) + '...');
    const response = await fetch(`${API_BASE_URL}/device/register`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        device_token: cleanToken,
        platform: 'web',
        app_version: '1.0.0',
        user_id: resolvedUserId,
      }),
    });
    if (response.ok) {
      const data = await response.json();
      console.log(`[STARTUP VERIFICATION] Authenticated UID: ${resolvedUserId} -> FCM Token Acquired: ${cleanToken.substring(0, 20)}... -> Device Registered Successfully!`, data);
    } else {
      console.warn('[FCM Backend Registration Error] Server responded with status:', response.status);
    }
  } catch (err) {
    console.warn('[FCM Backend Registration Warning] Could not register token with backend:', err);
  }
};

export const requestNotificationPermissionAndToken = async (): Promise<NotificationDiagnosticsState> => {
  const state: NotificationDiagnosticsState = {
    firebaseInitialized: !!app,
    permissionStatus: 'default',
    swRegistered: false,
    fcmToken: null,
    error: null,
  };

  if (!('Notification' in window)) {
    state.permissionStatus = 'unsupported';
    state.error = 'Browser does not support notifications.';
    return state;
  }

  try {
    const permission = await Notification.requestPermission();
    state.permissionStatus = permission;
  } catch (err: any) {
    console.warn('[Notification Permission Request Warning]:', err);
    state.permissionStatus = Notification.permission;
    state.error = err.message || 'Permission request failed.';
  }

  if (state.permissionStatus !== 'granted') {
    console.warn('[FCM Bootstrap] Notification permission is not granted:', state.permissionStatus);
    return state;
  }

  const swReg = await registerServiceWorker();
  state.swRegistered = !!swReg;

  try {
    const messaging = await initMessaging();
    if (!messaging) {
      state.error = 'Messaging is unsupported in this environment.';
      return state;
    }

    const rawVapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';
    const vapidKey = rawVapidKey.trim();
    if (!vapidKey) {
      state.error = 'VITE_FIREBASE_VAPID_KEY is missing or empty';
      console.error('[FCM Token Error]', state.error);
      return state;
    }

    console.log('[FCM Bootstrap] Fetching FCM token from Google FCM servers with VAPID Key length:', vapidKey.length);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg || undefined,
    });

    if (token) {
      state.fcmToken = token;
      console.log(`[FCM Bootstrap SUCCESS] Token generated: ${token.substring(0, 20)}...`);
      localStorage.setItem('kiko_fcm_token', token);

      // Immediately register real FCM token with backend production database
      await registerDeviceTokenWithBackend(token);

      onMessage(messaging, (payload) => {
        console.log('[FCM Foreground Message Received]:', payload);
        const title = payload.notification?.title || '💜 KIKO Reminder';
        const body = payload.notification?.body || 'Your scheduled reminder is ready!';
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(title, {
              body,
              icon: '/icon-192.png',
              tag: payload.data?.moment_id || 'kiko-noti',
            });
          } catch (e) {
            console.warn('[FCM Foreground Notification Popup Warning]:', e);
          }
        }
      });
    } else {
      state.error = 'No registration token available.';
    }
  } catch (err: any) {
    console.error('[FCM Token Exception]:', err);
    state.error = err.message || 'Error fetching FCM token.';
  }

  return state;
};

export const bootstrapNotifications = async () => {
  console.log('[FCM Bootstrap] Starting automatic notification bootstrap pipeline on app launch...');
  return await requestNotificationPermissionAndToken();
};
