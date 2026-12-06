import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { doc, setDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from './firebase-config.jsx';
let listenersRegistered = false;
let registrationPromise = null;

export async function saveFCMToken(token) {
  const user = auth.currentUser;

  if (!user || !token) {
    console.error('User not logged in or FCM token missing');
    return;
  }

  await setDoc(
    doc(firestore, 'users', user.uid),
    {
      fcmTokens: arrayUnion(token),
      fcmTokenUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  console.log('FCM token saved to Firestore');
}

// Request notification permission on the current platform.
export async function requestNotificationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      let permission = await PushNotifications.checkPermissions();

      if (permission.receive !== 'granted') {
        permission = await PushNotifications.requestPermissions();
      }

      if (permission.receive !== 'granted') {
        console.warn('Android notification permission was not granted.');
        return false;
      }

      return true;
    }

    if (!('Notification' in window)) {
      console.log('This browser does not support notifications.');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    return (await Notification.requestPermission()) === 'granted';
  } catch (error) {
    console.error('Notification permission error:', error);
    return false;
  }
}

// Display a notification while the app is open.
export async function showNotification(title, body, icon = '') {
  try {
    if (Capacitor.isNativePlatform()) {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647),
            title,
            body,
            schedule: { at: new Date(Date.now() + 1000) },
            extra: { icon },
          },
        ],
      });

      return;
    }

    if (
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(title, {
        body,
        icon,
        tag: `superchat-${Date.now()}`,
      });
    }
  } catch (error) {
    console.error('Unable to display notification:', error);
  }
}

// Register Android with FCM and receive its device token.
export async function registerAndroidPushNotifications(onToken) {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  if (registrationPromise) {
    return registrationPromise;
  }

  registrationPromise = (async () => {
    const permitted = await requestNotificationPermission();

    if (!permitted) {
      return null;
    }

    // Register listeners before requesting an FCM token.
    if (!listenersRegistered) {
      await PushNotifications.addListener(
        'registration',
        (token) => {
          console.log('Android FCM token received.');

          if (onToken) {
            onToken(token.value);
          }
        }
      );

      await PushNotifications.addListener(
        'registrationError',
        (error) => {
          console.error('FCM registration failed:', error);
        }
      );

      await PushNotifications.addListener(
        'pushNotificationReceived',
        async (notification) => {
          console.log('Push received:', notification.title);

          // Display a local notification while the app is open.
          await showNotification(
            notification.title || 'Superchat',
            notification.body || 'You have a new message.'
          );
        }
      );

      await PushNotifications.addListener(
        'pushNotificationActionPerformed',
        (action) => {
          console.log('Notification tapped:', action.notification);
        }
      );

      listenersRegistered = true;
    }

    await PushNotifications.register();

    return true;
  })().catch((error) => {
    registrationPromise = null;
    console.error('Unable to register Android notifications:', error);
    return null;
  });

  return registrationPromise;
}