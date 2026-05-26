import QuantityControl from './QuantityControl';
import useStore from '../store/useStore';
import { AlertCircle, XCircle, Check, Trash2 } from 'lucide-react';

export default function ItemCard({ cartItem = null, item = null, quantity = 0, onRemove = null }) {
  const addItemToCart = useStore((state) => state.addItemToCart);
  const updateCartItemQuantity = useStore((state) => state.updateCartItemQuantity);
  const removeCartItem = useStore((state) => state.removeCartItem);
  const confirmCartItem = useStore((state) => state.confirmCartItem);

  const isCart = !!cartItem;
  
  // If it's cart view
  if (isCart) {
    const { id, status, confirmed, requestedQty, availableQty, addedQty, originalName, pricePerUnit } = cartItem;
    const matchedItem = cartItem.item;

    if (status === 'not_found') {
      return (
        <div className="flex bg-rose-50 items-center p-4 border-b border-slate-100">
          <div className="w-16 h-16 rounded-xl bg-white flex-shrink-0 flex items-center justify-center p-2 border border-rose-200">
            <XCircle className="text-rose-400" size={24} />
          </div>
          <div className="ml-4 flex-1">
            <h4 className="text-sm font-bold text-slate-800 line-clamp-2 leading-tight">"{originalName}"</h4>
            <p className="text-xs font-semibold text-rose-600 mt-1 flex items-center">
              Item not found in store
            </p>
          </div>
          <button onClick={() => removeCartItem(id)} className="ml-4 p-2 text-slate-400 hover:text-rose-500 transition-colors">
            <Trash2 size={18} />
          </button>
        </div>
      );
    }

    if (status === 'out_of_stock') {
      return (
        <div className="flex bg-orange-50 items-center p-4 border-b border-slate-100">
          <div className="w-16 h-16 rounded-xl bg-white flex-shrink-0 flex items-center justify-center p-2 border border-orange-200 opacity-50">
            <span className="text-xl font-bold opacity-30 select-none">{matchedItem.name.charAt(0)}</span>
          </div>
          <div className="ml-4 flex-1">
            <h4 className="text-sm font-bold text-slate-800 line-clamp-2 leading-tight">{matchedItem.name}</h4>
            <p className="text-xs font-semibold text-orange-600 mt-1 flex items-center">
              Out of stock (Requested {requestedQty})
            </p>
          </div>
          <button onClick={() => removeCartItem(id)} className="ml-4 p-2 text-slate-400 hover:text-rose-500 transition-colors">
            <Trash2 size={18} />
          </button>
        </div>
      );
    }

    // Default or limited
    const needsConfirmation = !confirmed && status === 'limited';

    return (
      <div className={`p-4 border-b border-slate-100 transition-colors ${needsConfirmation ? 'bg-amber-50 border-amber-200' : 'bg-white hover:bg-slate-50'}`}>
        <div className="flex items-center">
          <div className="w-16 h-16 rounded-xl bg-slate-100 flex-shrink-0 flex items-center justify-center p-2 border border-slate-200">
            <span className="text-xl font-bold opacity-30 select-none">{matchedItem.name.charAt(0)}</span>
          </div>
          <div className="ml-4 flex-1">
            <h4 className="text-sm font-bold text-slate-800 line-clamp-2 leading-tight">
              {matchedItem.name}
            </h4>
            <p className="text-xs text-slate-500 mt-1">{matchedItem.unit}</p>
            <p className="text-sm font-bold text-slate-900 mt-1">₹{pricePerUnit}</p>
            {cartItem.sourceShop && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold mt-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 border border-blue-100">
                via {cartItem.sourceShop.name}
              </span>
            )}
          </div>
          
          {!needsConfirmation && (
            <div className="ml-4 flex items-center space-x-3">
              <QuantityControl 
                quantity={addedQty} 
                onIncrease={() => addedQty < availableQty && updateCartItemQuantity(id, addedQty + 1)} 
                onDecrease={() => updateCartItemQuantity(id, addedQty - 1)}
                size="md"
              />
            </div>
          )}
        </div>

        {needsConfirmation && (
          <div className="mt-4 pt-3 border-t border-amber-200/50">
            <div className="flex items-start gap-2 mb-3">
              <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={16} />
              <p className="text-sm text-amber-800 font-medium leading-tight">
                Only {availableQty} units available (requested {requestedQty})
              </p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => confirmCartItem(id, availableQty)}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1"
              >
                <Check size={14} /> Keep {availableQty}
              </button>
              <button 
                onClick={() => removeCartItem(id)}
                className="bg-white border border-amber-200 text-amber-700 hover:bg-amber-100 text-xs font-bold py-2 px-3 rounded-lg transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Shop View (item prop provided)
  const isOutOfStock = item.stock === 0;
  const isMaxReached = quantity >= item.stock;

  const handleIncrease = () => {
    if (quantity === 0) {
      if (!isOutOfStock) addItemToCart(item, 1);
    } else {
      if (!isMaxReached) addItemToCart(item, 1);
    }
  };

  const handleDecrease = () => {
    if (quantity > 0) {
      // In shop view, we have to find the cartItem ID to decrease it. 
      // But addItemToCart with quantity -1 is practically decrement if we did it that way, but wait...
      // store method `updateCartItemQuantity` requires cartItemId.
      // We shouldn't use QuantityControl directly here without the ID. 
      // Let's pass an `onDecrease` from `Shop.jsx` or handle it gracefully.
      // Wait, let me fix addItemToCart to handle manual sync properly or just pass CartItem here.
      // If we just trigger addItemToCart(item, -1), it would set desired = currentAdded - 1. 
      addItemToCart(item, -1);
    }
  };

  return (
    <div className="flex bg-white items-center p-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
      <div className={`w-16 h-16 rounded-xl flex-shrink-0 flex items-center justify-center p-2 border ${isOutOfStock ? 'bg-slate-50 border-slate-100' : 'bg-slate-100 border-slate-200'}`}>
        <span className={`text-xl font-bold select-none ${isOutOfStock ? 'opacity-10' : 'opacity-30'}`}>
          {item.name.charAt(0)}
        </span>
      </div>
      
      <div className="ml-4 flex-1">
        <h4 className={`text-sm font-bold line-clamp-2 leading-tight ${isOutOfStock ? 'text-slate-400' : 'text-slate-800'}`}>
          {item.name}
        </h4>
        <p className="text-xs text-slate-500 mt-1">{item.unit}</p>
        <div className="flex items-center gap-2 mt-1">
          <p className={`text-sm font-bold ${isOutOfStock ? 'text-slate-400' : 'text-slate-900'}`}>₹{item.pricePerUnit}</p>
          {isOutOfStock && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-rose-100 text-rose-600">Out of Stock</span>}
          {!isOutOfStock && item.stock <= 5 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-orange-100 text-orange-600">Only {item.stock} left</span>}
        </div>
      </div>

      <div className="ml-4">
        {isOutOfStock ? (
          <button disabled className="bg-slate-100 text-slate-400 text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-200">
            Sold out
          </button>
        ) : (
          <QuantityControl 
            quantity={quantity} 
            onIncrease={handleIncrease} 
            onDecrease={handleDecrease}
            size="md"
          />
        )}
      </div>
    </div>
  );
}
