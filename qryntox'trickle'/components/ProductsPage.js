function ProductsPage() {
    const [products, setProducts] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const [activeFilter, setActiveFilter] = React.useState(() => {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('category') || 'All';
    });
    const [searchQuery, setSearchQuery] = React.useState(() => {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('search') || '';
    });

    React.useEffect(() => {
        const handleLiveSearch = (e) => setSearchQuery(e.detail);
        window.addEventListener('liveSearch', handleLiveSearch);
        return () => window.removeEventListener('liveSearch', handleLiveSearch);
    }, []);

    const loadProducts = () => {
        try {
            const stored = localStorage.getItem('qryntox_local_products');
            let finalProducts = stored ? JSON.parse(stored) : [];

            // Force "sam" jacket to the front
            finalProducts.sort((a, b) => {
                const aName = (a.objectData?.name || '').toLowerCase();
                const bName = (b.objectData?.name || '').toLowerCase();
                const aIsSam = aName.includes('sam');
                const bIsSam = bName.includes('sam');
                if (aIsSam && !bIsSam) return -1;
                if (!aIsSam && bIsSam) return 1;
                return 0;
            });

            setProducts(finalProducts);
        } catch(e) {
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        loadProducts();
        window.addEventListener('storage', loadProducts);
        window.addEventListener('productsUpdated', loadProducts);
        return () => {
            window.removeEventListener('storage', loadProducts);
            window.removeEventListener('productsUpdated', loadProducts);
        };
    }, []);

    let activeProducts = [];
    let categories = ['All'];
    let filteredProducts = [];

    try {
        activeProducts = products.filter(p => p?.objectData?.status !== 'Draft');
        categories = ['All', ...new Set(activeProducts.map(p => p?.objectData?.category).filter(Boolean))];
        
        filteredProducts = activeProducts.filter(p => {
            const category = p?.objectData?.category || '';
            const name = p?.objectData?.name || '';
            const description = p?.objectData?.description || '';
            
            const matchCategory = activeFilter === 'All' || category === activeFilter;
            const matchSearch = searchQuery.trim() === '' || 
                name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                description.toLowerCase().includes(searchQuery.toLowerCase());
                
            return matchCategory && matchSearch;
        });
    } catch (error) {
        console.error('Product filtering error:', error);
        filteredProducts = [];
    }

    return (
        <div className="container mx-auto px-6 py-12" data-name="products-page" data-file="components/ProductsPage.js">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6 animate-slide-up">
                <div>
                    <h1 className="text-4xl md:text-5xl font-sans font-bold mb-4 text-black uppercase tracking-widest">QRYNTOX</h1>
                    <p className="text-gray-600 max-w-xl text-sm leading-relaxed">
                        Meticulously crafted silhouettes. Built for the permanent collective.
                    </p>
                </div>
                
                {/* Filters */}
                <div className="flex flex-wrap gap-2">
                    {categories.map(category => (
                        <button 
                            key={category}
                            onClick={() => {
                                setActiveFilter(category);
                                const newUrl = new URL(window.location);
                                if (category === 'All') {
                                    newUrl.searchParams.delete('category');
                                } else {
                                    newUrl.searchParams.set('category', category);
                                }
                                window.history.replaceState({}, '', newUrl);
                            }}
                            className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                                activeFilter === category 
                                ? 'bg-black text-white shadow-md' 
                                : 'bg-white text-gray-600 hover:text-black hover:bg-gray-50 border border-gray-200'
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {loading || filteredProducts.length === 0 ? (
                <div className="py-32 flex justify-center items-center flex-col gap-4">
                    <i className="icon-loader animate-spin text-4xl text-gray-300"></i>
                </div>
            ) : error ? (
                <div className="py-24 text-center text-red-500 font-medium bg-gray-50 rounded-xl border border-gray-200"><i className="icon-circle-alert text-3xl mb-3"></i><p>{String(error)}</p></div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 animate-slide-up stagger-1">
                    {filteredProducts.map((product) => {
                        const data = product.objectData;
                        return (
                            <div key={product.objectId} className="group cursor-pointer flex flex-col h-full bg-white" onClick={() => window.location.href = `product.html?id=${product.objectId}`}>
                                <div className="relative aspect-[3/4] overflow-hidden bg-[#F2F2F2] mb-4 flex items-center justify-center">
                                    {/* Product Badge */}
                                    <div className="absolute top-3 left-3 bg-transparent border border-black text-black text-[9px] font-bold px-2.5 py-1 tracking-widest uppercase z-10">
                                        VOL: {data.stock || '01'}
                                    </div>
                                    
                                    {data.image ? (
                                        <img 
                                            src={data.image} 
                                            alt={data.name} 
                                            className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105" 
                                        />
                                    ) : (
                                        <i className="icon-image text-4xl text-gray-300"></i>
                                    )}
                                    
                                    {/* Bottom Shadow Overlay on Hover */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10"></div>
                                    
                                    {/* Hover Buttons */}
                                    <div className="absolute bottom-0 left-0 right-0 p-3 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-20">
                                        {data.showAddToCart !== false && (
                                            <button 
                                                onClick={(e) => { 
                                                    e.stopPropagation(); 
                                                    if (data.sizes && data.sizes.length > 0) {
                                                        window.location.href = `product.html?id=${product.objectId}`;
                                                    } else {
                                                        window.CartManager.addItem(product, 1); 
                                                        window.dispatchEvent(new CustomEvent('openCart', { detail: { mode: 'single', productId: product.objectId, size: null } }));
                                                    }
                                                }} 
                                                className="w-full bg-white/95 backdrop-blur-sm text-black font-bold text-[10px] tracking-widest py-3 uppercase hover:bg-white transition-colors"
                                            >
                                                BUY NOW
                                            </button>
                                        )}
                                        <button 
                                            onClick={(e) => { 
                                                e.stopPropagation(); 
                                                if (data.sizes && data.sizes.length > 0) {
                                                    window.location.href = `product.html?id=${product.objectId}`;
                                                } else {
                                                    window.CartManager.addItem(product, 1); 
                                                    window.dispatchEvent(new CustomEvent('openCart', { detail: { mode: 'full' } }));
                                                    window.dispatchEvent(new CustomEvent('showToast', { detail: 'PRODUCT IS IN CART' }));
                                                }
                                            }} 
                                            className="w-full bg-[#fdf5f0]/95 backdrop-blur-sm text-gray-700 font-bold text-[10px] tracking-widest py-3 uppercase hover:bg-[#faeae0] transition-colors"
                                        >
                                            ACQUIRE
                                        </button>
                                    </div>
                                </div>
                                
                                {/* Product Meta */}
                                <div className="flex justify-between items-start px-1 pb-2 mt-2">
                                    <div className="flex flex-col text-left pr-4">
                                        <h3 className="font-serif text-sm font-bold text-black mb-1 capitalize tracking-wide line-clamp-1">{String(data.name || '')}</h3>
                                        <p className="font-sans text-[10px] font-medium text-gray-500 uppercase tracking-widest">
                                            {data.sizes && data.sizes.length > 0 ? `ALL - ${data.sizes.join(', ')}` : 'ALL - ONE SIZE'}
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-xs font-bold text-black">{String(data.price || '').replace('$', '₹')}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            
        </div>
    );
}