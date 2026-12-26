import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  FileText,
  Home,
  Lock,
  MessageSquare,
  Package,
  ShoppingCart,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_LOGO_URL } from '../../utils/routing';
import { resolveAssetUrl } from '../../components/SmartImage';
import {
  clearAllStoreDataAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  fetchAllPromotionsAdmin,
  fetchAllUsersAdmin,
  fetchAnalyticsAdmin,
  fetchProductReviews,
  fetchPurchaseOrdersAdmin,
  fetchVendorsAdmin,
} from '../../firebase/storeService';
import type {
  AnalyticsEvent,
  Enquiry,
  Order,
  Product,
  Promotion,
  PurchaseOrder,
  Review,
  UserProfile,
  Vendor,
} from '../../types/store';
import { AdminCatalogTab } from './AdminCatalogTab';
import {
  AdminCrmTab,
  AdminInventoryTab,
  AdminOrdersTab,
  AdminReviewsTab,
} from './AdminOperationsTabs';
import {
  AdminCmsSettingsTab,
  AdminDashboardTab,
  AdminPromotionsTab,
  AdminVendorsTab,
} from './AdminGrowthTabs';

type TabKey =
  | 'dashboard'
  | 'catalog'
  | 'inventory'
  | 'orders'
  | 'reviews'
  | 'crm'
  | 'promotions'
  | 'cms'
  | 'vendors';

const VALID_ADMIN_TABS = new Set<TabKey>([
  'dashboard',
  'catalog',
  'inventory',
  'orders',
  'reviews',
  'crm',
  'promotions',
  'cms',
  'vendors',
]);

