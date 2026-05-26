import { Minus, Plus } from 'lucide-react';

export default function QuantityControl({ quantity, onIncrease, onDecrease, onRemove, size = 'md' }) {
  const isSmall = size === 'sm';
  const btnClass = `flex items-center justify-center text-primary-600 hover:bg-primary-100 transition-colors ${
    isSmall ? 'w-8 h-8 rounded-md' : 'w-10 h-10 rounded-lg'
  }`;

  if (quantity === 0) {
    return (
      <button 
        onClick={onIncrease}
        className={`bg-primary-50 text-primary-600 font-bold border border-primary-200 hover:bg-primary-100 transition-colors ${
          isSmall ? 'px-3 py-1.5 text-xs rounded-md' : 'px-4 py-2 text-sm rounded-lg w-full'
        }`}
      >
        ADD
      </button>
    );
  }

  return (
    <div className={`flex items-center justify-between bg-primary-50 border border-primary-200 shadow-sm ${
      isSmall ? 'rounded-md' : 'rounded-lg w-full max-w-[120px]'
    }`}>
      <button onClick={onDecrease} className={btnClass} aria-label="Decrease quantity">
        <Minus size={isSmall ? 16 : 18} />
      </button>
      <span className={`font-bold text-slate-800 ${isSmall ? 'text-sm w-6' : 'text-base w-8'} text-center`}>
        {quantity}
      </span>
      <button onClick={onIncrease} className={btnClass} aria-label="Increase quantity">
        <Plus size={isSmall ? 16 : 18} />
      </button>
    </div>
  );
}
