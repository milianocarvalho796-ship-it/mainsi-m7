import { getApp, getApps, initializeApp } from 'firebase/app';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => typeof value !== 'string' || value.length === 0)
  .map(([key]) => key);

let app = null;
let analytics = null;
let firebaseConfigError = '';

if (missingConfig.length > 0) {
  firebaseConfigError = 'A configuração Firebase está incompleta. Configure as variáveis EXPO_PUBLIC_FIREBASE_* e reinicie o app.';
} else {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  } catch (error) {
    firebaseConfigError = 'Não foi possível iniciar os serviços Firebase. Verifique a configuração do projeto.';
    console.error('Firebase initialization failed:', error);
  }
}

if (app && Platform.OS === 'web') {
  try {
    const { getAnalytics } = require('firebase/analytics');
    analytics = getAnalytics(app);
  } catch (error) {
    console.error('Firebase Analytics is unavailable:', error);
  }
}

export { app, analytics, firebaseConfigError };