export const AdminPage: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const { user, isAdmin, setAuthModalOpen, navigate, cms, refreshCms, refreshProducts, showToast, clearLocalStoreState } = useStore();
  const resolvedInitialTab: TabKey =
    initialTab && VALID_ADMIN_TABS.has(initialTab as TabKey) ? (initialTab as TabKey) : 'dashboard';
  const [tab, setTab] = useState<TabKey>(resolvedInitialTab);

  useEffect(() => {
    if (initialTab && VALID_ADMIN_TABS.has(initialTab as TabKey)) {
      setTab(initialTab as TabKey);
    }
  }, [initialTab]);
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);

  const reloadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [
        allProds,
        allOrds,
        allRevs,
        allUsers,
        allEnqs,
        allPromos,
        allAnalytics,
        allPos,
        allVendors,
      ] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchAllOrdersAdmin(),
        fetchProductReviews(),
        fetchAllUsersAdmin(),
        fetchAllEnquiriesAdmin(),
        fetchAllPromotionsAdmin(),
        fetchAnalyticsAdmin(),
        fetchPurchaseOrdersAdmin(),
        fetchVendorsAdmin(),
      ]);
      setProducts(allProds);
      setOrders(allOrds);
      setReviews(allRevs);
      setUsers(allUsers);
      setEnquiries(allEnqs);
      setPromotions(allPromos);
      setAnalytics(allAnalytics);
      setPurchaseOrders(allPos);
      setVendors(allVendors);
      await refreshProducts();
    } catch {
      showToast('Some admin records could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, refreshProducts, showToast]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const handleClearDatabase = async () => {
    setClearing(true);
    try {
      const deleted = await clearAllStoreDataAdmin();
      clearLocalStoreState();
      await reloadAll();
      await refreshCms();
      setConfirmClear(false);
      showToast(`Database cleared (${deleted} record${deleted === 1 ? '' : 's'} removed). Ready for launch.`);
    } catch (err) {
      let detail = 'Please verify admin permissions.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { path?: string; error?: string };
          if (parsed.path) detail = `Blocked at ${parsed.path}: ${parsed.error || 'permission denied'}`;
        } catch {
          detail = err.message;
        }
      }
      showToast(`Clear failed. ${detail}`);
    } finally {
      setClearing(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <Lock className="w-10 h-10 text-[#6E1D27] mx-auto mb-4" strokeWidth={1.5} />
        <h1 className="font-display text-4xl text-[#171513] mb-3">Admin Access Required</h1>
        <p className="text-sm text-[#645D54] mb-8 leading-relaxed">
          This workspace is restricted to verified Trinetra Trends administrators. Sign in with the studio administrator account to manage catalog, pricing, orders, reviews, and CMS settings.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium cursor-pointer"
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="px-6 py-2.5 border border-[#171513] text-[#171513] text-sm font-medium cursor-pointer"
          >
            Back to Storefront
          </button>
        </div>
      </div>
    );
  }

  const navItems: { id: TabKey; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard & Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'catalog', label: 'Catalog & Pricing', icon: <Package className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory & POs', icon: <Boxes className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders & Returns', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'reviews', label: 'Comment Moderation', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'crm', label: 'Customers & CRM', icon: <Users className="w-4 h-4" /> },
    { id: 'promotions', label: 'Promotions & Bundles', icon: <Tag className="w-4 h-4" /> },
    { id: 'cms', label: 'CMS, SEO & Payments', icon: <FileText className="w-4 h-4" /> },
    { id: 'vendors', label: 'Marketplace Vendors', icon: <Store className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5DFD3] p-5">
        <div className="pb-5 mb-4 border-b border-[#E5DFD3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={resolveAssetUrl(BRAND_LOGO_URL)}
              alt="Trinetra Trends logo"
              className="w-10 h-10 rounded-full object-cover border border-[#D4AF37]/70 bg-[#FAF9F6] shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-xl leading-tight text-[#171513] truncate">Trinetra Trends</p>
              <p className="text-[11px] text-[#645D54] mt-0.5">Studio Admin Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#171513] text-[#FAF9F6] hover:bg-[#6E1D27] transition-colors shrink-0 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                navigate({ name: 'admin', tab: item.id });
              }}
              className={`px-3 py-2.5 text-xs font-medium flex items-center gap-2.5 whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id ? 'bg-[#6E1D27] text-white' : 'text-[#645D54] hover:bg-[#F2EFE9] hover:text-[#171513]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="hidden lg:block mt-8 pt-5 border-t border-[#E5DFD3]">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex items-center gap-2 text-xs text-[#645D54] hover:text-[#6E1D27] font-medium cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return to Storefront</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E5DFD3] mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9E7C43]">Admin / {tab}</p>
            <h1 className="font-display text-3xl text-[#171513]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171513] text-[#FAF9F6] hover:bg-[#6E1D27] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home Page</span>
            </button>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-4 py-2 text-xs font-medium border border-[#6E1D27] text-[#6E1D27] hover:bg-[#6E1D27] hover:text-white transition-colors cursor-pointer"
              >
                Clear All Database Records
              </button>
            ) : (
            <div className="flex flex-wrap items-center gap-2 bg-white border border-[#6E1D27] px-3 py-2 text-xs">
              <span className="text-[#171513] font-medium">Delete all products, orders, reviews &amp; promos?</span>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClearDatabase()}
                className="px-3 py-1 bg-[#6E1D27] text-white font-medium hover:bg-[#58161E] cursor-pointer"
              >
                {clearing ? 'Clearing...' : 'Confirm Clear'}
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1 border border-[#E5DFD3] text-[#645D54] hover:text-[#171513] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#645D54]">Loading studio data...</div>
        ) : (
          <>
            {tab === 'dashboard' && <AdminDashboardTab products={products} orders={orders} analytics={analytics} />}
            {tab === 'catalog' && <AdminCatalogTab products={products} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'inventory' && <AdminInventoryTab products={products} purchaseOrders={purchaseOrders} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'orders' && <AdminOrdersTab orders={orders} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'reviews' && <AdminReviewsTab reviews={reviews} products={products} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'crm' && <AdminCrmTab users={users} orders={orders} enquiries={enquiries} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'promotions' && <AdminPromotionsTab promotions={promotions} reloadAll={reloadAll} showToast={showToast} />}
            {tab === 'cms' && <AdminCmsSettingsTab cms={cms} refreshCms={refreshCms} showToast={showToast} />}
            {tab === 'vendors' && <AdminVendorsTab vendors={vendors} reloadAll={reloadAll} showToast={showToast} />}
          </>
        )}
      </main>
    </div>
  );
};
