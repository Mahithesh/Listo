import { useState, useMemo, useEffect } from 'react';
import useStore, { MOCK_SHOPS } from '../store/useStore';
import { getStoreInventory } from '../data/storeInventories';
import { X, Store, MapPin, Star, ChevronRight, Check, XCircle, ArrowLeft, ShoppingCart, Package, Percent } from 'lucide-react';

// Helper for fuzzy match (same as useStore)
const fuzzyMatch = (str1, str2) => {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  return s1.includes(s2) || s2.includes(s1);
};

function computeAvailability(notFoundItems, shopId) {
  const inventory = getStoreInventory(shopId);
  let foundCount = 0;

  notFoundItems.forEach(cartItem => {
    const name = cartItem.originalName;
    let matched = inventory.find(i => i.name.toLowerCase() === name.toLowerCase());
    if (!matched) matched = inventory.find(i => i.tags && i.tags.some(t => t.toLowerCase() === name.toLowerCase()));
    if (!matched) matched = inventory.find(i => fuzzyMatch(i.name, name) || (i.tags && i.tags.some(t => fuzzyMatch(t, name))));
    if (matched && matched.stock > 0) foundCount++;
  });

  return { foundCount, total: notFoundItems.length, percentage: Math.round((foundCount / notFoundItems.length) * 100) };
}

