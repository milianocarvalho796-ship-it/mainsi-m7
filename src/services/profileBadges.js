import {
  addDoc,
  collection,
  collectionGroup,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { auth } from './firebaseAuth';
import { db } from './firebaseData';
import { getProfileLevel, getProfileProgression } from './profileProgression';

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

async function getProfileEngagementCount(uid) {
  const interactionTypes = ['likes', 'comments', 'shares', 'reposts'];
  const counts = await Promise.all(interactionTypes.map(type => getCountFromServer(
    query(
      collectionGroup(db, type),
      where('ownerUid', '==', uid),
    ),
  )));
  return counts.reduce((total, snapshot) => total + snapshot.data().count, 0);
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

  const uid = auth?.currentUser?.uid;
  const publicPostsQuery = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(30),
  );
  let publicPosts = [];
  let followedPosts = [];
  let unsubscribeFollowedPosts = () => {};

  function emitPosts() {
    const posts = new Map(
      [...publicPosts, ...followedPosts].map(post => [post.id, post]),
    );
    onValue([...posts.values()].sort((first, second) => {
      const firstDate = first.createdAt?.toMillis?.() ?? 0;
      const secondDate = second.createdAt?.toMillis?.() ?? 0;
      return secondDate - firstDate;
    }).slice(0, 30));
  }

  const unsubscribePublicPosts = onSnapshot(
    publicPostsQuery,
    snapshot => {
      if (snapshot.metadata.fromCache && snapshot.empty) return;
      publicPosts = snapshot.docs.map(post => ({ id: post.id, ...post.data() }));
      emitPosts();
    },
    onError,
  );

  if (!uid) {
    return unsubscribePublicPosts;
  }

  const followedProfilesQuery = query(
    collectionGroup(db, 'followers'),
    where('followerUid', '==', uid),
    limit(29),
  );
  const unsubscribeFollowedProfiles = onSnapshot(
    followedProfilesQuery,
    snapshot => {
      const followedUids = [...new Set([
        uid,
        ...snapshot.docs
          .map(follow => follow.ref.parent.parent?.id)
          .filter(Boolean),
      ])].slice(0, 30);

      unsubscribeFollowedPosts();
      followedPosts = [];
      if (followedUids.length === 0) {
        emitPosts();
        return;
      }

      const followedPostsQuery = query(
        collection(db, 'posts'),
        where('ownerUid', 'in', followedUids),
        where('visibility', '==', 'followers'),
        orderBy('createdAt', 'desc'),
        limit(30),
      );
      unsubscribeFollowedPosts = onSnapshot(
        followedPostsQuery,
        snapshot => {
          followedPosts = snapshot.docs.map(post => ({ id: post.id, ...post.data() }));
          emitPosts();
        },
        onError,
      );
    },
    onError,
  );

  return () => {
    unsubscribePublicPosts();
    unsubscribeFollowedProfiles();
    unsubscribeFollowedPosts();
  };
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

function subscribeToFollowRequest(targetUid, requesterUid, onValue, onError) {
  if (!db || !targetUid || !requesterUid) {
    onValue(false);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'profiles', targetUid, 'followRequests', requesterUid),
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
  const user = auth.currentUser;
  const profileSnapshot = await getDoc(doc(db, 'profiles', user.uid));
  if (!profileSnapshot.exists()) {
    throw new Error('O perfil ainda não está pronto para publicar.');
  }
  const profile = profileSnapshot.data();
  const authorName = profile.displayName;
  const [userPostCount, engagementCount] = await Promise.all([
    getCountFromServer(query(
      collection(db, 'posts'),
      where('ownerUid', '==', user.uid),
    )),
    getProfileEngagementCount(user.uid),
  ]);
  const currentLevel = getProfileLevel({
    postCount: userPostCount.data().count + 1,
    engagementCount,
  });
  const border = getProfileProgression(currentLevel).borders
    .filter(option => option.unlocked)
    .slice(-1)[0];
  const visibility = profile.privateAccount ? 'followers' : 'public';
  return addDoc(collection(db, 'posts'), {
    ownerUid: user.uid,
    authorName,
    text: normalizedText,
    visibility,
    authorBorderId: border.id,
    createdAt: serverTimestamp(),
  });
}

async function setProfileFollow(targetUid, following) {
  requireFirestoreAuth();
  const followerUid = auth.currentUser.uid;
  if (!targetUid || targetUid === followerUid) {
    throw new Error('Não é possível seguir este perfil.');
  }

  const targetRef = doc(db, 'profiles', targetUid);
  const followerRef = doc(targetRef, 'followers', followerUid);
  const requestRef = doc(targetRef, 'followRequests', followerUid);
  return runTransaction(db, async transaction => {
    const [targetSnapshot, followerSnapshot, requestSnapshot] = await Promise.all([
      transaction.get(targetRef),
      transaction.get(followerRef),
      transaction.get(requestRef),
    ]);
    if (!targetSnapshot.exists()) {
      throw new Error('Este perfil não está disponível.');
    }

    if (!following) {
      if (followerSnapshot.exists()) transaction.delete(followerRef);
      if (requestSnapshot.exists()) transaction.delete(requestRef);
      return { following: false, requested: false };
    }
    if (followerSnapshot.exists()) {
      return { following: true, requested: false };
    }

    if (targetSnapshot.data().privateAccount === true) {
      if (!requestSnapshot.exists()) {
        transaction.set(requestRef, {
          requesterUid: followerUid,
          requesterName: auth.currentUser.displayName || 'Pessoa Mence',
          createdAt: serverTimestamp(),
        });
      }
      return { following: false, requested: true };
    }

    transaction.set(followerRef, {
      followerUid,
      createdAt: serverTimestamp(),
    });
    return { following: true, requested: false };
  });
}

async function setPostInteraction(postId, type, active, text) {
  requireFirestoreAuth();
  if (!['shares', 'reposts'].includes(type)) {
    throw new Error('Este tipo de interação não é suportado.');
  }
  const user = auth.currentUser;
  const uid = user.uid;
  const postRef = doc(db, 'posts', postId);
  const interactionRef = doc(postRef, type, uid);
  const repostPostRef = type === 'reposts' ? doc(collection(db, 'posts')) : null;
  const countField = type === 'shares' ? 'shareCount' : 'repostCount';

  return runTransaction(db, async transaction => {
    const [postSnapshot, interactionSnapshot] = await Promise.all([
      transaction.get(postRef),
      transaction.get(interactionRef),
    ]);
    if (!postSnapshot.exists()) throw new Error('Esta publicação não está disponível.');
    if (interactionSnapshot.exists() === active) return { active };

    const postData = postSnapshot.data();
    if (type === 'shares' && active && postData.visibility === 'followers') {
      throw new Error('Publicações privadas não podem ser partilhadas fora do Mence.');
    }
    if (type === 'reposts' && active && postData.visibility === 'followers') {
      throw new Error('Publicações privadas não podem ser repostadas.');
    }
    let profileData = null;
    let existingRepostSnapshot = null;
    if (type === 'reposts' && active) {
      const profileSnapshot = await transaction.get(doc(db, 'profiles', uid));
      if (!profileSnapshot.exists()) throw new Error('O perfil não está disponível.');
      profileData = profileSnapshot.data();
    } else if (type === 'reposts' && interactionSnapshot.exists()) {
      const existingRepostId = interactionSnapshot.data().repostPostId;
      if (typeof existingRepostId !== 'string' || !existingRepostId) {
        throw new Error('O repost não está vinculado a uma publicação válida.');
      }
      existingRepostSnapshot = await transaction.get(doc(db, 'posts', existingRepostId));
    }

    const count = getPostCounter(postSnapshot.data(), countField);
    if (!active && count === 0) {
      throw new Error('O contador da publicação está inconsistente.');
    }
    if (active) {
      transaction.set(interactionRef, {
        uid,
        ownerUid: postData.ownerUid,
        ...(type === 'reposts' ? { repostPostId: repostPostRef.id } : {}),
        ...(text ? { text } : {}),
        createdAt: serverTimestamp(),
      });
      if (type === 'reposts') {
        transaction.set(repostPostRef, {
          ownerUid: uid,
          authorName: profileData.displayName,
          text: postData.text,
          visibility: profileData.privateAccount ? 'followers' : 'public',
          authorBorderId: 'core',
          type: 'repost',
          originalPostId: postId,
          originalOwnerUid: postData.ownerUid,
          originalAuthorName: postData.authorName || 'Pessoa Mence',
          createdAt: serverTimestamp(),
        });
      }
    } else {
      transaction.delete(interactionRef);
      if (type === 'reposts' && existingRepostSnapshot?.exists()) {
        transaction.delete(existingRepostSnapshot.ref);
      }
    }
    transaction.update(postRef, { [countField]: count + (active ? 1 : -1) });
    return { active };
  });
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
      transaction.set(likeRef, { uid, ownerUid: postData.ownerUid });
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
      ownerUid: postSnapshot.data().ownerUid,
      text: normalizedText,
      createdAt: serverTimestamp(),
    });
    transaction.update(postRef, {
      commentCount: commentCount + 1,
      lastCommentId: commentRef.id,
    });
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
    transaction.update(postRef, {
      commentCount: commentCount - 1,
      lastCommentId: commentId,
    });
  });
}

