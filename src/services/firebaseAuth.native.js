import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { app, firebaseConfigError } from './firebase';

let auth = null;
let authInitializationError = firebaseConfigError;

if (app) {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
    authInitializationError = '';
  } catch (initializationError) {
    try {
      auth = getAuth(app);
      authInitializationError = '';
      console.warn('Firebase Auth persistence could not be initialized; using the default persistence.');
    } catch (authError) {
      authInitializationError = 'Não foi possível iniciar a autenticação Firebase.';
      console.error('Firebase Auth initialization failed:', initializationError, authError);
    }
  }
}

export { auth, authInitializationError };
