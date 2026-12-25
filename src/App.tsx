import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { PredictiveSearchOverlay } from './components/PredictiveSearchOverlay';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { FloatingChatWidget } from './components/FloatingChatWidget';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { PaymentPage } from './pages/PaymentPage';
import { AccountPage } from './pages/AccountPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { ContactPage } from './pages/ContactPage';
import { PolicyPage } from './pages/PolicyPage';
import { AdminPage } from './pages/admin/AdminPage';

const AppShell: React.FC = () => {
  const { route, toast } = useStore();

  const isAdminView = route.name === 'admin';

  const renderPage = () => {
    switch (route.name) {
      case 'home':
        return <HomePage />;
      case 'products':
        return (
          <ProductsPage
            key={`${route.category || ''}-${route.collection || ''}-${route.search || ''}`}
            initialCategory={route.category}
            initialCollection={route.collection}
            initialSearch={route.search}
          />
        );
      case 'product':
        return <ProductDetailPage productId={route.id} />;
      case 'checkout':
        return <CheckoutPage />;
      case 'payment':
        return <PaymentPage />;
      case 'account':
        return <AccountPage initialTab={route.tab} />;
      case 'track-order':
        return <TrackOrderPage initialOrderNumber={route.orderNumber} />;
      case 'contact':
        return <ContactPage />;
      case 'terms':
        return <PolicyPage kind="terms" />;
      case 'refund-policy':
        return <PolicyPage kind="refund" />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#171513]">
      {!isAdminView && <Header />}

      <main className="flex-1">{renderPage()}</main>

      {!isAdminView && <Footer />}
      {!isAdminView && <FloatingChatWidget />}

      <PredictiveSearchOverlay />
      <CartDrawer />
      <AuthModal />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#171513] text-[#FAF9F6] text-xs font-medium shadow-xl border border-[#2B2622]"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
