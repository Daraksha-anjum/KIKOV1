import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import type { Messaging } from 'firebase/messaging';
import { app } from './firebase';
import { API_BASE_URL } from '../utils/config';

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
    console.log('[FCM Bootstrap] Service Worker registered successfully with scope:', registration.scope);
    return registration;
  } catch (error) {
    console.error('[FCM Bootstrap Error] Service Worker registration failed:', error);
    return null;
  }
};

export const registerDeviceTokenWithBackend = async (token: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/device/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_token: token,
        platform: 'web',
        app_version: '1.0.0',
      }),
    });
    if (response.ok) {
      console.log('[FCM Backend Registration SUCCESS] Real token registered with backend.');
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
    alert('Notifications are not supported in this browser window.');
    return state;
  }

  // Always attempt to request permission on explicit tap
  try {
    const permission = await Notification.requestPermission();
    state.permissionStatus = permission;
  } catch (err: any) {
    console.warn('[Notification Permission Request Warning]:', err);
    state.permissionStatus = Notification.permission;
    state.error = err.message || 'Permission request failed.';
  }

  if (state.permissionStatus !== 'granted') {
    if (state.permissionStatus === 'denied') {
      alert(
        "Notifications are currently blocked by your browser settings.\n\n" +
        "To enable notifications on Chrome:\n" +
        "1. Tap the Tune / Lock icon (🔒 or ⚙️) next to the URL in the address bar.\n" +
        "2. Tap 'Permissions' or 'Site Settings'.\n" +
        "3. Change Notifications to 'Allow'."
      );
    }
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

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      state.error = 'VITE_FIREBASE_VAPID_KEY is missing in .env';
      return state;
    }

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg || undefined,
    });

    if (token) {
      state.fcmToken = token;
      console.log(`[FCM Bootstrap SUCCESS] Token: ${token.substring(0, 15)}... | Length: ${token.length}`);
      localStorage.setItem('kiko_fcm_token', token);

      // Immediately register real FCM token with backend
      await registerDeviceTokenWithBackend(token);

      onMessage(messaging, (payload) => {
        console.log('[FCM Foreground Message Received]:', payload);
      });
    } else {
      state.error = 'No registration token available.';
    }
  } catch (err: any) {
    console.error('[FCM Token Exception]:', err);
    state.error = err.message || 'Error fetching FCM token.';
    alert(`FCM Token Error: ${err.message || 'Could not fetch notification token.'}`);
  }

  return state;
};

export const bootstrapNotifications = async () => {
  console.log('[FCM Bootstrap] Starting automatic notification bootstrap pipeline on app launch...');
  return await requestNotificationPermissionAndToken();
};
