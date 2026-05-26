import { MapPin, Star, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';

export default function ShopCard({ shop }) {
  const navigate = useNavigate();
  const setShop = useStore((state) => state.setShop);

  const isOpen = shop.status.toLowerCase() === 'open';

  const handleClick = () => {
    setShop(shop);
    navigate(`/shop/${shop.id}`);
  };

  return (
    <div 
      onClick={handleClick}
      className={`relative bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover-lift cursor-pointer transition-all duration-200 overflow-hidden ${!isOpen ? 'opacity-70 grayscale-[30%]' : ''}`}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 leading-tight">{shop.name}</h3>
          <p className="text-sm text-slate-500 flex items-center mt-1">
            <MapPin size={14} className="mr-1 text-primary-500" />
            {shop.distance}
          </p>
        </div>
        <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center ${isOpen ? 'bg-primary-50 text-primary-700' : 'bg-red-50 text-red-600'}`}>
          <Clock size={12} className="mr-1" />
          {shop.status}
        </div>
      </div>
      
      <div className="flex items-center gap-4 mt-4 pt-3 border-t border-slate-50">
        <div className="flex items-center bg-amber-50 px-2 py-1 rounded text-amber-700 text-sm font-medium">
          <Star size={14} className="fill-amber-400 text-amber-400 mr-1.5" />
          {shop.rating}
        </div>
        <div className="text-sm font-medium text-slate-500 hover:text-primary-600 transition-colors">
          View Menu &rarr;
        </div>
      </div>
    </div>
  );
}
