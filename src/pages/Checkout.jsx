import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import {
  ShieldCheck, CreditCard, Smartphone, Building2, Wallet,
  ChevronRight, ArrowLeft, Check, AlertTriangle, Package,
  Banknote, CircleDollarSign, Star, Sparkles, Home, ShoppingBag
} from 'lucide-react';

const DELIVERY_FEE = 30;
const PLATFORM_FEE = 5;

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', sub: 'GPay, PhonePe, Paytm', icon: Smartphone, color: 'from-violet-500 to-purple-600' },
  { id: 'card', label: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay', icon: CreditCard, color: 'from-blue-500 to-cyan-600' },
  { id: 'netbanking', label: 'Net Banking', sub: 'All major banks', icon: Building2, color: 'from-emerald-500 to-teal-600' },
  { id: 'wallet', label: 'Wallet', sub: 'Amazon Pay, Freecharge', icon: Wallet, color: 'from-amber-500 to-orange-600' },
  { id: 'cod', label: 'Cash on Delivery', sub: '₹10 extra charge', icon: Banknote, color: 'from-slate-500 to-slate-700' },
];

export default function Checkout() {
  const navigate = useNavigate();
  const cartItems = useStore(s => s.cartItems);
  const cartTotal = useStore(s => s.cartTotal());
  const selectedShop = useStore(s => s.selectedShop);
  const clearCart = useStore(s => s.clearCart);

  // Step: 'confirm' | 'payment' | 'animation' | 'success'
  const [step, setStep] = useState('confirm');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [orderId, setOrderId] = useState('');

  // Snapshot order details before cart is cleared
  const [orderSnapshot, setOrderSnapshot] = useState(null);

  // Validated ready items only (defensive)
  const readyItems = useMemo(() =>
    cartItems.filter(i => i.confirmed && i.status !== 'not_found' && i.status !== 'out_of_stock'),
    [cartItems]
  );

  const adjustedItems = useMemo(() =>
    readyItems.filter(i => i.requestedQty !== i.addedQty),
    [readyItems]
  );

  const grandTotal = cartTotal + DELIVERY_FEE + PLATFORM_FEE;

  // Guard: redirect back if cart has unresolved items or is empty
  useEffect(() => {
    if (cartItems.length === 0 && step !== 'success' && step !== 'animation') {
      navigate('/cart', { replace: true });
      return;
    }
    const hasUnresolved = cartItems.some(i => !i.confirmed || i.status === 'not_found' || i.status === 'out_of_stock');
    if (hasUnresolved && step === 'confirm') {
      navigate('/cart', { replace: true });
    }
  }, []);

  const handleConfirm = () => setStep('payment');

  const handlePay = () => {
    if (!selectedPayment) return;
    setProcessing(true);

    // Snapshot order details now (before cart gets cleared later)
    setOrderSnapshot({
      itemCount: readyItems.length,
      grandTotal,
      shopName: selectedShop?.name || 'Store',
      items: [...readyItems],
    });

    // Simulate payment processing
    setTimeout(() => {
      setProcessing(false);
      setOrderId('LS-' + Date.now().toString(36).toUpperCase());
      setStep('animation');
    }, 1800);
  };

  const handleAnimationDone = () => {
    clearCart();
    setStep('success');
  };

  const handleGoHome = () => navigate('/');

  /* ────────── RENDERS ────────── */

  if (step === 'confirm') {
    return (
      <ConfirmStep
        items={readyItems}
        adjustedItems={adjustedItems}
        cartTotal={cartTotal}
        grandTotal={grandTotal}
        shopName={selectedShop?.name}
        onConfirm={handleConfirm}
        onBack={() => navigate('/cart')}
      />
    );
  }

  if (step === 'payment') {
    return (
      <PaymentStep
        grandTotal={grandTotal}
        selectedPayment={selectedPayment}
        processing={processing}
        onSelect={setSelectedPayment}
        onPay={handlePay}
        onBack={() => setStep('confirm')}
      />
    );
  }

  if (step === 'animation') {
    return (
      <BoxAnimation
        items={orderSnapshot?.items || readyItems}
        onDone={handleAnimationDone}
      />
    );
  }

  if (step === 'success') {
    return (
      <SuccessStep
        orderId={orderId}
        grandTotal={orderSnapshot?.grandTotal || grandTotal}
        itemCount={orderSnapshot?.itemCount || 0}
        shopName={orderSnapshot?.shopName || selectedShop?.name}
        onGoHome={handleGoHome}
      />
    );
  }

  return null;
}

