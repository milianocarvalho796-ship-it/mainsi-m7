import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { app, firebaseConfigError } from './firebase';

let db = null;
let mediaStorage = null;
let firebaseDataError = firebaseConfigError;

if (app) {
  try {
    db = getFirestore(app);
  } catch (error) {
    firebaseDataError = 'Não foi possível iniciar a base de dados Firebase.';
    console.error('Firebase Firestore initialization failed:', error);
  }

  try {
    mediaStorage = getStorage(app);
  } catch (error) {
    firebaseDataError ||= 'Não foi possível iniciar o armazenamento Firebase.';
    console.error('Firebase Storage initialization failed:', error);
  }
}

export { db, firebaseDataError, mediaStorage };
