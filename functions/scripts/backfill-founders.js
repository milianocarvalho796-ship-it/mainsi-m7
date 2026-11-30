const admin = require('firebase-admin');

const FOUNDER_LIMIT = 7;
const PAGE_SIZE = 1000;
const BATCH_SIZE = 400;

async function listAllUsers() {
  const users = [];
  let pageToken;
  do {
    const page = await admin.auth().listUsers(PAGE_SIZE, pageToken);
    users.push(...page.users);
    pageToken = page.pageToken;
  } while (pageToken);
  return users.sort((left, right) => (
    new Date(left.metadata.creationTime).getTime() - new Date(right.metadata.creationTime).getTime()
  ));
}

async function main() {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
  if (!projectId) {
    throw new Error('Defina GOOGLE_CLOUD_PROJECT para executar a migração.');
  }

  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId,
  });

  const db = admin.firestore();
  const stateRef = db.collection('badgeSystem').doc('founders');
  const stateSnapshot = await stateRef.get();
  if (stateSnapshot.data()?.initialized === true) {
    console.log('Founder roster já inicializado; nenhuma alteração foi feita.');
    return;
  }

  const users = await listAllUsers();
  const founders = users.slice(0, FOUNDER_LIMIT);
  const founderUids = founders.map(user => user.uid);

  for (let offset = 0; offset < users.length; offset += BATCH_SIZE) {
    const batch = db.batch();
    const page = users.slice(offset, offset + BATCH_SIZE);
    const refs = page.map(user => db.collection('profiles').doc(user.uid));
    const existingSnapshots = await db.getAll(...refs);

    page.forEach((user, index) => {
      const profileRef = refs[index];
      const existing = existingSnapshots[index].data() || {};
      const badges = { ...(existing.badges || {}) };
      const isFounder = founderUids.includes(user.uid);

      if (isFounder && !badges.ancestralFounder) {
        badges.ancestralFounder = {
          name: 'Escarlate Ancestral',
          awardedAt: admin.firestore.Timestamp.fromDate(new Date(user.metadata.creationTime)),
          permanent: true,
        };
      }

      batch.set(profileRef, {
        uid: user.uid,
        displayName: user.displayName || existing.displayName || '',
        createdAt: existing.createdAt || admin.firestore.Timestamp.fromDate(new Date(user.metadata.creationTime)),
        followerCount: Number.isSafeInteger(existing.followerCount) ? existing.followerCount : 0,
        engagementCount: Number.isSafeInteger(existing.engagementCount) ? existing.engagementCount : 0,
        badges,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    });
    await batch.commit();
  }

  await db.runTransaction(async transaction => {
    const currentState = await transaction.get(stateRef);
    if (currentState.data()?.initialized === true) return;
    transaction.set(stateRef, {
      initialized: true,
      founderUids,
      founderCount: founderUids.length,
      initializedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  console.log(`Roster inicializado com ${founderUids.length} fundadores entre ${users.length} contas.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
