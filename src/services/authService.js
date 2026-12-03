import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { auth } from './firebaseAuth';
import { db } from './firebaseData';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
} from '../utils/validators';

function validationError(message) {
  const error = new Error(message);
  error.name = 'M7UserError';
  return error;
}

function validateCredentials(email, password, creatingAccount) {
  const normalizedEmail = normalizeEmail(email);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password, { requireStrength: creatingAccount });
  if (emailError || passwordError) {
    throw validationError(emailError || passwordError);
  }
  if (!auth) {
    throw validationError('Autenticação indisponível. Verifique a configuração do app e tente novamente.');
  }
  return normalizedEmail;
}

async function ensureProfile(user) {
  if (!db) {
    throw validationError('O perfil não pôde ser criado. Verifique a configuração do app e tente novamente.');
  }
  const profileRef = doc(db, 'profiles', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'M7 OPERATIVE')
    .trim()
    .slice(0, 80);

  await runTransaction(db, async transaction => {
    const profileSnapshot = await transaction.get(profileRef);
    if (!profileSnapshot.exists()) {
      transaction.set(profileRef, {
        displayName,
        createdAt: serverTimestamp(),
        followerCount: 0,
        engagementCount: 0,
        badges: [],
      });
    }
  });
}

async function signIn(email, password) {
  const normalizedEmail = validateCredentials(email, password, false);
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  await ensureProfile(credential.user);
  return credential;
}

async function createAccount(email, password) {
  const normalizedEmail = validateCredentials(email, password, true);
  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  await ensureProfile(credential.user);
  return credential;
}

export { createAccount, signIn };
