import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { User } from '../types';
import { LogOut, FileText, CheckCircle, XCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function AdminPortal({ user, onLogout }: { user: User, onLogout: () => void }) {
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState<{ [key: string]: string }>({});

  const fetchPending = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('verificationStatus', '==', 'pending'));
      const snapshot = await getDocs(q);
      const users: any[] = [];
      snapshot.forEach(doc => users.push({ id: doc.id, ...doc.data() }));
      setPendingUsers(users);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (userId: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        verificationStatus: 'verified',
        verificationReason: ''
      });
      fetchPending();
    } catch (e) {
      console.error(e);
    }
  };

  const handleReject = async (userId: string) => {
    const reason = rejectReason[userId];
    if (!reason) {
      alert("Please provide a rejection reason");
      return;
    }
    try {
      await updateDoc(doc(db, 'users', userId), {
        verificationStatus: 'rejected',
        verificationReason: reason
      });
      fetchPending();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-display text-slate-800">Admin Panel</h1>
            <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider">Verification</span>
          </div>
          <button
            onClick={onLogout}
            className="text-slate-500 hover:text-rose-600 transition-colors p-2 cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        <div className="mb-6 flex justify-between items-end">
           <div>
             <h2 className="text-2xl font-bold font-display text-slate-800">Pending Verifications</h2>
             <p className="text-slate-500 mt-1">Review documents for mothers and delivery partners.</p>
           </div>
           <button onClick={fetchPending} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Refresh</button>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
             <span className="border-4 border-indigo-200 border-t-indigo-600 animate-spin rounded-full w-12 h-12" />
          </div>
        ) : pendingUsers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-800">All caught up!</h3>
            <p className="text-slate-500 text-sm mt-1">There are no pending verifications.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {pendingUsers.map(u => (
              <motion.div key={u.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row gap-8">
                <div className="flex-1">
                   <div className="flex items-center gap-2 mb-4">
                     <h3 className="text-lg font-bold text-slate-800">{u.name}</h3>
                     <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded-sm uppercase tracking-wider">{u.role}</span>
                     <span className="text-slate-400 text-sm">{u.email}</span>
                   </div>

                   {u.role === 'mother' && u.onboardingData && (
                     <div className="space-y-4 text-sm">
                       <div>
                         <span className="font-semibold text-slate-700">FSSAI Number:</span> {u.onboardingData.fssaiNumber}
                       </div>
                       <div className="flex flex-wrap gap-4">
                         <a href={u.onboardingData.fssaiUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline">
                           <FileText className="w-4 h-4" /> View FSSAI
                         </a>
                         <a href={u.onboardingData.govIdUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline">
                           <FileText className="w-4 h-4" /> View Govt ID
                         </a>
                       </div>
                       <div>
                         <span className="font-semibold text-slate-700 block mb-2">Kitchen Photos:</span>
                         <div className="flex gap-2">
                           {u.onboardingData.kitchenPhotos?.map((p: string, i: number) => (
                             <a key={i} href={p} target="_blank" rel="noreferrer">
                               <img src={p} alt={`Kitchen ${i}`} className="w-20 h-20 object-cover rounded-xl border border-slate-200" />
                             </a>
                           ))}
                         </div>
                       </div>
                     </div>
                   )}

                   {u.role === 'delivery' && u.onboardingData && (
                     <div className="space-y-4 text-sm">
                       <div className="grid grid-cols-2 gap-4">
                         <div><span className="font-semibold text-slate-700">DL Expiry:</span> {u.onboardingData.dlExpiry}</div>
                         <div><span className="font-semibold text-slate-700">Insurance Expiry:</span> {u.onboardingData.insuranceExpiry}</div>
                       </div>
                       <div className="flex flex-wrap gap-4">
                         <a href={u.onboardingData.dlUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline">
                           <FileText className="w-4 h-4" /> View DL
                         </a>
                         <a href={u.onboardingData.rcUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline">
                           <FileText className="w-4 h-4" /> View RC
                         </a>
                         <a href={u.onboardingData.insuranceUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-600 hover:underline">
                           <FileText className="w-4 h-4" /> View Insurance
                         </a>
                       </div>
                     </div>
                   )}
                </div>

                <div className="w-full md:w-72 bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col justify-between">
                  <div className="mb-4">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Rejection Reason</label>
                    <textarea 
                      value={rejectReason[u.id] || ''}
                      onChange={(e) => setRejectReason({...rejectReason, [u.id]: e.target.value})}
                      placeholder="Required if rejecting..."
                      className="w-full text-sm p-2 rounded-xl border border-slate-200 bg-white resize-none h-20 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleApprove(u.id)} className="flex-1 py-2 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                    <button onClick={() => handleReject(u.id)} className="flex-1 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
