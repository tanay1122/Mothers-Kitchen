import React from 'react';
import { User, VerificationStatus } from '../types';
import MotherOnboarding from './MotherOnboarding';
import DeliveryOnboarding from './DeliveryOnboarding';
import { AlertTriangle, Clock, CheckCircle, FileText, LogOut } from 'lucide-react';
import { motion } from 'motion/react';

interface VerificationProtectionProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function VerificationProtection({ user, onLogout, children }: VerificationProtectionProps) {
  // Users (buyers) don't need onboarding verifications
  if (user.role === 'user' || user.role === 'admin') {
    return <>{children}</>;
  }

  const status: VerificationStatus = user.verificationStatus || 'unsubmitted';

  if (status === 'verified') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
        <div className="p-8 relative">
          <button
            onClick={onLogout}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors flex items-center justify-center"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <div className="text-center mb-8 mt-4">
            {status === 'pending' && (
              <>
                <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 font-display">Verification Pending</h2>
                <p className="text-slate-500 mt-2">Your documents are under review by our admin team. This usually takes 24-48 hours.</p>
              </>
            )}
            {status === 'rejected' && (
              <>
                <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 font-display">Verification Rejected</h2>
                <p className="text-slate-500 mt-2">Unfortunately, your documents were rejected.</p>
                {user.verificationReason && (
                  <div className="mt-4 p-4 bg-rose-50 text-rose-700 rounded-xl text-sm font-medium border border-rose-100">
                    Reason: {user.verificationReason}
                  </div>
                )}
                <p className="text-sm text-slate-400 mt-4">Please submit your documents again below.</p>
              </>
            )}
            {status === 'unsubmitted' && (
              <>
                <div className="w-16 h-16 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 font-display">Complete Your Profile</h2>
                <p className="text-slate-500 mt-2">Please submit the required documents to start your journey with Mother's Food.</p>
              </>
            )}
          </div>

          {(status === 'unsubmitted' || status === 'rejected') && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
              {user.role === 'mother' && <MotherOnboarding user={user} />}
              {user.role === 'delivery' && <DeliveryOnboarding user={user} />}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
