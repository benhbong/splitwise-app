import { initializeApp } from 'firebase/app';
import { getFirestore, initializeFirestore, CACHE_SIZE_UNLIMITED } from 'firebase/firestore';

// Your Firebase configuration
// Replace these with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: 'AIzaSyA-8tAmCH_GPeHom4epcso50Zm2jaVbwQk',
  authDomain: 'benhwallet.firebaseapp.com',
  projectId: 'benhwallet',
  storageBucket: 'benhwallet.firebasestorage.app',
  messagingSenderId: '238901010075',
  appId: '1:238901010075:web:ea3e7b39fda0902845b03e',
  measurementId: 'G-C2V617ET9Y',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with settings to avoid CORS issues
export const db = initializeFirestore(app, {
  cacheSizeBytes: CACHE_SIZE_UNLIMITED,
  experimentalForceLongPolling: true, // Use long polling instead of WebSocket
});

export default app;