async function setProfilePrivacy(uid, isPrivate) {
  requireFirestoreAuth();
  if (uid !== auth.currentUser.uid || typeof isPrivate !== 'boolean') {
    throw new Error('Não foi possível atualizar a privacidade deste perfil.');
  }
  const profileRef = doc(db, 'profiles', uid);
  await runTransaction(db, async transaction => {
    const profileSnapshot = await transaction.get(profileRef);
    if (!profileSnapshot.exists()) throw new Error('O perfil não está disponível.');
    transaction.update(profileRef, { privateAccount: isPrivate });
  });
}

async function loadProfileSocialData(uid) {
  requireFirestoreAuth();
  if (uid !== auth.currentUser.uid) {
    throw new Error('Só é possível carregar os dados sociais da própria conta.');
  }

  const profileRef = doc(db, 'profiles', uid);
  const [followers, following, requestCount, posts, engagementCount, requests] = await Promise.all([
    getCountFromServer(collection(profileRef, 'followers')),
    getCountFromServer(query(
      collectionGroup(db, 'followers'),
      where('followerUid', '==', uid),
    )),
    getCountFromServer(collection(profileRef, 'followRequests')),
    getCountFromServer(query(
      collection(db, 'posts'),
      where('ownerUid', '==', uid),
    )),
    getProfileEngagementCount(uid),
    getDocs(query(
      collection(profileRef, 'followRequests'),
      orderBy('createdAt', 'desc'),
      limit(20),
    )),
  ]);
  return {
    followerCount: followers.data().count,
    followingCount: following.data().count,
    requestCount: requestCount.data().count,
    postCount: posts.data().count,
    engagementCount,
    requests: requests.docs.map(request => ({ id: request.id, ...request.data() })),
  };
}

