import { useState, useEffect } from 'react';
import { User } from './types';
import Login from './components/Login';
import UserPortal from './components/UserPortal';
import MotherPortal from './components/MotherPortal';
import DeliveryPortal from './components/DeliveryPortal';
import AdminPortal from './components/AdminPortal';
import Chatbot from './components/Chatbot';
import VerificationProtection from './components/VerificationProtection';
import { motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeUserDoc: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Subscribe to user document to get real-time verification status updates
        unsubscribeUserDoc = onSnapshot(doc(db, 'users', firebaseUser.uid), (userDoc) => {
           if (userDoc.exists()) {
             setUser(userDoc.data() as User);
           } else {
             setUser({
               id: firebaseUser.uid,
               name: firebaseUser.displayName || 'Unknown',
               email: firebaseUser.email || '',
               role: 'user'
             });
           }
           setLoading(false);
        }, (error) => {
           console.error("Error fetching user data", error);
           setLoading(false);
        });
      } else {
        if (unsubscribeUserDoc) {
           unsubscribeUserDoc();
        }
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
       unsubscribeAuth();
       if (unsubscribeUserDoc) unsubscribeUserDoc();
    };
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Logout error", e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="border-4 border-orange-500 border-t-transparent animate-spin rounded-full w-10 h-10 mb-4" />
        <p className="text-sm font-semibold text-slate-500 font-mono tracking-wider">LOADING MOTHER'S FOOD...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans" id="app-root">
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="login-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Login onLoginSuccess={handleLoginSuccess} />
          </motion.div>
        ) : user.role === 'admin' ? (
          <motion.div
            key="admin-portal"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <AdminPortal user={user} onLogout={handleLogout} />
          </motion.div>
        ) : user.role === 'mother' ? (
          <motion.div
            key="mother-portal"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <VerificationProtection user={user} onLogout={handleLogout}>
              <MotherPortal onLogout={handleLogout} />
            </VerificationProtection>
          </motion.div>
        ) : user.role === 'delivery' ? (
          <motion.div
            key="delivery-portal"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <VerificationProtection user={user} onLogout={handleLogout}>
              <DeliveryPortal riderName={user.name} onLogout={handleLogout} />
            </VerificationProtection>
          </motion.div>
        ) : (
          <motion.div
            key="user-portal"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <UserPortal user={user} onLogout={handleLogout} />
          </motion.div>
        )}
      </AnimatePresence>
      <Chatbot />
    </div>
  );
}
