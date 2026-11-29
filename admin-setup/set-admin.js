import admin from 'firebase-admin';
import { readFileSync } from 'fs';

// 1. Download your Service Account JSON from Firebase Console:
//    Project Settings -> Service Accounts -> Generate New Private Key
// 2. Save it as admin-setup/serviceAccountKey.json (never commit it to Git)
const serviceAccount = JSON.parse(readFileSync('./serviceAccountKey.json', 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const auth = admin.auth();
const db = admin.firestore();

// Usage:
//   node set-admin.js admin@gmail.com "Municipal Admin"
// Optional if the account does not exist yet in Firebase Authentication:
//   ADMIN_PASSWORD="<initial-password>" node set-admin.js admin@gmail.com "Municipal Admin"
const adminEmail = (process.argv[2] || '').trim().toLowerCase();
const adminFullName = process.argv[3] || 'Municipal Administrator';
const initialPassword = process.env.ADMIN_PASSWORD || process.argv[4];

if (!adminEmail) {
  console.error('Usage: node set-admin.js <admin-email> [admin-full-name] [initial-password-if-new]');
  process.exit(1);
}

async function ensureAdminAccountAndClaim() {
  try {
    let userRecord;

    try {
      // Never modify or reset an existing account's password
      userRecord = await auth.getUserByEmail(adminEmail);
      console.log(`Found existing Firebase Auth user: ${userRecord.email} (UID: ${userRecord.uid})`);
    } catch (lookupErr) {
      if (lookupErr.code === 'auth/user-not-found') {
        if (!initialPassword || initialPassword.length < 6) {
          console.error(
            `User ${adminEmail} does not exist yet. Provide an initial password via ADMIN_PASSWORD env var or 3rd argument (min 6 chars).`
          );
          process.exit(1);
        }
        userRecord = await auth.createUser({
          email: adminEmail,
          password: initialPassword,
          displayName: adminFullName,
          emailVerified: true,
        });
        console.log(`Created new Firebase Auth user: ${userRecord.email} (UID: ${userRecord.uid})`);
      } else {
        throw lookupErr;
      }
    }

    // Assign trusted server-side Firebase Custom Claim (admin: true) without wiping existing claims
    const existingClaims = userRecord.customClaims || {};
    await auth.setCustomUserClaims(userRecord.uid, {
      ...existingClaims,
      admin: true,
    });

    const adminRef = db.collection('admins').doc(userRecord.uid);
    const existingSnap = await adminRef.get();

    await adminRef.set(
      {
        uid: userRecord.uid,
        fullName: adminFullName,
        email: userRecord.email,
        role: 'ADMIN',
        createdAt: existingSnap.exists
          ? existingSnap.data().createdAt || admin.firestore.FieldValue.serverTimestamp()
          : admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    console.log(`SUCCESS: ${userRecord.email} (UID: ${userRecord.uid}) now has custom claim admin: true.`);
    console.log('Sign out and sign back in on CivicConnect to refresh the ID token.');
    process.exit(0);
  } catch (error) {
    console.error('Failed to configure administrator account:', error.message);
    process.exit(1);
  }
}

ensureAdminAccountAndClaim();
