import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/seedCatalog';
import { BRAND_LOGO_URL } from '../utils/routing';
import { resolveAssetUrl } from './SmartImage';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    cms,
    cartCount,
    setCartOpen,
    setSearchOpen,
    user,
    isAdmin,
    setAuthModalOpen,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navCollections = CATEGORIES.filter((c) => c !== 'All');

  const isActive = (name: string) => route.name === name;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5DFD3]">
      {/* Slim Dismissible Announcement Bar (<= 36px) */}
      {!bannerDismissed && cms.announcementBarText && (
        <div className="bg-[#6E1D27] text-[#FAF9F6] text-[12px] leading-none tracking-wide h-8 px-4 flex items-center justify-center relative">
          <p className="truncate max-w-[85vw]">{cms.announcementBarText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#FAF9F6]/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Three-Zone Top Bar Contract */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden p-2 -ml-2 text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="flex items-center gap-2.5 group whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={resolveAssetUrl(BRAND_LOGO_URL)}
              alt="Trinetra Trends logo"
              className="w-10 h-10 rounded-full object-cover border border-[#D4AF37]/70 bg-[#FAF9F6] shrink-0"
            />
            <span className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#171513] group-hover:text-[#6E1D27] transition-colors">
              Trinetra Trends
            </span>
          </button>
        </div>

        {/* Zone 2: 5 concise single-line nav links with mega-menu on Collections */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#645D54]" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => navigate({ name: 'products' })}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
              isActive('products') ? 'text-[#171513] border-[#6E1D27]' : 'border-transparent hover:text-[#171513] hover:border-[#E5DFD3]'
            }`}
          >
            Shop
          </button>

          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              onClick={() => setMegaOpen((v) => !v)}
              className="whitespace-nowrap shrink-0 py-1 flex items-center gap-1 border-b border-transparent hover:text-[#171513] transition-colors cursor-pointer"
            >
              <span>Collections</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {megaOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[520px]">
                <div className="bg-[#FAF9F6] border border-[#E5DFD3] shadow-lg p-6 grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-[11px] font-semibold text-[#9E7C43] mb-3 tracking-wider uppercase">
                      By Category
                    </p>
                    <ul className="space-y-2.5">
                      {navCollections.map((cat) => (
                        <li key={cat}>
                          <button
                            type="button"
                            onClick={() => {
                              setMegaOpen(false);
                              navigate({ name: 'products', category: cat });
                            }}
                            className="text-sm text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
                          >
                            {cat}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-l border-[#E5DFD3] pl-6 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-[#9E7C43] mb-3 tracking-wider uppercase">
                        Curated Edits
                      </p>
                      <ul className="space-y-2.5">
                        {['Shubh Vivah', 'Nitya Heritage', 'Rajwada Edit'].map((col) => (
                          <li key={col}>
                            <button
                              type="button"
                              onClick={() => {
                                setMegaOpen(false);
                                navigate({ name: 'products', collection: col });
                              }}
                              className="text-sm text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
                            >
                              {col}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-xs text-[#645D54] pt-4 border-t border-[#E5DFD3] mt-4">
                      Handcrafted wedding essentials by Falguni Sharma.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate({ name: 'products', category: 'Wedding Thalis' })}
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-[#171513] hover:border-[#E5DFD3] transition-colors cursor-pointer"
          >
            Wedding Thalis
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'contact' })}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
              isActive('contact') ? 'text-[#171513] border-[#6E1D27]' : 'border-transparent hover:text-[#171513] hover:border-[#E5DFD3]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Primary Action & Compact Utility Affordances */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            className="p-2 text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => {
              if (user) {
                navigate({ name: 'account' });
              } else {
                setAuthModalOpen(true);
              }
            }}
            aria-label={user ? 'My account' : 'Sign in'}
            className="p-2 text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate({ name: 'admin' })}
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium border border-[#6E1D27] text-[#6E1D27] hover:bg-[#6E1D27] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Shopping bag with ${cartCount} items`}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#171513] text-[#FAF9F6] text-xs font-medium hover:bg-[#6E1D27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DFD3] bg-[#FAF9F6] px-5 py-5 space-y-4">
          <div className="flex flex-col space-y-3 text-sm font-medium text-[#171513]">
            <button
              type="button"
              onClick={() => { setMobileMenuOpen(false); navigate({ name: 'products' }); }}
              className="text-left py-1.5 border-b border-[#E5DFD3]/70 cursor-pointer"
            >
              All Products
            </button>
            {navCollections.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { setMobileMenuOpen(false); navigate({ name: 'products', category: cat }); }}
                className="text-left py-1 text-[#645D54] hover:text-[#171513] cursor-pointer"
              >
                {cat}
              </button>
            ))}
            <div className="pt-2 border-t border-[#E5DFD3] flex flex-col space-y-2.5">
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); navigate({ name: 'account', tab: 'orders' }); }}
                className="text-left py-1 cursor-pointer"
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); navigate({ name: 'contact' }); }}
                className="text-left py-1 cursor-pointer"
              >
                Contact &amp; Instagram DM
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); navigate({ name: 'admin' }); }}
                  className="text-left py-1 text-[#6E1D27] font-semibold cursor-pointer"
                >
                  Admin Console
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
