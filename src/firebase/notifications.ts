export interface CompanionNotificationOptions {
  title?: string;
  body: string;
  icon?: string;
  tag?: string;
  data?: Record<string, any>;
}

/**
 * Reusable helper to display browser notifications.
 * Can be reused by future CAL Companion Moments across web & mobile web.
 */
export const showCompanionNotification = async (options: CompanionNotificationOptions): Promise<boolean> => {
  if (!('Notification' in window)) {
    console.warn('[Notifications] Browser does not support notifications.');
    return false;
  }

  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('[Notifications] Permission not granted.');
      return false;
    }
  }

  const title = options.title || '💜 KIKO';
  const notificationOptions: NotificationOptions = {
    body: options.body,
    icon: options.icon || '/favicon.ico',
    tag: options.tag || 'kiko-moment',
    data: options.data,
  };

  try {
    // Try service worker notification first for better mobile PWA support
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, notificationOptions);
        return true;
      }
    }

    // Fallback to standard web Notification
    new Notification(title, notificationOptions);
    return true;
  } catch (error) {
    console.error('[Notifications] Failed to display notification:', error);
    return false;
  }
};

/**
 * Dedicated test helper for Sprint 4B verification.
 */
export const showTestNotification = async (): Promise<boolean> => {
  return showCompanionNotification({
    title: '💜 KIKO',
    body: "Hi Daraksha!\n\nI'm finally able to stay connected with you. 😊",
    tag: 'kiko-test-notification',
  });
};
