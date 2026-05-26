import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useStore, { MOCK_SHOPS } from '../store/useStore';
import { INVENTORY } from '../data/inventory';
import UploadBox from '../components/UploadBox';
import ItemCard from '../components/ItemCard';
import { Search, ScanLine, ListPlus } from 'lucide-react';

export default function Shop() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'search'
  const [searchQuery, setSearchQuery] = useState('');
  
  const selectedShop = useStore((state) => state.selectedShop);
  const setShop = useStore((state) => state.setShop);
  const cartItems = useStore((state) => state.cartItems);

  useEffect(() => {
    if (!selectedShop) {
      const shop = MOCK_SHOPS.find(s => s.id === id);
      if (shop) {
        setShop(shop);
      } else {
        navigate('/');
      }
    }
  }, [id, selectedShop, setShop, navigate]);

  if (!selectedShop) return null;

  const sq = searchQuery.toLowerCase().trim();
  const filteredInventory = INVENTORY.filter(item => {
    if (!sq) return true;
    const nameMatch = item.name.toLowerCase().includes(sq);
    const tagMatch = item.tags?.some(tag => tag.toLowerCase().includes(sq));
    return nameMatch || tagMatch;
  });

  return (
    <div className="pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 leading-tight">What do you need?</h1>
        <p className="text-slate-500 text-sm mt-1">Upload your grocery list or search for items.</p>
      </div>

      <div className="bg-slate-200/60 p-1 rounded-xl flex mb-6">
        <button
          onClick={() => setActiveTab('upload')}
          className={`flex-1 py-3 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'upload' 
              ? 'bg-white shadow-sm text-primary-600' 
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <ScanLine size={18} /> Smart Upload
        </button>
        <button
          onClick={() => setActiveTab('search')}
          className={`flex-1 py-3 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'search' 
              ? 'bg-white shadow-sm text-primary-600' 
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Search size={18} /> Search Items
        </button>
      </div>

      <div className="mt-4 relative">
        {activeTab === 'upload' ? (
          <UploadBox />
        ) : (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search for atta, milk, sugar..." 
                  className="w-full pl-10 pr-4 py-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-primary-500 bg-white shadow-inner"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
              {filteredInventory.length > 0 ? (
                filteredInventory.slice(0, 50).map(item => { // Limit to 50 for performance
                  const cartItem = cartItems.find(i => i.item?.id === item.id);
                  return (
                    <ItemCard 
                      key={item.id} 
                      item={item} 
                      quantity={cartItem?.addedQty || 0} 
                    />
                  );
                })
              ) : (
                <div className="p-10 text-center text-slate-500 flex flex-col items-center">
                  <ListPlus className="mb-2 text-slate-300" size={32} />
                  No items found matching "{searchQuery}"
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
