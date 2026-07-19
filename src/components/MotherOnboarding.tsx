import React, { useState } from 'react';
import { User } from '../types';
import { db, storage } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Upload, FileText, Camera, Check } from 'lucide-react';

interface Props {
  user: User;
}

export default function MotherOnboarding({ user }: Props) {
  const [fssaiNum, setFssaiNum] = useState('');
  const [fssaiFile, setFssaiFile] = useState<File | null>(null);
  const [govIdFile, setGovIdFile] = useState<File | null>(null);
  const [kitchenPhotos, setKitchenPhotos] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (files.length > 3) {
        setError('Maximum 3 photos allowed');
      } else {
        setKitchenPhotos(files);
        setError('');
      }
    }
  };

  const uploadFile = async (file: File, path: string) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);
    await uploadTask;
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fssaiNum || !fssaiFile || !govIdFile || kitchenPhotos.length === 0) {
      setError('Please provide all required documents and at least 1 kitchen photo');
      return;
    }
    if (kitchenPhotos.length !== 3) {
      setError('Please provide exactly 3 kitchen photos');
      return;
    }

    setUploading(true);
    setError('');

    try {
      // Fake OCR API call using our internal server setup (we could proxy to Google Cloud Vision API here)
      // For now, assume OCR passes if string length > 5
      if (fssaiNum.length < 5) {
         throw new Error('FSSAI Number seems invalid based on preliminary check.');
      }

      // Upload FSSAI
      const fssaiUrl = await uploadFile(fssaiFile, `onboarding/${user.id}/fssai_${Date.now()}`);
      // Upload Gov ID
      const govIdUrl = await uploadFile(govIdFile, `onboarding/${user.id}/govid_${Date.now()}`);
      
      // Upload Photos
      const photoUrls = await Promise.all(
        kitchenPhotos.map((f, i) => uploadFile(f, `onboarding/${user.id}/kitchen_${i}_${Date.now()}`))
      );

      // Save to Firestore
      const userRef = doc(db, 'users', user.id as string);
      await updateDoc(userRef, {
        verificationStatus: 'pending',
        onboardingData: {
          fssaiNumber: fssaiNum,
          fssaiUrl,
          govIdUrl,
          kitchenPhotos: photoUrls,
          submittedAt: new Date().toISOString()
        }
      });
      // Page will reload/re-render via listener in App.tsx (if we trigger state, but App.tsx has a listener)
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

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          FSSAI License Number
        </label>
        <input
          type="text"
          value={fssaiNum}
          onChange={(e) => setFssaiNum(e.target.value)}
          placeholder="e.g. 10012011000001"
          className="w-full px-4 py-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
           <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            FSSAI Certificate (PDF/Image)
          </label>
          <div className="relative">
            <input type="file" accept="image/*,.pdf" onChange={(e) => setFssaiFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <div className={`p-4 border-2 border-dashed rounded-2xl text-center flex flex-col items-center justify-center space-y-2 transition-colors ${fssaiFile ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}>
              {fssaiFile ? <Check className="w-6 h-6 text-green-500" /> : <FileText className="w-6 h-6 text-slate-400" />}
              <span className="text-xs font-medium text-slate-600">{fssaiFile ? fssaiFile.name : 'Upload FSSAI'}</span>
            </div>
          </div>
        </div>

        <div>
           <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Government ID (Aadhar/PAN)
          </label>
          <div className="relative">
            <input type="file" accept="image/*,.pdf" onChange={(e) => setGovIdFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <div className={`p-4 border-2 border-dashed rounded-2xl text-center flex flex-col items-center justify-center space-y-2 transition-colors ${govIdFile ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}>
              {govIdFile ? <Check className="w-6 h-6 text-green-500" /> : <FileText className="w-6 h-6 text-slate-400" />}
              <span className="text-xs font-medium text-slate-600">{govIdFile ? govIdFile.name : 'Upload ID'}</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Kitchen Photos (Upload 3)
        </label>
        <div className="relative">
          <input type="file" accept="image/*" multiple onChange={handlePhotos} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          <div className={`p-6 border-2 border-dashed rounded-2xl text-center flex flex-col items-center justify-center space-y-3 transition-colors ${kitchenPhotos.length === 3 ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}>
            {kitchenPhotos.length === 3 ? <Check className="w-8 h-8 text-green-500" /> : <Camera className="w-8 h-8 text-slate-400" />}
            <span className="text-sm font-medium text-slate-600">{kitchenPhotos.length > 0 ? `${kitchenPhotos.length} photo(s) selected` : 'Select 3 photos of your kitchen'}</span>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={uploading}
        className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl shadow-sm transition-all flex items-center justify-center"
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
