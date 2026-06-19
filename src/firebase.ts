import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, collection, addDoc, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google:", error);
    throw error;
  }
};

export const logout = () => signOut(auth);

export interface SearchLog {
  date: Timestamp;
  recordsSearched: number;
  userEmail: string;
  verifiedEmailsFound: number;
  totalEmailsFound: number;
  npiFound: number;
  projectName: string;
}

export const logSearch = async (log: Omit<SearchLog, 'date'>) => {
  try {
    await addDoc(collection(db, 'searchLogs'), {
      ...log,
      date: Timestamp.now()
    });
  } catch (error) {
    console.error("Error logging search:", error);
  }
};

export const getSearchLogs = async (): Promise<SearchLog[]> => {
  try {
    const q = query(collection(db, 'searchLogs'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as SearchLog);
  } catch (error) {
    console.error("Error getting search logs:", error);
    return [];
  }
};
