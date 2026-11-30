import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from './firebaseAuth';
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

async function signIn(email, password) {
  const normalizedEmail = validateCredentials(email, password, false);
  return signInWithEmailAndPassword(auth, normalizedEmail, password);
}

async function createAccount(email, password) {
  const normalizedEmail = validateCredentials(email, password, true);
  return createUserWithEmailAndPassword(auth, normalizedEmail, password);
}

export { createAccount, signIn };
