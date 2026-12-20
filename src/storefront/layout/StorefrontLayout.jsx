import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import MobileBottomNav from '../components/MobileBottomNav';

export default function StorefrontLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-obsidian overflow-x-hidden">
      <Navbar />
      <main className="flex-1 pb-16 md:pb-0">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <MobileBottomNav />
    </div>
  );
}
