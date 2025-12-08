// src/app/firebase-config.ts
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { environment } from '../environments/environment';

// Initialize Firebase with environment config
const app = initializeApp(environment.firebase);

// Initialize Auth and Firestore
export const auth = getAuth(app);
export const db = getFirestore(app);

// Connect to emulators in development (optional - for local development)
if (!environment.production && typeof window !== 'undefined') {
  // Only connect to emulators if not already connected
  try {
    // Uncomment these lines if you want to use Firebase emulators in development
    // connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    // connectFirestoreEmulator(db, 'localhost', 8080);
  } catch (error) {
    console.log('Emulators already connected or not available');
  }
}

// Export the app instance
export { app };