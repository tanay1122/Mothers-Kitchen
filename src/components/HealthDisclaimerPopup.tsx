import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, CheckCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { User } from '../types';

interface Props {
  user: User;
  onAgree: () => void;
}

export default function HealthDisclaimerPopup({ user, onAgree }: Props) {
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const bottom = e.currentTarget.scrollHeight - e.currentTarget.scrollTop === e.currentTarget.clientHeight;
    // adding a small tolerance
    if (e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 5) {
      setScrolledToBottom(true);
    }
  };

  const handleAgree = async () => {
    if (!scrolledToBottom) return;
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.id as string);
      await updateDoc(userRef, {
        agreedToHealthDisclaimer: true,
        healthDisclaimerTimestamp: new Date().toISOString()
      });
      onAgree();
    } catch (e) {
      console.error("Error saving consent:", e);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]"
      >
        <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-display text-slate-800">Health & AI Diet Disclaimer</h2>
            <p className="text-xs text-slate-500">Please read carefully before using Diet Hub</p>
          </div>
        </div>
        
        <div 
          className="p-6 overflow-y-auto text-sm text-slate-600 space-y-4"
          onScroll={handleScroll}
        >
          <p className="font-semibold text-slate-800">1. Not Medical Advice</p>
          <p>The diet suggestions, meal plans, and nutritional information provided by Mother's Food AI Assistant are for informational purposes only. They do not constitute medical advice, diagnosis, or treatment.</p>
          
          <p className="font-semibold text-slate-800">2. AI-Generated Content</p>
          <p>Our Diet Hub uses artificial intelligence to generate meal suggestions based on your input. While we strive for accuracy, AI can make mistakes. Always verify nutritional facts and consult with a certified nutritionist or doctor before starting any new diet plan.</p>
          
          <p className="font-semibold text-slate-800">3. Allergies & Intolerances</p>
          <p>You are solely responsible for ensuring that the meals you consume do not contain ingredients you are allergic or intolerant to. Always double-check with the Mother (Kitchen) regarding specific ingredients used in preparation.</p>
          
          <p className="font-semibold text-slate-800">4. Assumption of Risk</p>
          <p>By using this service, you assume all risks associated with following the AI-generated diet plans and consume food at your own risk. Mother's Food is not liable for any adverse reactions or health issues that may arise.</p>

          <div className="h-12 flex items-end justify-center text-xs text-slate-400 italic">
            Scroll to bottom to agree
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200">
          <button
            onClick={handleAgree}
            disabled={!scrolledToBottom || loading}
            className={`w-full py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              scrolledToBottom 
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-md' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <span className="border-2 border-white border-t-transparent animate-spin rounded-full w-5 h-5" />
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                I Understand & Agree
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
