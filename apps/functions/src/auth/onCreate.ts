import * as functions from 'firebase-functions';
import { auth as adminAuth, db, FieldValue } from '../_shared/admin';

export const onUserCreated = functions.auth.user().onCreate(async (user) => {
  const { uid, email, displayName, phoneNumber } = user;

  await Promise.all([
    db.collection('users').doc(uid).set({
      id: uid,
      role: 'customer',
      name: displayName ?? '',
      phone: phoneNumber ?? '',
      email: email ?? '',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }),
    db.collection('customerProfiles').doc(uid).set({
      userId: uid,
      vehicles: [],
      savedAddresses: [],
      paymentPreferences: { preferredMethod: 'cash' },
      privacyConsent: null,
      createdAt: FieldValue.serverTimestamp(),
    }),
    adminAuth.setCustomUserClaims(uid, { role: 'customer' }),
  ]);
});
