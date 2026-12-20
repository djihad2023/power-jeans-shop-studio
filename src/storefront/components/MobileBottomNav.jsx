import React from 'react';
import { NavLink, useNavigate } from '@/lib/router-compat';
import { Home, LayoutGrid, ShoppingBag, Tag, Phone } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export default function MobileBottomNav() {
  const { totalCount, openDrawer } = useCart();
  const navigate = useNavigate();

  const itemClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold tracking-[0.06em] uppercase transition ${
      isActive ? 'text-gold-600' : 'text-stone-500'
    }`;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-stone-200 bg-white/95 backdrop-blur-md md:hidden"
      aria-label="Mobile quick navigation"
    >
      <NavLink to="/" end className={itemClass}>
        <Home className="h-[19px] w-[19px]" strokeWidth={1.75} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/shop" className={itemClass}>
        <LayoutGrid className="h-[19px] w-[19px]" strokeWidth={1.75} />
        <span>Shop</span>
      </NavLink>
      <button
        type="button"
        onClick={openDrawer}
        className="relative flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold tracking-[0.06em] uppercase text-obsidian"
      >
        <div className="relative">
          <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.9} />
          {totalCount > 0 && (
            <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-bold text-obsidian tabular-nums">
              {totalCount}
            </span>
          )}
        </div>
        <span>Bag</span>
      </button>
      <button
        type="button"
        onClick={() => navigate('/shop?sale=true')}
        className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold tracking-[0.06em] uppercase text-stone-500"
      >
        <Tag className="h-[19px] w-[19px]" strokeWidth={1.75} />
        <span>Offers</span>
      </button>
      <NavLink to="/contact" className={itemClass}>
        <Phone className="h-[19px] w-[19px]" strokeWidth={1.75} />
        <span>Store</span>
      </NavLink>
    </nav>
  );
}
