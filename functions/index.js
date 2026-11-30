const admin = require('firebase-admin');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const { onUserCreated } = require('firebase-functions/v2/identity');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { updateProfileMetrics } = require('./profileMetrics');

admin.initializeApp();
setGlobalOptions({ region: 'us-central1', maxInstances: 20 });

const db = getFirestore();
const FOUNDER_LIMIT = 7;
const INTERACTION_TYPES = new Set(['likes', 'comments', 'shares']);

function requireUid(request) {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Entre na sua conta para continuar.');
  }
  return uid;
}

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

exports.initializeProfileOnUserCreated = onUserCreated(async event => {
  const user = event.data;
  if (!user?.uid) return;

  const profileRef = db.collection('profiles').doc(user.uid);
  const founderStateRef = db.collection('badgeSystem').doc('founders');
  const createdAt = user.metadata?.creationTime
    ? Timestamp.fromDate(new Date(user.metadata.creationTime))
    : FieldValue.serverTimestamp();

  await db.runTransaction(async transaction => {
    const [profileSnapshot, founderStateSnapshot] = await transaction.getAll(profileRef, founderStateRef);
    const profile = profileSnapshot.data() || {};
    const founderState = founderStateSnapshot.data() || {};
    const founderUids = Array.isArray(founderState.founderUids)
      ? [...founderState.founderUids]
      : [];
    let founderBadge = profile.badges?.ancestralFounder;

    if (
      founderState.initialized === true &&
      !founderBadge &&
      founderUids.length < FOUNDER_LIMIT
    ) {
      founderUids.push(user.uid);
      founderBadge = {
        name: 'Escarlate Ancestral',
        awardedAt: createdAt,
        permanent: true,
      };
    }

    const badges = { ...(profile.badges || {}) };
    if (founderBadge) badges.ancestralFounder = founderBadge;
    transaction.set(profileRef, {
      uid: user.uid,
      displayName: user.displayName || profile.displayName || '',
      createdAt: profile.createdAt || createdAt,
      followerCount: safeCount(profile.followerCount),
      engagementCount: safeCount(profile.engagementCount),
      badges,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    if (founderUids.length !== (founderState.founderUids || []).length) {
      transaction.set(founderStateRef, {
        initialized: true,
        founderUids,
        founderCount: founderUids.length,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
    }
  });
});

exports.setProfileFollow = onCall(async request => {
  const followerUid = requireUid(request);
  const targetUid = request.data?.targetUid;
  const following = request.data?.following;

  if (
    typeof targetUid !== 'string' ||
    targetUid.length < 1 ||
    targetUid.length > 128 ||
    targetUid.includes('/')
  ) {
    throw new HttpsError('invalid-argument', 'Perfil de destino inválido.');
  }
  if (targetUid === followerUid) {
    throw new HttpsError('failed-precondition', 'Não é possível seguir o próprio perfil.');
  }
  if (typeof following !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Informe o estado de seguimento.');
  }

  const targetRef = db.collection('profiles').doc(targetUid);
  const followerRef = targetRef.collection('followers').doc(followerUid);

  return db.runTransaction(async transaction => {
    const [targetSnapshot, followerSnapshot] = await transaction.getAll(targetRef, followerRef);
    if (!targetSnapshot.exists) {
      throw new HttpsError('not-found', 'Este perfil ainda não está disponível.');
    }

    const alreadyFollowing = followerSnapshot.exists;
    if (alreadyFollowing === following) {
      return { following, followerCount: safeCount(targetSnapshot.data().followerCount) };
    }

    const profile = targetSnapshot.data();
    const delta = following ? 1 : -1;
    const updates = updateProfileMetrics(profile, 'followerCount', delta, Timestamp.now());
    if (following) {
      transaction.create(followerRef, {
        followerUid,
        createdAt: FieldValue.serverTimestamp(),
      });
    } else {
      transaction.delete(followerRef);
    }
    transaction.set(targetRef, {
      ...updates,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return { following, followerCount: updates.followerCount };
  });
});

exports.setPostInteraction = onCall(async request => {
  const actorUid = requireUid(request);
  const postId = request.data?.postId;
  const type = request.data?.type;
  const active = request.data?.active;
  const text = request.data?.text;

  if (
    typeof postId !== 'string' ||
    postId.length < 1 ||
    postId.length > 150 ||
    postId.includes('/')
  ) {
    throw new HttpsError('invalid-argument', 'Publicação inválida.');
  }
  if (!INTERACTION_TYPES.has(type) || typeof active !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Interação inválida.');
  }
  if (type === 'comments' && active && (typeof text !== 'string' || !text.trim() || text.length > 1000)) {
    throw new HttpsError('invalid-argument', 'O comentário deve ter entre 1 e 1.000 caracteres.');
  }

  const postRef = db.collection('posts').doc(postId);
  const interactionRef = postRef.collection(type).doc(actorUid);

  return db.runTransaction(async transaction => {
    const interactionSnapshot = await transaction.get(interactionRef);
    const postSnapshot = await transaction.get(postRef);
    if (!postSnapshot.exists) {
      throw new HttpsError('not-found', 'Esta publicação não está disponível.');
    }

    const post = postSnapshot.data();
    if (post.ownerUid === actorUid) {
      throw new HttpsError('failed-precondition', 'Interações próprias não contam para a verificação.');
    }

    const isActive = interactionSnapshot.exists;
    if (isActive === active) {
      return { active, engagementCount: safeCount(post.engagementCount) };
    }

    const ownerRef = db.collection('profiles').doc(post.ownerUid);
    const ownerSnapshot = await transaction.get(ownerRef);
    if (!ownerSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'O perfil do autor não está inicializado.');
    }

    const delta = active ? 1 : -1;
    const profileUpdates = updateProfileMetrics(
      ownerSnapshot.data(),
      'engagementCount',
      delta,
      Timestamp.now(),
    );
    const typeField = type === 'likes' ? 'likeCount' : type === 'comments' ? 'commentCount' : 'shareCount';
    const interactionCount = safeCount(post[typeField]) + delta;

    if (active) {
      transaction.create(interactionRef, {
        actorUid,
        type,
        ...(type === 'comments' ? { text: text.trim() } : {}),
        createdAt: FieldValue.serverTimestamp(),
      });
    } else {
      transaction.delete(interactionRef);
    }

    transaction.update(postRef, {
      [typeField]: Math.max(0, interactionCount),
      engagementCount: Math.max(0, safeCount(post.engagementCount) + delta),
    });
    transaction.set(ownerRef, {
      ...profileUpdates,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return { active, engagementCount: profileUpdates.engagementCount };
  });
});
