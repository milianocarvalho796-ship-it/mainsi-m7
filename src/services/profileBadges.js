import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth } from './firebaseAuth';
import { app } from './firebase';
import { db } from './firebaseData';

function requireFirestoreAuth() {
  if (!auth?.currentUser || !db) {
    throw new Error('Os serviços de verificação estão indisponíveis. Entre novamente e tente mais tarde.');
  }
}

function getPostCounter(postData, field) {
  const count = postData[field] ?? 0;
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error('O contador da publicação está inválido.');
  }
  return count;
}

function requireFunctions() {
  requireFirestoreAuth();
  if (!app) {
    throw new Error('Os serviços de verificação estão indisponíveis. Entre novamente e tente mais tarde.');
  }
  return getFunctions(app, 'us-central1');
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
    snapshot => {
      if (snapshot.metadata.fromCache && snapshot.empty) return;
      onValue(snapshot.docs.map(post => ({ id: post.id, ...post.data() })));
    },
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
  requireFirestoreAuth();
  const normalizedText = typeof text === 'string' ? text.trim() : '';
  if (!normalizedText || normalizedText.length > 2000) {
    throw new Error('A publicação deve ter entre 1 e 2.000 caracteres.');
  }
  return addDoc(collection(db, 'posts'), {
    ownerUid: auth.currentUser.uid,
    authorName: auth.currentUser.displayName || 'Pessoa Mence',
    text: normalizedText,
    createdAt: serverTimestamp(),
  });
}

async function setProfileFollow(targetUid, following) {
  const functions = requireFunctions();
  const call = httpsCallable(functions, 'setProfileFollow');
  const result = await call({ targetUid, following });
  return result.data;
}

async function setPostInteraction(postId, type, active, text) {
  const functions = requireFunctions();
  const call = httpsCallable(functions, 'setPostInteraction');
  const result = await call({ postId, type, active, text });
  return result.data;
}

async function setPostLike(postId, liked) {
  requireFirestoreAuth();
  const uid = auth.currentUser.uid;
  const postRef = doc(db, 'posts', postId);
  const likeRef = doc(db, 'posts', postId, 'likes', uid);

  return runTransaction(db, async transaction => {
    const [postSnapshot, likeSnapshot] = await Promise.all([
      transaction.get(postRef),
      transaction.get(likeRef),
    ]);
    if (!postSnapshot.exists()) {
      throw new Error('A publicação não existe mais.');
    }

    const postData = postSnapshot.data();
    if (postData.ownerUid === uid) {
      throw new Error('Não é possível curtir a própria publicação.');
    }
    if (likeSnapshot.exists() === liked) {
      return;
    }

    const likeCount = getPostCounter(postData, 'likeCount');
    if (!liked && likeCount === 0) {
      throw new Error('O contador de curtidas da publicação está inconsistente.');
    }

    if (liked) {
      transaction.set(likeRef, { uid });
      transaction.update(postRef, { likeCount: likeCount + 1 });
    } else {
      transaction.delete(likeRef);
      transaction.update(postRef, { likeCount: likeCount - 1 });
    }
  });
}

async function createPostComment(postId, text) {
  requireFirestoreAuth();
  const normalizedText = typeof text === 'string' ? text.trim() : '';
  if (!normalizedText || normalizedText.length > 1000) {
    throw new Error('O comentário deve ter entre 1 e 1.000 caracteres.');
  }

  const user = auth.currentUser;
  const authorName = typeof user.displayName === 'string' && user.displayName.trim()
    ? user.displayName.trim().slice(0, 80)
    : 'Pessoa Mence';
  const postRef = doc(db, 'posts', postId);
  const commentRef = doc(collection(db, 'posts', postId, 'comments'));

  return runTransaction(db, async transaction => {
    const postSnapshot = await transaction.get(postRef);
    if (!postSnapshot.exists()) {
      throw new Error('A publicação não existe mais.');
    }

    const commentCount = getPostCounter(postSnapshot.data(), 'commentCount');
    transaction.set(commentRef, {
      authorUid: user.uid,
      authorName,
      text: normalizedText,
      createdAt: serverTimestamp(),
    });
    transaction.update(postRef, { commentCount: commentCount + 1 });
  });
}

async function deletePostComment(postId, commentId) {
  requireFirestoreAuth();
  const uid = auth.currentUser.uid;
  const postRef = doc(db, 'posts', postId);
  const commentRef = doc(db, 'posts', postId, 'comments', commentId);

  return runTransaction(db, async transaction => {
    const [postSnapshot, commentSnapshot] = await Promise.all([
      transaction.get(postRef),
      transaction.get(commentRef),
    ]);
    if (!postSnapshot.exists() || !commentSnapshot.exists()) {
      return;
    }
    if (commentSnapshot.data().authorUid !== uid) {
      throw new Error('Só é possível apagar o próprio comentário.');
    }

    const commentCount = getPostCounter(postSnapshot.data(), 'commentCount');
    if (commentCount === 0) {
      throw new Error('O contador de comentários da publicação está inconsistente.');
    }
    transaction.delete(commentRef);
    transaction.update(postRef, { commentCount: commentCount - 1 });
  });
}

export {
  createPostComment,
  deletePostComment,
  publishTextPost,
  setPostLike,
  setPostInteraction,
  setProfileFollow,
  subscribeToFollow,
  subscribeToPostInteraction,
  subscribeToPosts,
  subscribeToProfile,
};
