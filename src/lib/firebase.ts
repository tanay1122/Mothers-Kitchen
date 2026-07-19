import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  projectId: "gen-lang-client-0937430887",
  appId: "1:1007246890263:web:d77007f6848be4976cd352",
  apiKey: "AIzaSyD8PK2_Re0tMVvUyzVjfMuP0d_4Ww2DFuA",
  authDomain: "gen-lang-client-0937430887.firebaseapp.com",
  storageBucket: "gen-lang-client-0937430887.firebasestorage.app",
  messagingSenderId: "1007246890263"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const db = getFirestore(app, "ai-studio-mothersfoodmarke-3e5126ae-8411-4d76-9517-a04942fb4cfd");
const storage = getStorage(app);

export { auth, googleProvider, db, storage };
