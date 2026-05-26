import { ShoppingCart, Store, ArrowLeft } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const cartItems = useStore((state) => state.cartItems);
  const selectedShop = useStore((state) => state.selectedShop);
  
  const isHome = location.pathname === '/';
  const totalItems = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm ring-1 ring-slate-900/5">
      <div className="w-full max-w-4xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {!isHome && (
            <button 
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="bg-primary-500 text-white p-1.5 rounded-lg group-hover:bg-primary-600 transition-colors">
              <Store size={22} className="stroke-[2.5px]" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Listo</span>
          </Link>
          
          {selectedShop && !isHome && (
            <div className="hidden md:flex items-center px-3 py-1 ml-4 bg-slate-100 rounded-full text-sm font-medium text-slate-600">
              <span className="w-2 h-2 rounded-full bg-primary-500 mr-2 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"></span>
              {selectedShop.name}
            </div>
          )}
        </div>

        <Link 
          to="/cart" 
          className="relative p-2 rounded-full hover:bg-slate-100 text-slate-700 transition-colors hover-lift"
        >
          <ShoppingCart size={24} />
          {totalItems > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-500 rounded-full">
              {totalItems}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
