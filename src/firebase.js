// Firebase configuration for ClinicalTrials Swarm
// Project: clinicaltrials-swarm (clinicaltrials-swarm.web.app)
// Firebase keys are safe to include in frontend code — security is enforced
// via Firestore Security Rules, not by keeping the key secret.
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyA0h3OdhmW_b8hLUs1E8PqbPCQBT3sCSt4",
  authDomain: "clinicaltrials-swarm.firebaseapp.com",
  projectId: "clinicaltrials-swarm",
  storageBucket: "clinicaltrials-swarm.firebasestorage.app",
  messagingSenderId: "629865979433",
  appId: "1:629865979433:web:dbafa177b6848e3adf4638",
  measurementId: "G-XGRCK7BQD5",
};

let app;
let db;
let analytics;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);

  // Analytics only works in browser (not SSR), check support first
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
      console.log('[Firebase] Analytics initialized ✅');
    }
  });

  console.log('[Firebase] Initialized ✅ — Project: clinicaltrials-swarm');
} catch (err) {
  console.warn('[Firebase] Initialization failed — Firestore features disabled:', err.message);
}

export { db, analytics };
export default app;
