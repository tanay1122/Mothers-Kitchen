import React, { useState } from 'react';
import { User } from '../types';
import { db, storage } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Upload, FileText, Check, FileBadge2 } from 'lucide-react';

interface Props {
  user: User;
}

export default function DeliveryOnboarding({ user }: Props) {
  const [dlFile, setDlFile] = useState<File | null>(null);
  const [rcFile, setRcFile] = useState<File | null>(null);
  const [insuranceFile, setInsuranceFile] = useState<File | null>(null);
  const [dlExpiry, setDlExpiry] = useState('');
  const [insuranceExpiry, setInsuranceExpiry] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const uploadFile = async (file: File, path: string) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);
    await uploadTask;
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlFile || !rcFile || !insuranceFile || !dlExpiry || !insuranceExpiry) {
      setError('Please provide all required documents and expiration dates.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const dlUrl = await uploadFile(dlFile, `onboarding/${user.id}/dl_${Date.now()}`);
      const rcUrl = await uploadFile(rcFile, `onboarding/${user.id}/rc_${Date.now()}`);
      const insuranceUrl = await uploadFile(insuranceFile, `onboarding/${user.id}/insurance_${Date.now()}`);
      
      const userRef = doc(db, 'users', user.id as string);
      await updateDoc(userRef, {
        verificationStatus: 'pending',
        onboardingData: {
          dlUrl,
          rcUrl,
          insuranceUrl,
          dlExpiry,
          insuranceExpiry,
          submittedAt: new Date().toISOString()
        }
      });
      window.location.reload(); 
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error uploading documents');
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-rose-50 text-rose-600 text-xs font-semibold rounded-xl border border-rose-100">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* Driving License */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 mb-2 text-slate-700">
            <FileBadge2 className="w-5 h-5" />
            <h3 className="font-bold font-display text-sm">Driving License</h3>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Upload Image/PDF</label>
            <div className="relative">
              <input type="file" accept="image/*,.pdf" onChange={(e) => setDlFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <div className={`p-4 border-2 border-dashed rounded-xl text-center flex flex-col items-center justify-center space-y-1 transition-colors ${dlFile ? 'border-green-400 bg-green-50' : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
                {dlFile ? <Check className="w-5 h-5 text-green-500" /> : <Upload className="w-5 h-5 text-slate-400" />}
                <span className="text-xs font-medium text-slate-600">{dlFile ? dlFile.name : 'Choose File'}</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Expiration Date</label>
            <input type="date" value={dlExpiry} onChange={(e) => setDlExpiry(e.target.value)} className="w-full px-4 py-2 text-sm text-slate-800 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-sky-500" />
          </div>
        </div>

        {/* Vehicle RC */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 mb-2 text-slate-700">
            <FileText className="w-5 h-5" />
            <h3 className="font-bold font-display text-sm">Vehicle Registration (RC)</h3>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Upload Image/PDF</label>
            <div className="relative">
              <input type="file" accept="image/*,.pdf" onChange={(e) => setRcFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <div className={`p-4 border-2 border-dashed rounded-xl text-center flex flex-col items-center justify-center space-y-1 transition-colors ${rcFile ? 'border-green-400 bg-green-50' : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
                {rcFile ? <Check className="w-5 h-5 text-green-500" /> : <Upload className="w-5 h-5 text-slate-400" />}
                <span className="text-xs font-medium text-slate-600">{rcFile ? rcFile.name : 'Choose File'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle Insurance */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 mb-2 text-slate-700">
            <FileText className="w-5 h-5" />
            <h3 className="font-bold font-display text-sm">Vehicle Insurance</h3>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Upload Image/PDF</label>
            <div className="relative">
              <input type="file" accept="image/*,.pdf" onChange={(e) => setInsuranceFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <div className={`p-4 border-2 border-dashed rounded-xl text-center flex flex-col items-center justify-center space-y-1 transition-colors ${insuranceFile ? 'border-green-400 bg-green-50' : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
                {insuranceFile ? <Check className="w-5 h-5 text-green-500" /> : <Upload className="w-5 h-5 text-slate-400" />}
                <span className="text-xs font-medium text-slate-600">{insuranceFile ? insuranceFile.name : 'Choose File'}</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Expiration Date</label>
            <input type="date" value={insuranceExpiry} onChange={(e) => setInsuranceExpiry(e.target.value)} className="w-full px-4 py-2 text-sm text-slate-800 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-sky-500" />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={uploading}
        className="w-full py-4 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-2xl shadow-sm transition-all flex items-center justify-center"
      >
        {uploading ? (
          <span className="border-2 border-white border-t-transparent animate-spin rounded-full w-5 h-5" />
        ) : (
          <>
            <Upload className="w-4 h-4 mr-2" />
            Submit for Verification
          </>
        )}
      </button>
    </form>
  );
}
