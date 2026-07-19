import React, { useState } from 'react';
import { ChefHat, ShoppingBag, Truck, LogIn, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { User, UserRole } from '../types';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [role, setRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      let userData: User;

      if (userDocSnap.exists()) {
        userData = userDocSnap.data() as User;
        // User might want to login as a different role, update if different
        if (userData.role !== role) {
            userData.role = role;
            await setDoc(userDocRef, userData, { merge: true });
        }
      } else {
        userData = {
          id: user.uid,
          email: user.email || '',
          name: user.displayName || 'Unknown User',
          role: role
        };
        await setDoc(userDocRef, userData);
      }

      onLoginSuccess(userData);
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        console.error(err);
        setError(err.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-orange-50/50 to-amber-50/20 flex flex-col items-center justify-center p-4">
      
      {/* Brand Header */}
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center justify-center p-4 bg-orange-500 text-white rounded-3xl shadow-xl shadow-orange-500/10 mb-4"
        >
          <ChefHat className="w-10 h-10" />
        </motion.div>
        <h1 className="text-4xl font-black font-display text-slate-800 tracking-tight flex items-center justify-center gap-2">
          Mother's Food <Heart className="w-6 h-6 fill-rose-500 text-rose-500 animate-pulse" />
        </h1>
        <p className="text-slate-500 max-w-sm mx-auto mt-2 text-sm leading-relaxed">
          Pure, clean, homestyle cooking delivered straight from local mothers' kitchens.
        </p>
      </div>

      <div className="w-full max-w-md bg-white p-6 rounded-3xl border border-orange-100/50 shadow-xl">
        <h2 className="text-lg font-bold text-slate-800 font-display mb-1 text-center">
          Sign In with Google
        </h2>
        <p className="text-xs text-slate-400 mb-5 text-center">
          Choose your role, then sign in with your Google account.
        </p>

        {error && (
          <div className="p-3 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl mb-4 border border-rose-100 text-center">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Select Your App Portal Role
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['user', 'mother', 'delivery', 'admin'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`py-3 px-2 rounded-xl text-center border text-xs font-bold tracking-wide transition-all capitalize ${
                    role === r
                      ? 'border-orange-500 bg-orange-50/50 text-orange-600 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {r === 'user' ? 'Buyer' : r === 'mother' ? 'Mother' : r === 'delivery' ? 'Delivery' : 'Admin'}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-center space-x-3 active:scale-[0.99]"
          >
            {loading ? (
              <span className="border-2 border-slate-300 border-t-slate-800 animate-spin rounded-full w-5 h-5" />
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                  <path d="M1 1h22v22H1z" fill="none" />
                </svg>
                <span>Sign in with Google</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
