import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import Cookies from 'universal-cookie';

import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
} from 'firebase/auth';

import { auth, provider } from '../firebase-config.jsx';

const cookies = new Cookies();

// IMPORTANT: Replace this with your actual Web application Client ID.
const WEB_CLIENT_ID =
  '645193064024-m0n2gqn2bcd3ahrjdnj9ve0n9k6ihf8k.apps.googleusercontent.com';

let nativeGoogleInitialized = false;
let initializationPromise = null;

async function initializeNativeGoogleLogin() {
  if (!Capacitor.isNativePlatform() || nativeGoogleInitialized) {
    return;
  }

  if (!initializationPromise) {
    initializationPromise = SocialLogin.initialize({
      google: {
        webClientId: WEB_CLIENT_ID,
        mode: 'online',
      },
    })
      .then(() => {
        nativeGoogleInitialized = true;
      })
      .catch((error) => {
        initializationPromise = null;
        throw error;
      });
  }

  await initializationPromise;
}

export const Auth = ({ setIsAuth }) => {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    initializeNativeGoogleLogin().catch((error) => {
      console.error('Google initialization failed:', error);
    });
  }, []);

  const signInWithGoogle = async () => {
    if (loading) return;

    setLoading(true);
    setErrorMessage('');

    try {
      let userCredential;

      if (Capacitor.isNativePlatform()) {
        // Native Google sign-in for Android/iOS.
        if (
          !WEB_CLIENT_ID ||
          WEB_CLIENT_ID.startsWith('YOUR_WEB_CLIENT_ID')
        ) {
          throw new Error(
            'Configure WEB_CLIENT_ID in Auth.jsx before signing in.'
          );
        }

        await initializeNativeGoogleLogin();

        const loginResult = await SocialLogin.login({
  provider: 'google',
  options: {},
});

        const idToken = loginResult.result?.idToken;

        if (!idToken) {
          throw new Error(
            'Google sign-in did not return an ID token.'
          );
        }

        const credential = GoogleAuthProvider.credential(idToken);

        userCredential = await signInWithCredential(
          auth,
          credential
        );
      } else {
        // Regular browser sign-in for desktop/web.
        userCredential = await signInWithPopup(auth, provider);
      }

      const user = userCredential.user;

      // Retained for compatibility with your existing application.
      // Firebase auth state should still be tracked using onAuthStateChanged.
      cookies.set('auth-token', await user.getIdToken(), {
        path: '/',
        sameSite: 'lax',
        secure: window.location.protocol === 'https:',
      });

      setIsAuth(true);
    } catch (error) {
      console.error('Google sign-in failed:', error);

      if (
        error?.message?.toLowerCase().includes('cancel')
      ) {
        setErrorMessage('Google sign-in was cancelled.');
      } else {
        setErrorMessage(
          error?.message ||
            'Unable to sign in with Google. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="brand-icon">S</div>

        <h1>Superchat</h1>

        <p className="auth-description">
          Your conversations, connected in real time.
        </p>

        <button
          className="google-button"
          onClick={signInWithGoogle}
          disabled={loading}
        >
          <span className="google-letter">G</span>
          {loading ? 'Signing in...' : 'Continue with Google'}
        </button>

        {errorMessage && (
          <p
            className="error-message"
            role="alert"
          >
            {errorMessage}
          </p>
        )}

        <p className="auth-footer">
          Sign in to start chatting with your friends.
        </p>
      </div>
    </main>
  );
};
