import { getAuth } from 'firebase/auth';
import { app, firebaseConfigError } from './firebase';

let auth = null;
let authInitializationError = firebaseConfigError;

if (app) {
  try {
    auth = getAuth(app);
    authInitializationError = '';
  } catch (error) {
    authInitializationError = 'Não foi possível iniciar a autenticação Firebase.';
    console.error('Firebase Auth initialization failed:', error);
  }
}

export { auth, authInitializationError };
