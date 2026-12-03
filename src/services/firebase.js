import { getApp, getApps, initializeApp } from 'firebase/app';
import { Platform } from 'react-native';

let app = null;
let analytics = null;
let firebaseConfigError = '';

try {
  const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };
  const requiredConfigKeys = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ];
  const missingConfig = requiredConfigKeys.filter(key => {
    const value = firebaseConfig[key];
    return typeof value !== 'string' || value.trim().length === 0;
  });

  if (missingConfig.length > 0) {
    throw new Error(`Missing Firebase configuration: ${missingConfig.join(', ')}`);
  }

  const measurementId = process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID;
  if (typeof measurementId === 'string' && measurementId.trim().length > 0) {
    firebaseConfig.measurementId = measurementId;
  }

  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
} catch (error) {
  firebaseConfigError = 'A configuração Firebase está incompleta ou inválida. Configure as variáveis EXPO_PUBLIC_FIREBASE_* e reinicie o app.';
  console.error('Firebase initialization failed:', error);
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
