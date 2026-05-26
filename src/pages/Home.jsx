import { useState } from 'react';
import { MOCK_SHOPS } from '../store/useStore';
import ShopCard from '../components/ShopCard';
import { Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <div className="pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Find your nearest
          <br className="md:hidden" />
          <span className="text-primary-600 ml-1">supermarket</span>
        </h1>
        <p className="text-slate-500 mt-2 text-lg">Select a store to start building your cart</p>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-800 flex items-center">
          <Sparkles className="w-5 h-5 mr-2 text-amber-500" />
          Recommended Nearby
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MOCK_SHOPS.map((shop) => (
          <ShopCard key={shop.id} shop={shop} />
        ))}
      </div>
    </div>
  );
}
