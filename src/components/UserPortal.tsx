import { useState, useEffect } from 'react';
import { ShoppingBag, Sparkles, ShoppingCart, MapPin, Check, Plus, Minus, Trash, Star, RefreshCw, LocateFixed, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, MenuItem, StoreItem, OrderItem, Order } from '../types';
import RatingModal from './RatingModal';
import HealthDisclaimerPopup from './HealthDisclaimerPopup';

interface UserPortalProps {
  user: User;
  onLogout: () => void;
}

export default function UserPortal({ user, onLogout }: UserPortalProps) {
  const [activeTab, setActiveTab] = useState<'marketplace' | 'diet-hub' | 'store' | 'orders'>('marketplace');
  const [searchQuery, setSearchQuery] = useState('');
  const [showHealthDisclaimer, setShowHealthDisclaimer] = useState(false);
  
  // State from server
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [store, setStore] = useState<StoreItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [loadingStore, setLoadingStore] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Cart state
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState('72 Pine Hill Road, Emerald Greens');
  const [isLocating, setIsLocating] = useState(false);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        if (!res.ok) {
          throw new Error('Failed to fetch address');
        }
        const data = await res.json();
        if (data && data.display_name) {
          setDeliveryAddress(data.display_name);
        }
      } catch (error) {
        console.error("Error fetching address:", error);
      } finally {
        setIsLocating(false);
      }
    }, (error) => {
      console.error("Geolocation error:", error);
      setIsLocating(false);
    });
  };
  const [checkingOut, setCheckingOut] = useState(false);
  const [showCart, setShowCart] = useState(false);

  // AI Diet Hub state
  const [gymGoal, setGymGoal] = useState('Build lean muscle and keep high energy');
  const [aiSuggestions, setAiSuggestions] = useState<any>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  // Rating Modal state
  const [selectedOrderForRating, setSelectedOrderForRating] = useState<Order | null>(null);

  // Fetch data
  const fetchMenu = async () => {
    try {
      const res = await fetch('/api/menu');
      if (res.ok) setMenu(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMenu(false);
    }
  };

  const fetchStore = async () => {
    try {
      const res = await fetch('/api/store');
      if (res.ok) setStore(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingStore(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch(`/api/orders?email=${encodeURIComponent(user.email)}`);
      if (res.ok) setOrders(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchMenu();
    fetchStore();
    fetchOrders();

    // Set up rapid simulation polling (every 5 seconds) to watch order status change in real time!
    const interval = setInterval(() => {
      fetchOrders();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Cart actions
  const addToCart = (item: { id: string; name: string; price: number; type: 'dish' | 'store' }) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.itemId === item.id);
      if (existing) {
        return prev.map((i) =>
          i.itemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { itemId: item.id, name: item.name, price: item.price, quantity: 1, type: item.type }];
    });
  };

  const updateCartQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.itemId === id) {
            const newQty = item.quantity + delta;
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.itemId !== id));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: user.email,
          userName: user.name,
          items: cart,
          total: cartTotal,
          deliveryAddress,
        }),
      });

      if (response.ok) {
        setCart([]);
        setShowCart(false);
        fetchOrders();
        fetchStore(); // refresh stock
        setActiveTab('orders');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCheckingOut(false);
    }
  };

  // AI Suggestion Handler
  const getAiDietSuggestions = async () => {
    if (!gymGoal.trim()) return;
    setLoadingAi(true);
    setAiError('');
    setAiSuggestions(null);
    try {
      const response = await fetch('/api/diet-hub/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: gymGoal }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || 'Failed to fetch suggestions from Gemini.');
      }

      const data = await response.json();
      setAiSuggestions(data);
    } catch (e: any) {
      setAiError(e.message || 'Something went wrong while connecting with Gemini API');
    } finally {
      setLoadingAi(false);
    }
  };

  // Submit shared rating component
  const handleRatingSubmit = async (orderId: string, taste: number, delivery: number, comment: string) => {
    try {
      const res = await fetch('/api/orders/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, ratingTaste: taste, ratingDelivery: delivery, ratingComment: comment }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredMenu = menu.filter(dish => 
    dish.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    dish.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const filteredStore = store.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleTabChange = (tab: 'marketplace' | 'diet-hub' | 'store' | 'orders') => {
    if (tab === 'diet-hub' && !user.agreedToHealthDisclaimer) {
      setShowHealthDisclaimer(true);
    }
    setActiveTab(tab);
    setSearchQuery('');
  };

  const handleDisclaimerAgree = () => {
    setShowHealthDisclaimer(false);
    user.agreedToHealthDisclaimer = true; // Optimistic update
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {showHealthDisclaimer && (
        <HealthDisclaimerPopup user={user} onAgree={handleDisclaimerAgree} />
      )}
      {/* Upper Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-500 text-white rounded-2xl shadow-md">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-xl font-display text-slate-800 tracking-tight">Mother's Food</h2>
              <p className="text-[10px] font-bold text-emerald-600 font-mono tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                USER PORTAL ACTIVE
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Cart Button */}
            <button
              onClick={() => setShowCart(true)}
              className="relative p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 text-slate-700 transition-all cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-bounce">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>

            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-500">Logged in as</p>
              <p className="text-sm font-bold text-slate-800">{user.name}</p>
            </div>

            <button
              onClick={onLogout}
              className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-800 rounded-xl transition-all cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Tabs Sub-Navigation Bar */}
      <div className="bg-white border-b border-slate-100 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-6 overflow-x-auto py-2">
          {[
            { id: 'marketplace', label: '🍲 Mother\'s Kitchen', color: 'text-orange-500' },
            { id: 'diet-hub', label: '✨ AI Diet Hub', color: 'text-violet-500' },
            { id: 'store', label: '🛒 Healthy Groceries', color: 'text-emerald-500' },
            { id: 'orders', label: '📦 Track My Orders', color: 'text-amber-500' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as any)}
              className={`pb-3 pt-2 text-sm font-bold border-b-2 tracking-wide transition-all whitespace-nowrap px-1 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-600 scale-[1.02]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dashboard Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Marketplace Section */}
        {activeTab === 'marketplace' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black text-slate-800 font-display">Homemade Marketplace</h3>
                <p className="text-sm text-slate-500">Fresh dishes prepared by experienced local mothers.</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dishes..."
                    className="w-full sm:w-64 bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-orange-500 shadow-xs"
                  />
                </div>
                <button 
                  onClick={() => setShowCart(true)}
                  className="text-xs bg-orange-50 hover:bg-orange-100 transition-colors border border-orange-100 text-orange-700 py-2 px-3 rounded-xl flex items-center gap-2 text-left cursor-pointer shrink-0"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span className="line-clamp-1">Delivering hot to: <b>{deliveryAddress || 'Select location'}</b></span>
                </button>
              </div>
            </div>

            {loadingMenu ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="w-8 h-8 text-orange-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Loading home-cooked meals...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMenu.map((dish) => (
                  <motion.div
                    key={dish.id}
                    layoutId={`dish-card-${dish.id}`}
                    className={`bg-white rounded-3xl overflow-hidden border transition-all ${
                      dish.isActive 
                        ? 'border-slate-100 shadow-sm hover:shadow-xl hover:translate-y-[-2px]' 
                        : 'border-slate-200 bg-slate-50/50 opacity-60'
                    }`}
                  >
                    <div className="relative h-48 w-full bg-slate-100">
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {!dish.isActive && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-xs">
                          <span className="bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full">
                            Sold Out / Closed
                          </span>
                        </div>
                      )}
                      <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-xs text-orange-600 font-mono text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                        {dish.category}
                      </span>
                    </div>

                    <div className="p-5 space-y-4">
                      <div>
                        <h4 className="font-bold text-lg text-slate-800 font-display line-clamp-1">{dish.name}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2 mt-1 min-h-[32px]">
                          {dish.description}
                        </p>
                      </div>

                      {/* Nutritional details */}
                      <div className="grid grid-cols-4 gap-1.5 py-2 px-3 bg-slate-50 rounded-2xl text-[10px] text-center font-mono font-medium text-slate-500 border border-slate-100">
                        <div>
                          <p className="text-slate-400">Kcal</p>
                          <p className="font-black text-slate-700 text-xs">{dish.calories}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Prot</p>
                          <p className="font-black text-emerald-600 text-xs">{dish.protein}g</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Carb</p>
                          <p className="font-black text-blue-600 text-xs">{dish.carbs}g</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Fat</p>
                          <p className="font-black text-amber-600 text-xs">{dish.fat}g</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xl font-black text-slate-800 font-display">
                          ₹{dish.price.toFixed(2)}
                        </span>
                        <button
                          onClick={() => addToCart({ id: dish.id, name: dish.name, price: dish.price, type: 'dish' })}
                          disabled={!dish.isActive}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            dish.isActive
                              ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-md cursor-pointer hover:shadow-orange-500/10'
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Add to Plate
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI Diet Hub Section */}
        {activeTab === 'diet-hub' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center p-3 bg-violet-100 text-violet-600 rounded-3xl mb-1 shadow-md">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-3xl font-black text-slate-800 font-display tracking-tight">AI Gym Diet Hub</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto leading-normal">
                Tell us your workout goals, and our Gemini-powered system will analyze the active mother menu to build your personalized diet plan!
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  What are your fitness & gym goals?
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={gymGoal}
                    onChange={(e) => setGymGoal(e.target.value)}
                    placeholder="E.g., High protein, muscle building, under 600 calories, or Keto diet..."
                    className="flex-1 px-4 py-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all"
                  />
                  <button
                    onClick={getAiDietSuggestions}
                    disabled={loadingAi || !gymGoal.trim()}
                    className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold rounded-2xl shadow-md transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
                  >
                    {loadingAi ? (
                      <span className="border-2 border-white border-t-transparent animate-spin rounded-full w-4 h-4" />
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Get Suggestion</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Preset Goals Quick Select */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "Lean Muscle Gain (High Protein)",
                  "Fat Loss (Low Calorie / Low Carb)",
                  "Comforting Clean Eating (High Fiber)",
                  "Keto friendly foods"
                ].map((presetGoal) => (
                  <button
                    key={presetGoal}
                    onClick={() => setGymGoal(presetGoal)}
                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-xl text-xs text-slate-600 transition-all cursor-pointer font-medium"
                  >
                    {presetGoal}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Results */}
            <AnimatePresence mode="wait">
              {aiError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="p-4 bg-rose-50 text-rose-600 border border-rose-100 text-xs font-semibold rounded-2xl"
                >
                  {aiError}
                </motion.div>
              )}

              {aiSuggestions && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="space-y-6"
                >
                  <div className="bg-linear-to-r from-violet-500/10 to-indigo-500/10 border border-violet-100 p-6 rounded-3xl space-y-4">
                    <h4 className="font-bold text-lg text-violet-800 flex items-center gap-2 font-display">
                      <Sparkles className="w-5 h-5 text-violet-600" />
                      Gemini NutriCoach Analysis
                    </h4>
                    <p className="text-sm text-slate-700 italic leading-relaxed">
                      "{aiSuggestions.comment}"
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider font-mono">
                      Recommended Homemade Meals
                    </h4>
                    <div className="grid grid-cols-1 gap-4">
                      {aiSuggestions.suggestions.map((sugg: any) => {
                        const matchingDish = menu.find((d) => d.id === sugg.id);
                        if (!matchingDish) return null;
                        return (
                          <div
                            key={sugg.id}
                            className="bg-white border border-slate-100 p-5 rounded-3xl shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="flex items-center space-x-4">
                              <img
                                src={matchingDish.image}
                                alt={matchingDish.name}
                                className="w-20 h-20 object-cover rounded-2xl bg-slate-100 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div>
                                <h5 className="font-bold text-slate-800 font-display text-base">
                                  {matchingDish.name}
                                </h5>
                                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                                  Prot: {matchingDish.protein}g | Carbs: {matchingDish.carbs}g | Calories: {matchingDish.calories} kcal
                                </p>
                                <p className="text-xs text-slate-600 mt-2 italic bg-violet-50/50 p-2 border border-violet-100/30 rounded-xl leading-normal">
                                  <b>Why this fits:</b> {sugg.reason}
                                </p>
                              </div>
                            </div>
                            <div className="flex md:flex-col items-center justify-between md:items-end gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                              <span className="text-lg font-black text-slate-800 font-display">
                                ₹{matchingDish.price.toFixed(2)}
                              </span>
                              <button
                                onClick={() => addToCart({ id: matchingDish.id, name: matchingDish.name, price: matchingDish.price, type: 'dish' })}
                                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                              >
                                Add Plan Meal
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Healthy Store Section */}
        {activeTab === 'store' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black text-slate-800 font-display flex items-center gap-2">
                  <span>Healthy Grocery Essentials</span>
                  <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider font-mono hidden sm:inline-block">
                    10 Min Delivery
                  </span>
                </h3>
                <p className="text-sm text-slate-500">Pick raw organic items to compliment your homemade diet plans.</p>
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search groceries..."
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                />
              </div>
            </div>

            {loadingStore ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Loading store essentials...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredStore.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative aspect-square w-full rounded-xl bg-slate-50 overflow-hidden mb-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                        {item.stock <= 0 && (
                          <div className="absolute inset-0 bg-white/70 flex items-center justify-center font-mono text-xs font-bold text-rose-600 uppercase tracking-wider">
                            Out of stock
                          </div>
                        )}
                        <span className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-xs text-white font-mono text-[9px] px-2 py-0.5 rounded-sm">
                          {item.weight}
                        </span>
                      </div>
                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-sm tracking-wider uppercase font-mono">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-sm text-slate-800 font-display mt-1.5 line-clamp-2 min-h-[40px]">
                        {item.name}
                      </h4>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                      <span className="text-base font-black text-slate-800 font-display">
                        ₹{item.price.toFixed(2)}
                      </span>
                      <button
                        onClick={() => addToCart({ id: item.id, name: item.name, price: item.price, type: 'store' })}
                        disabled={item.stock <= 0}
                        className={`p-2 rounded-lg transition-all ${
                          item.stock > 0
                            ? 'bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white border border-emerald-200 cursor-pointer'
                            : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Orders Tracker Section */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-black text-slate-800 font-display flex items-center gap-2">
                <span>Active Trackers</span>
                <button
                  onClick={fetchOrders}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </h3>
              <p className="text-sm text-slate-500">Track current preparation status and leave reviews.</p>
            </div>

            {loadingOrders ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Loading order records...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-16 bg-white border border-slate-100 rounded-3xl p-6">
                <p className="text-slate-400 font-medium">You haven't placed any orders yet.</p>
                <button
                  onClick={() => setActiveTab('marketplace')}
                  className="mt-4 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all"
                >
                  Order homemade dishes
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs hover:shadow-md transition-all space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-50 pb-4 gap-2">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-800 text-sm">Order #{order.id}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">From: <span className="font-semibold text-slate-700">{order.kitchenName}</span></p>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="text-lg font-black text-slate-800 font-display">
                          ₹{order.total.toFixed(2)}
                        </span>
                        <span
                          className={`px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-full font-mono ${
                            order.status === 'New'
                              ? 'bg-blue-50 text-blue-600 border border-blue-100'
                              : order.status === 'Preparing'
                              ? 'bg-amber-50 text-amber-600 border border-amber-100'
                              : order.status === 'Ready'
                              ? 'bg-purple-50 text-purple-600 border border-purple-100 animate-pulse'
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>

                    {/* Order Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                          Ordered Items
                        </p>
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs font-medium text-slate-700">
                              <span>
                                {item.name} <span className="text-slate-400 font-bold">x {item.quantity}</span>
                              </span>
                              <span className="text-slate-500">₹{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                          Delivery Logistics
                        </p>
                        <p className="text-xs text-slate-600 leading-normal">
                          📍 <b>Address:</b> {order.deliveryAddress}
                        </p>
                        {order.deliveryName && (
                          <p className="text-xs text-slate-600 mt-1">
                            🛵 <b>Rider:</b> {order.deliveryName} (Assigned)
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Rating Logic */}
                    {order.status === 'Completed' && (
                      <div className="border-t border-slate-50 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {order.ratingTaste ? (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Your Ratings:</span>
                            <div className="flex items-center space-x-4">
                              <div className="flex items-center space-x-1">
                                <span className="text-xs font-medium text-slate-500">🍲 Taste:</span>
                                <div className="flex">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-3.5 h-3.5 ${
                                        star <= (order.ratingTaste || 0)
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center space-x-1">
                                <span className="text-xs font-medium text-slate-500">🛵 Rider:</span>
                                <div className="flex">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-3.5 h-3.5 ${
                                        star <= (order.ratingDelivery || 0)
                                          ? 'fill-emerald-400 text-emerald-400'
                                          : 'text-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-xs text-slate-500 font-medium">
                              Your order has arrived! Help other families by leaving separate taste & delivery reviews.
                            </p>
                            <button
                              onClick={() => setSelectedOrderForRating(order)}
                              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition-all cursor-pointer"
                            >
                              Rate Experience
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Shopping Cart Drawer */}
      <AnimatePresence>
        {showCart && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowCart(false)} />
            
            <div className="absolute inset-y-0 right-0 max-w-full flex">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.25 }}
                className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between"
              >
                {/* Header */}
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-lg font-black font-display text-slate-800 flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-orange-500" />
                    My Plate & Basket
                  </h3>
                  <button
                    onClick={() => setShowCart(false)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                </div>

                {/* Items */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <ShoppingCart className="w-12 h-12 text-slate-200 mb-3" />
                      <p className="text-sm text-slate-500 font-bold">Your cart is empty.</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-[200px]">Add dishes or organic groceries to checkout.</p>
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.itemId}
                        className="flex items-center justify-between p-3 border border-slate-100 rounded-2xl bg-slate-50/50"
                      >
                        <div className="flex-1 min-w-0 pr-3">
                          <h5 className="font-bold text-slate-800 text-sm line-clamp-1">{item.name}</h5>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">
                            ₹{item.price.toFixed(2)}
                            <span className="ml-2 text-[10px] bg-slate-200 px-1.5 py-0.5 rounded-sm uppercase text-slate-400">
                              {item.type}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center space-x-2.5 shrink-0">
                          <div className="flex items-center space-x-1.5 bg-white border border-slate-200 rounded-xl px-1.5 py-1">
                            <button
                              onClick={() => updateCartQuantity(item.itemId, -1)}
                              className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-black text-slate-800 font-mono w-4 text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(item.itemId, 1)}
                              className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.itemId)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Checkout Summary */}
                <div className="p-6 border-t border-slate-100 bg-slate-50 space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Delivering To
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="relative flex-1">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-500" />
                        <input
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-orange-500 shadow-xs"
                          placeholder="72 Pine Hill Road, Emerald Greens"
                        />
                        <button
                          onClick={handleLocateMe}
                          disabled={isLocating}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                          title="Use Current Location"
                        >
                          <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-bold text-slate-500">Subtotal</span>
                    <span className="text-xl font-black text-slate-800 font-display">
                      ₹{cartTotal.toFixed(2)}
                    </span>
                  </div>

                  <button
                    onClick={handleCheckout}
                    disabled={cart.length === 0 || checkingOut}
                    className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-slate-200 disabled:to-slate-300 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer pt-4"
                  >
                    {checkingOut ? (
                      <span className="border-2 border-white border-t-transparent animate-spin rounded-full w-5 h-5" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Place Order</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Shared Rating Modal integration */}
      {selectedOrderForRating && (
        <RatingModal
          order={selectedOrderForRating}
          isOpen={!!selectedOrderForRating}
          onClose={() => setSelectedOrderForRating(null)}
          onSubmit={handleRatingSubmit}
        />
      )}
    </div>
  );
}