export default function CheckOtherStoresModal({ isOpen, onClose }) {
  const [step, setStep] = useState('stores'); // 'stores' | 'results'
  const [selectedStore, setSelectedStore] = useState(null);
  const [results, setResults] = useState({ found: [], stillMissing: [] });
  const [addedItems, setAddedItems] = useState(new Set());

  const currentShop = useStore(s => s.selectedShop);
  const cartItems = useStore(s => s.cartItems);
  const checkOtherStores = useStore(s => s.checkOtherStores);
  const addFoundItemsFromStore = useStore(s => s.addFoundItemsFromStore);

  const notFoundItems = useMemo(() => cartItems.filter(i => i.status === 'not_found'), [cartItems]);
  
  const otherShops = useMemo(() => {
    return MOCK_SHOPS
      .filter(s => s.id !== currentShop?.id)
      .map(shop => ({
        ...shop,
        availability: computeAvailability(notFoundItems, shop.id),
      }))
      .sort((a, b) => b.availability.percentage - a.availability.percentage);
  }, [currentShop, notFoundItems]);

  // Reset when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep('stores');
      setSelectedStore(null);
      setResults({ found: [], stillMissing: [] });
      setAddedItems(new Set());
    }
  }, [isOpen]);

  const handleSelectStore = (shop) => {
    setSelectedStore(shop);
    const result = checkOtherStores(shop.id);
    setResults(result);
    setStep('results');
  };

  const handleAddAll = () => {
    if (results.found.length > 0) {
      addFoundItemsFromStore(results.found, selectedStore);
      setAddedItems(new Set(results.found.map(f => f.originalName)));
      // Close after a short delay to show success state
      setTimeout(() => onClose(), 600);
    }
  };

  const handleAddSingle = (foundItem) => {
    addFoundItemsFromStore([foundItem], selectedStore);
    setAddedItems(prev => new Set([...prev, foundItem.originalName]));
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-in slide-in-from-bottom duration-400">
        <div className="bg-white rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col mx-auto max-w-lg">
          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 bg-slate-300 rounded-full" />
          </div>

          {/* Header */}
          <div className="px-5 pb-4 pt-2 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {step === 'results' && (
                  <button
                    onClick={() => setStep('stores')}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                  >
                    <ArrowLeft size={18} />
                  </button>
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {step === 'stores' ? 'Check Other Stores' : selectedStore?.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {step === 'stores'
                      ? `${notFoundItems.length} item${notFoundItems.length !== 1 ? 's' : ''} not found at ${currentShop?.name}`
                      : `${selectedStore?.distance} away`}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {step === 'stores' ? (
              <StoreList shops={otherShops} onSelect={handleSelectStore} />
            ) : (
              <ResultsView
                results={results}
                selectedStore={selectedStore}
                addedItems={addedItems}
                onAddSingle={handleAddSingle}
                onAddAll={handleAddAll}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Store List Step ─── */
function StoreList({ shops, onSelect }) {
  return (
    <div className="p-4 space-y-3">
      {shops.map(shop => {
        const isOpen = shop.status === 'Open';
        const { foundCount, total, percentage } = shop.availability;
        const hasItems = foundCount > 0;

        return (
          <button
            key={shop.id}
            onClick={() => isOpen && hasItems && onSelect(shop)}
            disabled={!isOpen || !hasItems}
            className={`w-full text-left rounded-2xl border p-4 transition-all duration-200 group ${
              !isOpen
                ? 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed'
                : !hasItems
                  ? 'bg-slate-50 border-slate-100 opacity-70 cursor-not-allowed'
                  : 'bg-white border-slate-200 hover:border-primary-300 hover:shadow-md hover:shadow-primary-100/50 active:scale-[0.98] cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3">
              {/* Store icon */}
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                hasItems && isOpen
                  ? 'bg-gradient-to-br from-primary-50 to-emerald-50 border border-primary-200'
                  : 'bg-slate-100 border border-slate-200'
              }`}>
                <Store size={20} className={hasItems && isOpen ? 'text-primary-600' : 'text-slate-400'} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900 truncate">{shop.name}</h3>
                  {!isOpen && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-600 flex-shrink-0">
                      Closed
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {shop.distance}</span>
                  <span className="flex items-center gap-1"><Star size={12} className="text-amber-400" /> {shop.rating}</span>
                </div>
              </div>

              {/* Availability badge */}
              <div className="flex-shrink-0 flex items-center gap-2">
                {hasItems ? (
                  <div className={`rounded-xl px-3 py-2 text-center ${
                    percentage >= 75 ? 'bg-emerald-50 border border-emerald-200' :
                    percentage >= 50 ? 'bg-amber-50 border border-amber-200' :
                    'bg-orange-50 border border-orange-200'
                  }`}>
                    <div className={`text-lg font-black leading-none ${
                      percentage >= 75 ? 'text-emerald-600' :
                      percentage >= 50 ? 'text-amber-600' :
                      'text-orange-600'
                    }`}>
                      {foundCount}/{total}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 mt-0.5">found</div>
                  </div>
                ) : (
                  <div className="rounded-xl px-3 py-2 bg-slate-100 border border-slate-200 text-center">
                    <div className="text-lg font-black leading-none text-slate-400">
                      0/{total}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-400 mt-0.5">found</div>
                  </div>
                )}

                {isOpen && hasItems && (
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-primary-500 transition-colors" />
                )}
              </div>
            </div>
          </button>
        );
      })}

      {shops.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <Store className="mx-auto mb-3 text-slate-300" size={40} />
          <p className="text-sm font-medium">No other stores nearby</p>
        </div>
      )}

      {shops.length > 0 && shops.every(s => s.availability.foundCount === 0) && (
        <div className="mx-4 mt-1 mb-2 p-3.5 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-xs font-semibold text-amber-800 leading-relaxed">
            ⚠️ None of the missing items were found at other stores either. These items may not be available in our system — try searching with a different name or check back later.
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Results Step ─── */
function ResultsView({ results, selectedStore, addedItems, onAddSingle, onAddAll }) {
  const { found, stillMissing } = results;
  const allAdded = found.length > 0 && found.every(f => addedItems.has(f.originalName));

  return (
    <div className="pb-4">
      {/* Found items */}
      {found.length > 0 && (
        <div>
          <div className="px-5 py-3 bg-emerald-50/50 border-b border-emerald-100 flex items-center gap-2">
            <Package size={16} className="text-emerald-600" />
            <span className="text-sm font-bold text-emerald-800">
              Found at {selectedStore?.name} ({found.length})
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {found.map(item => {
              const isAdded = addedItems.has(item.originalName);
              return (
                <div key={item.id} className={`flex items-center px-5 py-3.5 transition-colors ${isAdded ? 'bg-emerald-50/30' : 'bg-white'}`}>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                    <Check size={16} className="text-emerald-600" />
                  </div>
                  <div className="ml-3 flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-slate-800 truncate">{item.matchedItem.name}</h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500">₹{item.pricePerUnit}/{item.matchedItem.unit}</span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                        {item.availableQty} in stock
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => !isAdded && onAddSingle(item)}
                    disabled={isAdded}
                    className={`ml-3 text-xs font-bold py-2 px-3.5 rounded-xl transition-all ${
                      isAdded
                        ? 'bg-emerald-100 text-emerald-600 cursor-default'
                        : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm active:scale-95'
                    }`}
                  >
                    {isAdded ? (
                      <span className="flex items-center gap-1"><Check size={14} /> Added</span>
                    ) : (
                      <span className="flex items-center gap-1"><ShoppingCart size={14} /> Add</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Still missing */}
      {stillMissing.length > 0 && (
        <div>
          <div className="px-5 py-3 bg-rose-50/50 border-y border-rose-100 flex items-center gap-2">
            <XCircle size={16} className="text-rose-500" />
            <span className="text-sm font-bold text-rose-800">
              Still unavailable ({stillMissing.length})
            </span>
          </div>

          <div className="divide-y divide-slate-50">
            {stillMissing.map(item => (
              <div key={item.id} className="flex items-center px-5 py-3.5 opacity-50">
                <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                  <XCircle size={16} className="text-slate-400" />
                </div>
                <div className="ml-3 flex-1">
                  <h4 className="text-sm font-medium text-slate-600">{item.originalName}</h4>
                  <span className="text-xs text-slate-400">Not available at this store either</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add All button */}
      {found.length > 0 && !allAdded && (
        <div className="px-5 pt-4">
          <button
            onClick={onAddAll}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-6 rounded-2xl transition-all shadow-xl shadow-slate-900/10 flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <ShoppingCart size={18} />
            Add All {found.length} Items to Cart
          </button>
          <p className="text-center text-[11px] text-slate-400 mt-2">
            Items will be sourced from {selectedStore?.name}
          </p>
        </div>
      )}

      {/* All added success state */}
      {allAdded && found.length > 0 && (
        <div className="px-5 pt-4">
          <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2">
            <Check size={18} />
            All items added to cart!
          </div>
        </div>
      )}

      {/* No results */}
      {found.length === 0 && stillMissing.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <Package className="mx-auto mb-3 text-slate-300" size={40} />
          <p className="text-sm font-medium">No matching items found</p>
        </div>
      )}
    </div>
  );
}
