import React, { useState } from 'react';
import { Star, MessageSquare, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order } from '../types';

interface RatingModalProps {
  order: Order;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (id: string, taste: number, delivery: number, comment: string) => Promise<void>;
}

export default function RatingModal({ order, isOpen, onClose, onSubmit }: RatingModalProps) {
  const [tasteRating, setTasteRating] = useState<number>(5);
  const [deliveryRating, setDeliveryRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(order.id, tasteRating, deliveryRating, comment);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl border border-orange-50"
            id="rating-modal-container"
          >
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-orange-500 to-amber-500 text-white">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white"
                id="close-rating-modal-btn"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="text-xs font-bold tracking-widest text-orange-100 uppercase font-mono">
                Share Your Love
              </span>
              <h3 className="text-2xl font-bold font-display mt-1">Rate Your Order</h3>
              <p className="text-sm text-orange-50 opacity-90 mt-1">
                Order #{order.id} from {order.kitchenName}
              </p>
            </div>

            {submitted ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                  <Check className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-slate-800 font-display">Feedback Received!</h4>
                <p className="text-sm text-slate-500 mt-1">
                  Thank you for supporting homemade mothers' kitchens!
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Taste Rating */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    How was the Taste of Mother's Food? 🍲
                  </label>
                  <div className="flex items-center space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setTasteRating(star)}
                        className="p-1 rounded-full hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-8 h-8 transition-colors ${
                            star <= tasteRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-sm font-medium text-slate-500 ml-2">
                      {tasteRating === 5
                        ? 'Excellent 😋'
                        : tasteRating === 4
                        ? 'Very Good 😊'
                        : tasteRating === 3
                        ? 'Good 🙂'
                        : tasteRating === 2
                        ? 'Average 😐'
                        : 'Poor 😞'}
                    </span>
                  </div>
                </div>

                {/* Delivery Rating */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    How was the Delivery Experience? 🛵
                  </label>
                  <div className="flex items-center space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setDeliveryRating(star)}
                        className="p-1 rounded-full hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-8 h-8 transition-colors ${
                            star <= deliveryRating
                              ? 'fill-emerald-400 text-emerald-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-sm font-medium text-slate-500 ml-2">
                      {deliveryRating === 5
                        ? 'Super Fast 🚀'
                        : deliveryRating === 4
                        ? 'On Time 👍'
                        : deliveryRating === 3
                        ? 'Polite Rider 🙂'
                        : deliveryRating === 2
                        ? 'A Bit Slow 😐'
                        : 'Very Late 😞'}
                    </span>
                  </div>
                </div>

                {/* Optional Comment */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Write a sweet note or feedback
                  </label>
                  <div className="relative">
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Loved the hot Rotis! Delivery was super helpful..."
                      rows={3}
                      className="w-full px-4 py-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all resize-none"
                    />
                    <MessageSquare className="absolute bottom-3 right-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 px-4 text-sm font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2"
                  >
                    {submitting ? (
                      <span className="border-2 border-white border-t-transparent animate-spin rounded-full w-4 h-4" />
                    ) : (
                      <span>Submit Review</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