/* ════════════════════════════════════════════
   STEP 1: CONFIRMATION
   ════════════════════════════════════════════ */
function ConfirmStep({ items, adjustedItems, cartTotal, grandTotal, shopName, onConfirm, onBack }) {
  return (
    <div className="pb-32 animate-in fade-in slide-in-from-right-4 duration-500">
      {/* Header */}
      <div className="mb-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-3 transition-colors">
          <ArrowLeft size={16} /> Back to Cart
        </button>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="text-primary-600" size={24} />
          Confirm Order
        </h1>
        <p className="text-sm text-slate-500 mt-1">Review your final order before payment</p>
      </div>

      {/* Adjusted items warning */}
      {adjustedItems.length > 0 && (
        <div className="mb-5 bg-amber-50 rounded-2xl border border-amber-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-amber-600" />
            <span className="text-sm font-bold text-amber-900">Quantity adjusted for {adjustedItems.length} item(s)</span>
          </div>
          <div className="space-y-2">
            {adjustedItems.map(item => (
              <div key={item.id} className="flex items-center justify-between text-xs bg-white rounded-lg px-3 py-2 border border-amber-100">
                <span className="font-medium text-slate-700 truncate mr-2">{item.item?.name || item.originalName}</span>
                <span className="flex-shrink-0">
                  <span className="line-through text-slate-400 mr-1">{item.requestedQty}</span>
                  <span className="font-bold text-amber-700">→ {item.addedQty}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items list */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden mb-5">
        <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Final Items ({items.length})</h3>
          <span className="text-xs text-slate-500">from {shopName}</span>
        </div>
        <div className="divide-y divide-slate-50 max-h-[40vh] overflow-y-auto">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center px-4 py-3 gap-3" style={{ animationDelay: `${idx * 40}ms` }}>
              <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-200 flex items-center justify-center flex-shrink-0 text-primary-700 font-bold text-xs">
                {item.item?.name?.[0] || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-slate-800 truncate">{item.item?.name || item.originalName}</h4>
                <span className="text-xs text-slate-500">Qty: {item.addedQty} × ₹{item.pricePerUnit}</span>
              </div>
              <span className="text-sm font-bold text-slate-900">₹{item.addedQty * item.pricePerUnit}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bill */}
      <BillCard cartTotal={cartTotal} grandTotal={grandTotal} />

      {/* Confirm button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-xl p-4 z-40">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={onConfirm}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-900/10 active:scale-[0.98]"
          >
            Confirm & Proceed to Pay <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   STEP 2: PAYMENT
   ════════════════════════════════════════════ */
function PaymentStep({ grandTotal, selectedPayment, processing, onSelect, onPay, onBack }) {
  return (
    <div className="pb-32 animate-in fade-in slide-in-from-right-4 duration-500">
      {/* Header */}
      <div className="mb-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-3 transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="text-primary-600" size={24} />
          Payment
        </h1>
        <p className="text-sm text-slate-500 mt-1">Choose a payment method</p>
      </div>

      {/* Amount card */}
      <div className="mb-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-2xl shadow-slate-900/30">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-medium">Total Amount</span>
            <div className="text-3xl font-black mt-1">₹{grandTotal}</div>
          </div>
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur">
            <CircleDollarSign size={28} className="text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Payment methods */}
      <div className="space-y-3 mb-6">
        {PAYMENT_METHODS.map(method => {
          const Icon = method.icon;
          const isSelected = selectedPayment === method.id;
          return (
            <button
              key={method.id}
              onClick={() => onSelect(method.id)}
              className={`w-full text-left rounded-2xl border-2 p-4 transition-all duration-200 group ${
                isSelected
                  ? 'border-primary-500 bg-primary-50/50 shadow-lg shadow-primary-500/10'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${method.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <Icon size={22} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-slate-900">{method.label}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{method.sub}</p>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                  isSelected ? 'border-primary-500 bg-primary-500' : 'border-slate-300'
                }`}>
                  {isSelected && <Check size={14} className="text-white" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pay button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-xl p-4 z-40">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={onPay}
            disabled={!selectedPayment || processing}
            className={`w-full font-bold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl active:scale-[0.98] ${
              !selectedPayment
                ? 'bg-slate-300 text-slate-500 shadow-none cursor-not-allowed'
                : processing
                  ? 'bg-primary-400 text-white cursor-wait'
                  : 'bg-primary-600 hover:bg-primary-700 text-white shadow-primary-600/20'
            }`}
          >
            {processing ? (
              <>
                <span className="checkout-spinner" />
                Processing Payment...
              </>
            ) : (
              <>Pay ₹{grandTotal} <ChevronRight size={18} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   STEP 3: BOX ANIMATION
   ════════════════════════════════════════════ */
function BoxAnimation({ items, onDone }) {
  const [phase, setPhase] = useState('dropping');   // 'dropping' | 'closing' | 'sealed'
  const [droppedCount, setDroppedCount] = useState(0);
  const containerRef = useRef(null);

  // Stagger item drops
  useEffect(() => {
    if (phase !== 'dropping') return;

    const totalItems = items.length;
    const dropDelay = Math.max(120, 600 / totalItems); // Faster for more items

    const timers = items.map((_, i) =>
      setTimeout(() => setDroppedCount(i + 1), (i + 1) * dropDelay)
    );

    // After all items dropped, start closing
    const closeTimer = setTimeout(() => {
      setPhase('closing');
    }, (totalItems + 1) * dropDelay + 300);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(closeTimer);
    };
  }, [phase, items.length]);

  // After closing, show sealed
  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = setTimeout(() => setPhase('sealed'), 800);
    return () => clearTimeout(timer);
  }, [phase]);

  // After sealed, proceed to success
  useEffect(() => {
    if (phase !== 'sealed') return;
    const timer = setTimeout(onDone, 1200);
    return () => clearTimeout(timer);
  }, [phase, onDone]);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-slate-100 to-slate-200 flex flex-col items-center justify-center overflow-hidden">
      {/* Floating items dropping */}
      <div className="relative w-64 h-[55vh] flex flex-col items-center justify-end" ref={containerRef}>
        {/* Dropped items */}
        <div className="absolute top-0 left-0 right-0 flex flex-col items-center">
          {items.map((item, i) => (
            <div
              key={item.id}
              className={`checkout-drop-item ${i < droppedCount ? 'dropped' : ''}`}
              style={{
                animationDelay: `${i * Math.max(120, 600 / items.length)}ms`,
                zIndex: items.length - i,
              }}
            >
              <div className="bg-white rounded-xl shadow-lg px-4 py-2.5 border border-slate-200 flex items-center gap-2 min-w-[200px] max-w-[260px]">
                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <Package size={14} className="text-primary-600" />
                </div>
                <span className="text-xs font-semibold text-slate-800 truncate">{item.item?.name || item.originalName}</span>
                <span className="text-[10px] text-slate-400 flex-shrink-0 ml-auto">×{item.addedQty}</span>
              </div>
            </div>
          ))}
        </div>

        {/* The Box */}
        <div className={`checkout-box ${phase}`}>
          {/* Box body */}
          <div className="checkout-box-body">
            <div className="checkout-box-face-front"></div>
            <div className="checkout-box-face-left"></div>
            <div className="checkout-box-face-right"></div>
          </div>
          {/* Box flap / lid */}
          <div className="checkout-box-lid">
            <div className="checkout-box-flap-back"></div>
            <div className="checkout-box-flap-front"></div>
          </div>
          {/* Tape */}
          {(phase === 'closing' || phase === 'sealed') && (
            <div className="checkout-tape" />
          )}
        </div>
      </div>

      {/* Status text */}
      <div className="mt-8 text-center">
        <p className="text-lg font-bold text-slate-800">
          {phase === 'dropping' && `Packing your items... (${droppedCount}/${items.length})`}
          {phase === 'closing' && 'Sealing your package...'}
          {phase === 'sealed' && '✨ All packed up!'}
        </p>
        <p className="text-sm text-slate-500 mt-1">
          {phase === 'dropping' && 'Each item is being carefully placed'}
          {phase === 'closing' && 'Almost there!'}
          {phase === 'sealed' && 'Your order is ready for delivery'}
        </p>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   STEP 4: SUCCESS
   ════════════════════════════════════════════ */
function SuccessStep({ orderId, grandTotal, itemCount, shopName, onGoHome }) {
  const [showContent, setShowContent] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-emerald-50 via-white to-primary-50 flex flex-col items-center justify-center px-6">
      {/* Animated checkmark */}
      <div className={`transition-all duration-700 ${showContent ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}>
        <div className="relative">
          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary-500 to-emerald-500 flex items-center justify-center shadow-2xl shadow-primary-500/30">
            <Check size={56} className="text-white" strokeWidth={3} />
          </div>
          {/* Sparkle decorations */}
          <Sparkles className="absolute -top-3 -right-3 text-amber-400 animate-pulse" size={24} />
          <Star className="absolute -bottom-2 -left-4 text-primary-400 animate-pulse" style={{ animationDelay: '0.3s' }} size={18} />
          <Sparkles className="absolute top-1 -left-6 text-emerald-400 animate-pulse" style={{ animationDelay: '0.6s' }} size={16} />
        </div>
      </div>

      <div className={`mt-8 text-center transition-all duration-700 delay-300 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h1 className="text-3xl font-black text-slate-900 mb-2">Order Placed!</h1>
        <p className="text-slate-500 max-w-xs mx-auto">Your order will be packed within 20-25 mins and after that we will notify you.</p>
      </div>

      {/* Order card */}
      <div className={`mt-8 w-full max-w-sm transition-all duration-700 delay-500 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6">
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-medium">Order ID</span>
            <span className="text-sm font-black text-primary-700 bg-primary-50 px-3 py-1 rounded-lg">{orderId}</span>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Items</span>
              <span className="font-semibold text-slate-800">{itemCount} items</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">From</span>
              <span className="font-semibold text-slate-800">{shopName}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-100">
              <span className="font-bold text-slate-800">Total Paid</span>
              <span className="font-black text-lg text-primary-700">₹{grandTotal}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className={`mt-8 w-full max-w-sm space-y-3 transition-all duration-700 delay-700 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <button
          onClick={onGoHome}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-slate-900/10 transition-all active:scale-[0.98]"
        >
          <Home size={18} /> Back to Home
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   SHARED: Bill Card
   ════════════════════════════════════════════ */
function BillCard({ cartTotal, grandTotal }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-6">
      <h3 className="font-bold text-slate-800 mb-4 flex items-center">
        <Wallet size={18} className="mr-2 text-primary-500" /> Bill Summary
      </h3>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Item Total</span>
          <span className="font-medium">₹{cartTotal}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Delivery Fee</span>
          <span className="font-medium">₹{DELIVERY_FEE}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Platform Fee</span>
          <span className="font-medium">₹{PLATFORM_FEE}</span>
        </div>
        <div className="pt-3 border-t border-slate-100 flex justify-between items-center bg-primary-50 -mx-5 px-5 py-3 -mb-5 rounded-b-3xl">
          <span className="font-bold text-slate-800">Grand Total</span>
          <span className="font-black text-lg text-primary-700">₹{grandTotal}</span>
        </div>
      </div>
    </div>
  );
}
