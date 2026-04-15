class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-dark-900 text-white">
          <div className="text-center p-8 glass-panel rounded-xl max-w-md">
            <i className="icon-circle-alert text-4xl text-red-500 mb-4 mx-auto"></i>
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-secondary mb-6">We're sorry, but something unexpected happened while loading QRYNTOX.</p>
            <button
              onClick={() => window.location.reload()}
              className="btn btn-primary w-full"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

window.clearAndResetProducts = function() {
    localStorage.removeItem('qryntox_local_products');
    localStorage.removeItem('qryntox_db_init_v4');
    console.log('Product keys cleared from localStorage');
    window.dispatchEvent(new Event('productsUpdated'));
};

function App() {
  const [customerInquiries, setCustomerInquiries] = React.useState([]);

  // Site-wide sync and Local Storage conflict resolution
  React.useEffect(() => {
      const SYNC_VERSION = 'v5_jackpot_sync';
      try {
          if (localStorage.getItem('qryntox_sync_version') !== SYNC_VERSION) {
              let products = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]');
              
              // Ensure 'Jackpot' product exists, is public (Active) and in-stock
              const jackpotIndex = products.findIndex(p => p.objectData && p.objectData.name.toLowerCase().includes('jackpot'));
              
              const jackpotData = {
                  name: 'The Jackpot',
                  price: '$999.00',
                  image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&q=80&w=800',
                  images: ['https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&q=80&w=800'],
                  description: 'The ultimate archival piece. Meticulously crafted for the highest tier of collectors.',
                  category: 'Exclusive',
                  stock: 50,
                  inStock: true,
                  status: 'Active', // Public
                  sizes: ['ONE SIZE'],
                  sku: 'QRY-JKPT-01',
                  showAddToCart: true
              };

              if (jackpotIndex >= 0) {
                  products[jackpotIndex].objectData = { ...products[jackpotIndex].objectData, ...jackpotData };
              } else {
                  products.unshift({
                      objectId: 'prod-jackpot-' + Date.now(),
                      createdAt: new Date().toISOString(),
                      objectData: jackpotData
                  });
              }
              
              localStorage.setItem('qryntox_local_products', JSON.stringify(products));
              localStorage.setItem('qryntox_sync_version', SYNC_VERSION);
              window.dispatchEvent(new Event('productsUpdated'));
              console.log('Site-wide sync complete. Cache cleared and Jackpot product verified.');
          }
      } catch (e) {
          console.error('Sync failed', e);
      }
  }, []);

  React.useEffect(() => {
      try {
          const stored = JSON.parse(localStorage.getItem('qryntox_customers') || '[]');
          setCustomerInquiries(stored);
      } catch(e) {
          console.error('Failed to load inquiries', e);
      }
  }, []);

  const handleInquirySubmit = (data) => {
      const newInquiry = {
          id: Date.now(),
          date: new Date().toLocaleString(),
          ...data
      };
      const updated = [newInquiry, ...customerInquiries];
      setCustomerInquiries(updated);
      localStorage.setItem('qryntox_customers', JSON.stringify(updated));
  };

  try {
    return (
      <div className="font-sans min-h-screen flex flex-col selection:bg-white selection:text-dark-900" data-name="app" data-file="app.js">
        <Header />
        <CartDrawer />
        
        <main className="flex-grow">
          <Hero />
          <FeaturedProducts />
          <BrandStory />
          <ArchiveAbout />
          <CircularEthics />
          <ContactForm onSubmit={handleInquirySubmit} />
        </main>
        
        <Footer />
      </div>
    );
  } catch (error) {
    console.error('App component error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);