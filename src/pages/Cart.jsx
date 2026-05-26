import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import ItemCard from '../components/ItemCard';
import CheckOtherStoresModal from '../components/CheckOtherStoresModal';
import { ShoppingBag, ArrowRight, Wallet, ReceiptText, AlertTriangle, Trash2, Store } from 'lucide-react';

export default function Cart() {
  const navigate = useNavigate();
  const cartItems = useStore((state) => state.cartItems);
  const cartTotal = useStore((state) => state.cartTotal());
  const selectedShop = useStore((state) => state.selectedShop);
  const removeAllNotFound = useStore((state) => state.removeAllNotFound);
  
  const [showStoreModal, setShowStoreModal] = useState(false);

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center animate-in fade-in zoom-in-95 duration-500">
        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
          <ShoppingBag className="text-slate-300 w-12 h-12" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Your cart is empty</h2>
        <p className="text-slate-500 mb-8 max-w-sm">Looks like you haven't added anything to your cart yet.</p>
        <Link 
          to={selectedShop ? `/shop/${selectedShop.id}` : '/'}
          className="bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 px-8 rounded-full transition-all hover-lift shadow-lg shadow-primary-600/20"
        >
          {selectedShop ? 'Start Shopping' : 'Find a Shop'}
        </Link>
      </div>
    );
  }

  const notFoundItems = cartItems.filter(i => i.status === 'not_found');
  const unconfirmedItems = cartItems.filter(i => !i.confirmed || i.status === 'not_found' || i.status === 'out_of_stock');
  const readyItems = cartItems.filter(i => i.confirmed && i.status !== 'not_found' && i.status !== 'out_of_stock');
  const hasUnconfirmed = unconfirmedItems.length > 0;
  const hasNotFound = notFoundItems.length > 0;

  return (
    <div className="pb-32 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 leading-tight">Review Cart</h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center">
            <ReceiptText size={14} className="mr-1" />
            {cartItems.length} items from {selectedShop?.name || 'Store'}
          </p>
        </div>
        <button 
          onClick={() => navigate(selectedShop ? `/shop/${selectedShop.id}` : '/')}
          className="text-sm font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-full"
        >
          + Add more
        </button>
      </div>

      {hasUnconfirmed && (
        <div className="mb-6 bg-amber-50 rounded-2xl border border-amber-200 p-4">
          <div className="flex items-center gap-2 mb-3">
             <AlertTriangle className="text-amber-600" size={20} />
             <h3 className="font-bold text-amber-900">Needs your attention</h3>
          </div>
          <p className="text-sm text-amber-800 mb-4">Some items from your list are out of stock or have limited availability. Please review them.</p>
          
          <div className="bg-white rounded-xl border border-amber-100 overflow-hidden shadow-sm">
            <div className="divide-y divide-amber-50">
              {unconfirmedItems.map((cartItem) => (
                <ItemCard 
                  key={cartItem.id} 
                  cartItem={cartItem} 
                />
              ))}
            </div>
          </div>

          {/* ── Action buttons for not_found items ── */}
          {hasNotFound && (
            <div className="mt-4 space-y-2.5">
              <button
                onClick={removeAllNotFound}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-rose-200 bg-rose-50 text-rose-700 font-semibold text-sm hover:bg-rose-100 hover:border-rose-300 transition-all active:scale-[0.98]"
              >
                <Trash2 size={16} />
                Remove All Unavailable Items ({notFoundItems.length})
              </button>
              <button
                onClick={() => setShowStoreModal(true)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-semibold text-sm shadow-lg shadow-primary-600/20 hover:shadow-xl hover:shadow-primary-600/30 transition-all active:scale-[0.98]"
              >
                <Store size={16} />
                Check Other Stores
              </button>
            </div>
          )}
        </div>
      )}

      {readyItems.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden mb-6">
          <div className="p-4 border-b border-slate-50 bg-slate-50/50">
            <h3 className="font-bold text-slate-800 text-sm">Ready items ({readyItems.length})</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {readyItems.map((cartItem) => (
              <ItemCard 
                key={cartItem.id} 
                cartItem={cartItem} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Bill Details */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-6 opacity-90">
        <h3 className="font-bold text-slate-800 mb-4 flex items-center">
          <Wallet size={18} className="mr-2 text-primary-500" /> Bill Details
        </h3>
        
        <div className="space-y-3 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Item Total</span>
            <span className="font-medium">₹{cartTotal}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Delivery Fee</span>
            <span className="font-medium">₹30</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Platform Fee</span>
            <span className="font-medium">₹5</span>
          </div>
          
          <div className="pt-3 border-t border-slate-100 flex justify-between items-center bg-primary-50 -mx-5 px-5 py-3 -mb-5 rounded-b-3xl">
            <span className="font-bold text-slate-800">To Pay</span>
            <span className="font-black text-lg text-primary-700">₹{cartTotal + 35}</span>
          </div>
        </div>
      </div>

      {/* Sticky Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-xl p-4 md:p-6 z-40 transform translate-y-0 transition-transform duration-300">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total</span>
            <span className="text-xl font-black text-slate-900">₹{cartTotal + 35}</span>
          </div>
          <button 
            disabled={hasUnconfirmed}
            onClick={() => !hasUnconfirmed && navigate('/checkout')}
            className={`flex-1 font-bold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl active:scale-[0.98] ${
              hasUnconfirmed 
                ? 'bg-slate-300 text-slate-500 shadow-none cursor-not-allowed' 
                : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/10 hover-lift'
            }`}
          >
            {hasUnconfirmed ? 'Review Items to Continue' : 'Proceed to Checkout'} {!hasUnconfirmed && <ArrowRight size={18} />}
          </button>
        </div>
      </div>

      {/* Check Other Stores Modal */}
      <CheckOtherStoresModal
        isOpen={showStoreModal}
        onClose={() => setShowStoreModal(false)}
      />
    </div>
  );
}
