import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth } from './firebaseAuth';
import { app } from './firebase';
import { db } from './firebaseData';

let functions = null;
if (app) {
  try {
    functions = getFunctions(app, 'us-central1');
  } catch (error) {
    console.error('Firebase Functions initialization failed:', error);
  }
}

function requireServices() {
  if (!auth?.currentUser || !db || !functions) {
    throw new Error('Os serviços de verificação estão indisponíveis. Entre novamente e tente mais tarde.');
  }
}

function subscribeToProfile(uid, onValue, onError) {
  if (!db || !uid) {
    onValue(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'profiles', uid),
    snapshot => onValue(snapshot.exists() ? snapshot.data() : null),
    onError,
  );
}

function subscribeToPosts(onValue, onError) {
  if (!db) {
    onValue([]);
    return () => {};
  }
  const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    postsQuery,
    snapshot => onValue(snapshot.docs.map(post => ({ id: post.id, ...post.data() }))),
    onError,
  );
}

function subscribeToPostInteraction(postId, type, uid, onValue, onError) {
  if (!db || !postId || !type || !uid) {
    onValue(false);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'posts', postId, type, uid),
    snapshot => onValue(snapshot.exists()),
    onError,
  );
}

function subscribeToFollow(targetUid, followerUid, onValue, onError) {
  if (!db || !targetUid || !followerUid) {
    onValue(false);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'profiles', targetUid, 'followers', followerUid),
    snapshot => onValue(snapshot.exists()),
    onError,
  );
}

async function publishTextPost(text) {
  requireServices();
  const normalizedText = typeof text === 'string' ? text.trim() : '';
  if (!normalizedText || normalizedText.length > 2000) {
    throw new Error('A publicação deve ter entre 1 e 2.000 caracteres.');
  }
  return addDoc(collection(db, 'posts'), {
    ownerUid: auth.currentUser.uid,
    authorName: auth.currentUser.displayName || 'M7 OPERATIVE',
    text: normalizedText,
    createdAt: serverTimestamp(),
  });
}

async function setProfileFollow(targetUid, following) {
  requireServices();
  const call = httpsCallable(functions, 'setProfileFollow');
  const result = await call({ targetUid, following });
  return result.data;
}

async function setPostInteraction(postId, type, active, text) {
  requireServices();
  const call = httpsCallable(functions, 'setPostInteraction');
  const result = await call({ postId, type, active, text });
  return result.data;
}

export {
  publishTextPost,
  setPostInteraction,
  setProfileFollow,
  subscribeToFollow,
  subscribeToPostInteraction,
  subscribeToPosts,
  subscribeToProfile,
};