async function respondToFollowRequest(requesterUid, accept) {
  requireFirestoreAuth();
  if (!requesterUid || requesterUid === auth.currentUser.uid || typeof accept !== 'boolean') {
    throw new Error('Este pedido de seguimento não é válido.');
  }

  const profileRef = doc(db, 'profiles', auth.currentUser.uid);
  const requesterRef = doc(db, 'profiles', requesterUid);
  const requestRef = doc(profileRef, 'followRequests', requesterUid);
  const followerRef = doc(profileRef, 'followers', requesterUid);
  await runTransaction(db, async transaction => {
    const [profileSnapshot, requesterSnapshot, requestSnapshot, followerSnapshot] = await Promise.all([
      transaction.get(profileRef),
      transaction.get(requesterRef),
      transaction.get(requestRef),
      transaction.get(followerRef),
    ]);
    if (!profileSnapshot.exists() || !requestSnapshot.exists()) {
      throw new Error('Este pedido já foi respondido ou não existe.');
    }
    if (accept && !followerSnapshot.exists()) {
      if (!requesterSnapshot.exists()) throw new Error('O perfil solicitante não está disponível.');
      transaction.set(followerRef, {
        followerUid: requesterUid,
        createdAt: serverTimestamp(),
      });
    }
    transaction.delete(requestRef);
  });
}

export {
  createPostComment,
  deletePostComment,
  loadProfileSocialData,
  publishTextPost,
  respondToFollowRequest,
  setPostLike,
  setPostInteraction,
  setProfileFollow,
  setProfilePrivacy,
  subscribeToFollow,
  subscribeToFollowRequest,
  subscribeToPostInteraction,
  subscribeToPosts,
  subscribeToProfile,
};
