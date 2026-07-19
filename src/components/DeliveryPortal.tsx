import { useState, useEffect } from 'react';
import { Truck, MapPin, Navigation, CheckCircle2, RefreshCw, Star } from 'lucide-react';
import { Order } from '../types';

interface DeliveryPortalProps {
  riderName: string;
  onLogout: () => void;
}

export default function DeliveryPortal({ riderName, onLogout }: DeliveryPortalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders?role=delivery');
      if (res.ok) setOrders(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    // 5s polling to watch for ready orders instantly!
    const interval = setInterval(() => {
      fetchOrders();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Claim order for delivery
  const claimOrder = async (id: string) => {
    try {
      const res = await fetch('/api/orders/assign-delivery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, deliveryName: riderName }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Mark package as completed / delivered
  const completeOrder = async (id: string) => {
    try {
      const res = await fetch('/api/orders/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'Completed' }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Available orders for pick up (Status is preparing or ready, and not claimed yet)
  const availablePickups = orders.filter(
    (o) => (o.status === 'Ready' || o.status === 'Preparing') && !o.deliveryName
  );

  // My claimed orders (claimed by me and not delivered yet)
  const myDeliveries = orders.filter(
    (o) => o.deliveryName === riderName && o.status !== 'Completed'
  );

  // My complete history
  const myCompletedHistory = orders.filter(
    (o) => o.deliveryName === riderName && o.status === 'Completed'
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Upper Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-sky-500 text-white rounded-2xl shadow-md">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-xl font-display text-slate-800 tracking-tight">Mother's Fleet</h2>
              <p className="text-[10px] font-bold text-sky-600 font-mono tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-pulse" />
                DELIVERY PORTAL ACTIVE
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-500 font-mono uppercase tracking-wider">Assigned Fleet</p>
              <p className="text-sm font-bold text-slate-800">{riderName}</p>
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

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-black text-slate-800 font-display">Rider Command Center</h3>
            <p className="text-sm text-slate-500">Pick up packages from kitchens and complete hot deliveries.</p>
          </div>
          <button
            onClick={fetchOrders}
            className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl flex items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 text-sky-500 animate-spin mb-2" />
            <p className="text-sm text-slate-400">Loading delivery logistics...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            
            {/* Column 1: Active Pickups & Claimed Orders */}
            <div className="space-y-6">
              <div className="bg-white border border-slate-100 p-6 rounded-3xl space-y-4">
                <h4 className="font-bold text-slate-800 text-base font-display flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  My Active Packages ({myDeliveries.length})
                </h4>
                <p className="text-xs text-slate-400">Claimed orders needing immediate delivery.</p>

                <div className="space-y-4">
                  {myDeliveries.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-2xl p-4">
                      <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-400">No active delivery packages.</p>
                      <p className="text-[10px] text-slate-400 mt-1">Claim a kitchen pickup from the available list.</p>
                    </div>
                  ) : (
                    myDeliveries.map((order) => (
                      <div
                        key={order.id}
                        className="border border-slate-100 rounded-2xl p-4 space-y-3 bg-linear-to-r from-sky-50/25 to-indigo-50/25"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-800 text-sm">Order #{order.id}</span>
                            <p className="text-[10px] text-slate-400 font-mono">From: {order.kitchenName}</p>
                          </div>
                          <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-sm uppercase tracking-wider font-mono ${
                            order.status === 'Ready'
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {order.status === 'Ready' ? 'READY (Go Pick Up!)' : 'PREPARING'}
                          </span>
                        </div>

                        {/* Address and Maps button */}
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <div className="flex items-start gap-2 text-xs text-slate-600">
                            <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-700">Delivery Address:</p>
                              <p className="mt-0.5 text-slate-500 leading-normal">{order.deliveryAddress}</p>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddress)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 shadow-sm transition-all cursor-pointer"
                              id={`navigate-btn-${order.id}`}
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              <span>Navigate (Google Maps)</span>
                            </a>

                            <button
                              onClick={() => completeOrder(order.id)}
                              className="flex-1 py-2.5 px-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 shadow-sm transition-all cursor-pointer"
                              id={`complete-delivery-btn-${order.id}`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Delivered</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Column 2: Available Pickups Board */}
            <div className="space-y-6">
              <div className="bg-white border border-slate-100 p-6 rounded-3xl space-y-4">
                <h4 className="font-bold text-slate-800 text-base font-display">
                  Available Pickups ({availablePickups.length})
                </h4>
                <p className="text-xs text-slate-400">Available orders needing riders to accept and deliver.</p>

                <div className="space-y-4">
                  {availablePickups.length === 0 ? (
                    <div className="text-center py-16 border border-slate-100 rounded-2xl p-4">
                      <Truck className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-400">No pickups available right now.</p>
                      <p className="text-[10px] text-slate-400 mt-1">Check back soon or click refresh.</p>
                    </div>
                  ) : (
                    availablePickups.map((order) => (
                      <div
                        key={order.id}
                        className="border border-slate-100 rounded-2xl p-4 space-y-3 hover:border-slate-200 transition-all shadow-xs"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-800 text-sm">Order #{order.id}</span>
                            <p className="text-xs text-slate-500 mt-0.5 font-medium">From: <span className="font-semibold text-slate-700">{order.kitchenName}</span></p>
                          </div>
                          <span className="text-sm font-black text-slate-800">₹{order.total.toFixed(2)}</span>
                        </div>

                        <div className="text-xs text-slate-500 flex items-start gap-1">
                          📍 <span className="line-clamp-2 leading-normal">{order.deliveryAddress}</span>
                        </div>

                        <button
                          onClick={() => claimOrder(order.id)}
                          className="w-full py-2.5 bg-sky-50 hover:bg-sky-500 hover:text-white border border-sky-200 hover:border-sky-500 text-sky-600 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                          Claim Pickup Package
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Deliveries History & Reviews */}
        {!loading && myCompletedHistory.length > 0 && (
          <div className="bg-white border border-slate-100 p-6 rounded-3xl space-y-4">
            <h4 className="font-bold text-slate-800 text-base font-display">My Completed Delivery Logs</h4>
            <p className="text-xs text-slate-400 mt-1">Real ratings and comment reviews received on your deliveries.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCompletedHistory.map((order) => (
                <div key={order.id} className="border border-slate-50 p-4 rounded-2xl space-y-2.5 bg-slate-50/50">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-800">Order #{order.id}</span>
                    <span className="text-slate-400 font-mono text-[10px]">Delivered Hot</span>
                  </div>

                  {order.ratingDelivery && (
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="text-slate-500 font-medium">Rider Rating:</span>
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
                  )}

                  {order.ratingComment && (
                    <p className="text-xs text-slate-600 italic bg-white p-2 border border-slate-100 rounded-xl leading-normal">
                      "{order.ratingComment}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
