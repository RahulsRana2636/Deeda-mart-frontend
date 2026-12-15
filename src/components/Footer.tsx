import React from 'react';
import Link from 'next/link';
import { Store, ShieldCheck, Truck, RotateCcw, Headphones, ArrowRight } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      {/* Value Proposition Highlights */}
      <div className="border-b border-slate-800 py-8 px-4 bg-slate-950/40">
        <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-indigo-900/40 text-indigo-400 border border-indigo-700/30 flex items-center justify-center shrink-0">
              <Truck size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-slate-200 text-xs">Express Nationwide Delivery</h4>
              <p className="text-[11px] text-slate-500">Fast fulfillment via regional hubs</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-900/40 text-emerald-400 border border-emerald-700/30 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-slate-200 text-xs">100% Genuine Guarantee</h4>
              <p className="text-[11px] text-slate-500">Direct from verified merchants</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-900/40 text-amber-400 border border-amber-700/30 flex items-center justify-center shrink-0">
              <RotateCcw size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-slate-200 text-xs">Hassle-Free Returns</h4>
              <p className="text-[11px] text-slate-500">7-day verified return policy</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-sky-900/40 text-sky-400 border border-sky-700/30 flex items-center justify-center shrink-0">
              <Headphones size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-slate-200 text-xs">Dedicated Support</h4>
              <p className="text-[11px] text-slate-500">24/7 customer & seller assistance</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
        {/* Brand column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
              <Store size={18} />
            </div>
            <span className="font-extrabold text-base tracking-tight text-white">Deeda<span className="text-indigo-400">Mart</span></span>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
            Deeda-Mart is a next-generation multi-vendor marketplace connecting consumers directly with certified shopkeepers, manufacturers, and bulk wholesalers across India and international trade channels.
          </p>
          <div className="pt-2">
            <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-2">Subscribe to Weekly Market Updates</p>
            <div className="flex max-w-sm">
              <input
                suppressHydrationWarning
                type="email"
                placeholder="Enter your business email"
                className="bg-slate-800 border border-slate-700 text-xs text-white px-3 py-2 rounded-l-md outline-none focus:border-indigo-500 flex-1"
              />
              <button
                suppressHydrationWarning
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-r-md text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Join</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-200">Marketplace</h3>
          <ul className="space-y-2 text-[12px]">
            <li><Link href="/?category=Electronics" className="hover:text-white transition-colors">Consumer Electronics</Link></li>
            <li><Link href="/?category=Fashion" className="hover:text-white transition-colors">Fashion &amp; Apparel</Link></li>
            <li><Link href="/?category=Home%20%26%20Garden" className="hover:text-white transition-colors">Home &amp; Living</Link></li>
            <li><Link href="/?category=Grocery" className="hover:text-white transition-colors">Fresh Essentials</Link></li>
            <li><Link href="/?category=Beauty" className="hover:text-white transition-colors">Beauty &amp; Personal Care</Link></li>
            <li><Link href="/shops" className="hover:text-white transition-colors">Verified Storefronts</Link></li>
          </ul>
        </div>

        {/* Merchant & B2B Hub */}
        <div className="space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-200">Merchant Hub</h3>
          <ul className="space-y-2 text-[12px]">
            <li><Link href="/shopkeeper" className="hover:text-white transition-colors">Sell on Deeda-Mart</Link></li>
            <li><Link href="/shopkeeper" className="hover:text-white transition-colors">Shopkeeper Portal</Link></li>
            <li><Link href="/admin/wholesalers" className="hover:text-white transition-colors">Wholesale Network</Link></li>
            <li><Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping &amp; Logistics</Link></li>
            <li><Link href="/pages/about-us" className="hover:text-white transition-colors">About Deeda-Mart</Link></li>
            <li><Link href="/admin" className="hover:text-white transition-colors">Enterprise Portal</Link></li>
          </ul>
        </div>

        {/* Customer Care */}
        <div className="space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-200">Support &amp; Trust</h3>
          <ul className="space-y-2 text-[12px]">
            <li><Link href="/track" className="hover:text-white transition-colors">Track Your Order</Link></li>
            <li><Link href="/return-policy" className="hover:text-white transition-colors">Return Policy</Link></li>
            <li><Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping Policy</Link></li>
            <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link href="/faq" className="hover:text-white transition-colors">Frequently Asked Questions</Link></li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800 py-6 px-4 bg-slate-950 text-slate-500 text-[11px]">
        <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Deeda-Mart Technologies Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-slate-300 transition-colors">Privacy Notice</Link>
            <Link href="/terms" className="hover:text-slate-300 transition-colors">Terms</Link>
            <Link href="/return-policy" className="hover:text-slate-300 transition-colors">Returns</Link>
            <Link href="/faq" className="hover:text-slate-300 transition-colors">FAQs</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
