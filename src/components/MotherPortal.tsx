import React, { useState, useEffect } from 'react';
import { ChefHat, ListCollapse, Plus, PlusCircle, RefreshCw, Star, ToggleLeft, ToggleRight } from 'lucide-react';
import { MenuItem, Order } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface MotherPortalProps {
  onLogout: () => void;
}

export default function MotherPortal({ onLogout }: MotherPortalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'menu'>('orders');

  // State
  const [orders, setOrders] = useState<Order[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(true);

  // New Dish Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishCategory, setDishCategory] = useState<'meal' | 'snack' | 'drink' | 'dessert'>('meal');
  const [dishCalories, setDishCalories] = useState('350');
  const [dishProtein, setDishProtein] = useState('15');
  const [dishCarbs, setDishCarbs] = useState('30');
  const [dishFat, setDishFat] = useState('10');
  const [dishImage, setDishImage] = useState('');
  const [addingDish, setAddingDish] = useState(false);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders?role=mother');
      if (res.ok) setOrders(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrders(false);
    }
  };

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

  useEffect(() => {
    fetchOrders();
    fetchMenu();

    // Set up 5s polling for new real-time orders!
    const interval = setInterval(() => {
      fetchOrders();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Update order status (New -> Preparing -> Ready)
  const updateOrderStatus = async (id: string, nextStatus: 'Preparing' | 'Ready') => {
    try {
      const res = await fetch('/api/orders/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle dish active/inactive
  const handleToggleDish = async (id: string) => {
    try {
      const res = await fetch('/api/menu/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        fetchMenu();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add new homemade dish to marketplace
  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName || !dishPrice) return;
    setAddingDish(true);
    try {
      const res = await fetch('/api/menu/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dishName,
          description: dishDesc,
          price: dishPrice,
          category: dishCategory,
          calories: dishCalories,
          protein: dishProtein,
          carbs: dishCarbs,
          fat: dishFat,
          image: dishImage,
        }),
      });

      if (res.ok) {
        setDishName('');
        setDishDesc('');
        setDishPrice('');
        setDishImage('');
        setShowAddForm(false);
        fetchMenu();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingDish(false);
    }
  };

  // Columns for Order Manager Kanban
  const newOrders = orders.filter((o) => o.status === 'New');
  const preparingOrders = orders.filter((o) => o.status === 'Preparing');
  const readyOrders = orders.filter((o) => o.status === 'Ready');
  const completedOrders = orders.filter((o) => o.status === 'Completed');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Upper Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-500 text-white rounded-2xl shadow-md">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-xl font-display text-slate-800 tracking-tight">Mother's Kitchen</h2>
              <p className="text-[10px] font-bold text-orange-600 font-mono tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                MOM PORTAL ACTIVE
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-500 font-mono uppercase tracking-wider">Kitchen Admin</p>
              <p className="text-sm font-bold text-slate-800">Mother Mary</p>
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

      {/* Tabs bar */}
      <div className="bg-white border-b border-slate-100 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-6 py-2">
          {[
            { id: 'orders', label: `📦 Order Manager (${orders.filter(o => o.status !== 'Completed').length})` },
            { id: 'menu', label: `🍲 Menu Toggles & Dishes (${menu.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 pt-2 text-sm font-bold border-b-2 tracking-wide transition-all px-1 cursor-pointer ${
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

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Order Manager Kanban board */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-slate-800 font-display">Real-Time Kitchen Feed</h3>
                <p className="text-sm text-slate-500">Orders placed by hungry buyers show up instantly here.</p>
              </div>
              <button
                onClick={fetchOrders}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl flex items-center space-x-2 hover:bg-slate-50 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Refresh Feed</span>
              </button>
            </div>

            {loadingOrders ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="w-8 h-8 text-orange-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Synchronizing order logs...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Column: New */}
                <div className="bg-slate-100/60 border border-slate-200/50 p-4 rounded-3xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 px-1">
                    <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2 font-display">
                      <span className="w-2 h-2 bg-blue-500 rounded-full" />
                      New Requests ({newOrders.length})
                    </h4>
                  </div>
                  
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {newOrders.length === 0 ? (
                      <p className="text-center py-10 text-xs font-medium text-slate-400">No new orders yet.</p>
                    ) : (
                      newOrders.map((order) => (
                        <div key={order.id} className="bg-white border border-slate-100 p-4 rounded-2xl shadow-xs space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 text-xs">#{order.id}</span>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                Ordered {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <span className="text-sm font-black text-slate-800">₹{order.total.toFixed(2)}</span>
                          </div>

                          <div className="space-y-1 py-1.5 border-y border-dashed border-slate-100">
                            {order.items.map((item, idx) => (
                              <p key={idx} className="text-xs font-semibold text-slate-600">
                                {item.name} <span className="text-slate-400">x{item.quantity}</span>
                              </p>
                            ))}
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-start gap-1">
                            📍 <span className="line-clamp-1">{order.deliveryAddress}</span>
                          </div>

                          <button
                            onClick={() => updateOrderStatus(order.id, 'Preparing')}
                            className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                          >
                            Accept & Prepare
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Column: Preparing */}
                <div className="bg-slate-100/60 border border-slate-200/50 p-4 rounded-3xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 px-1">
                    <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2 font-display">
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping" />
                      Preparing Now ({preparingOrders.length})
                    </h4>
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {preparingOrders.length === 0 ? (
                      <p className="text-center py-10 text-xs font-medium text-slate-400">No active cookings.</p>
                    ) : (
                      preparingOrders.map((order) => (
                        <div key={order.id} className="bg-white border border-slate-100 p-4 rounded-2xl shadow-xs space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 text-xs">#{order.id}</span>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                Sautéing & Baking...
                              </p>
                            </div>
                            <span className="text-sm font-black text-slate-800">₹{order.total.toFixed(2)}</span>
                          </div>

                          <div className="space-y-1 py-1.5 border-y border-dashed border-slate-100">
                            {order.items.map((item, idx) => (
                              <p key={idx} className="text-xs font-semibold text-slate-600">
                                {item.name} <span className="text-slate-400">x{item.quantity}</span>
                              </p>
                            ))}
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-start gap-1">
                            📍 <span className="line-clamp-1">{order.deliveryAddress}</span>
                          </div>

                          <button
                            onClick={() => updateOrderStatus(order.id, 'Ready')}
                            className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                          >
                            Mark Ready for Fleet
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Column: Ready / Sent */}
                <div className="bg-slate-100/60 border border-slate-200/50 p-4 rounded-3xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 px-1">
                    <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2 font-display">
                      <span className="w-2 h-2 bg-purple-500 rounded-full" />
                      Out for Delivery ({readyOrders.length})
                    </h4>
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {readyOrders.length === 0 ? (
                      <p className="text-center py-10 text-xs font-medium text-slate-400">No pending pickups.</p>
                    ) : (
                      readyOrders.map((order) => (
                        <div key={order.id} className="bg-white border border-slate-100 p-4 rounded-2xl shadow-xs space-y-2.5">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 text-xs">#{order.id}</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {order.deliveryName ? `🛵 Rider: ${order.deliveryName}` : '🔍 Awaiting rider claim'}
                              </p>
                            </div>
                            <span className="text-sm font-black text-slate-800">₹{order.total.toFixed(2)}</span>
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-start gap-1 pt-1 border-t border-slate-50">
                            📍 <span className="line-clamp-1">{order.deliveryAddress}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* Historical feedback sub-section */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl space-y-4">
              <h4 className="font-bold text-slate-800 text-base font-display">Completed Deliveries & Reviews</h4>
              <p className="text-xs text-slate-400 mt-1">Real reviews submitted separately for Taste & Delivery by users.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedOrders.map((o) => (
                  <div key={o.id} className="border border-slate-50 p-4 rounded-2xl space-y-2.5 bg-slate-50/50">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800">Order #{o.id}</span>
                      <span className="text-slate-400 font-mono text-[10px]">{new Date(o.timestamp).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center space-x-6 text-xs bg-white p-2 border border-slate-100 rounded-xl">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-500">Taste:</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} className={`w-3 h-3 ${s <= (o.ratingTaste || 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-500">Delivery:</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} className={`w-3 h-3 ${s <= (o.ratingDelivery || 0) ? 'fill-emerald-400 text-emerald-400' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      </div>
                    </div>

                    {o.ratingComment && (
                      <p className="text-xs text-slate-600 italic bg-white p-2 border border-slate-100 rounded-xl leading-normal">
                        "{o.ratingComment}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Menu Toggles & Dishes Portal */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black text-slate-800 font-display">Manage Marketplace Dishes</h3>
                <p className="text-sm text-slate-500">Turn dishes on/off instantly or add a newly created home-cooked meal.</p>
              </div>

              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl flex items-center space-x-2 shadow-md transition-all cursor-pointer shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{showAddForm ? 'Close Editor' : 'Create New Dish'}</span>
              </button>
            </div>

            {/* Add Dish Form */}
            <AnimatePresence>
              {showAddForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden bg-white border border-orange-100 rounded-3xl shadow-md p-6 space-y-4"
                >
                  <h4 className="font-bold text-slate-800 text-base font-display">Create Brand-New Homestyle Dish</h4>
                  
                  <form onSubmit={handleAddDish} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Dish Name</label>
                      <input
                        type="text"
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        placeholder="Mom's Chicken Biryani"
                        required
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Price (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={dishPrice}
                        onChange={(e) => setDishPrice(e.target.value)}
                        placeholder="12.99"
                        required
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Category</label>
                      <select
                        value={dishCategory}
                        onChange={(e) => setDishCategory(e.target.value as any)}
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="meal">Meal</option>
                        <option value="snack">Snack</option>
                        <option value="drink">Drink</option>
                        <option value="dessert">Dessert</option>
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Description</label>
                      <input
                        type="text"
                        value={dishDesc}
                        onChange={(e) => setDishDesc(e.target.value)}
                        placeholder="Traditional hand-ground spices, basmati rice, tender chicken marinated overnight..."
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Dish Image URL</label>
                      <input
                        type="url"
                        value={dishImage}
                        onChange={(e) => setDishImage(e.target.value)}
                        placeholder="https://images.unsplash.com/photo-..."
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Calories (kcal)</label>
                      <input
                        type="number"
                        value={dishCalories}
                        onChange={(e) => setDishCalories(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Protein (g)</label>
                      <input
                        type="number"
                        value={dishProtein}
                        onChange={(e) => setDishProtein(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Carbs (g)</label>
                      <input
                        type="number"
                        value={dishCarbs}
                        onChange={(e) => setDishCarbs(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="md:col-span-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={addingDish}
                        className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                      >
                        {addingDish ? 'Saving to Database...' : 'Register Dish'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {loadingMenu ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="w-8 h-8 text-orange-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Fetching dishes catalog...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {menu.map((dish) => (
                  <div
                    key={dish.id}
                    className="bg-white border border-slate-100 p-4 rounded-3xl flex items-center justify-between shadow-xs hover:shadow-md transition-all gap-4"
                  >
                    <div className="flex items-center space-x-4">
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="w-16 h-16 object-cover rounded-2xl bg-slate-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4 className="font-bold text-slate-800 font-display text-sm">{dish.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5 font-mono">
                          Price: ₹{dish.price.toFixed(2)} | Protein: {dish.protein}g | Kcal: {dish.calories}
                        </p>
                        <span className={`inline-block mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded-xs uppercase tracking-wider font-mono ${
                          dish.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                        }`}>
                          {dish.isActive ? 'Active on Marketplace' : 'Invisible to Buyers'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleDish(dish.id)}
                      className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title={dish.isActive ? "Set Sold Out" : "Set Available"}
                    >
                      {dish.isActive ? (
                        <ToggleRight className="w-10 h-10 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="w-10 h-10 text-slate-300" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
