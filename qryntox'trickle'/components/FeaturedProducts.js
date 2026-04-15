function FeaturedProducts() {
    const [products, setProducts] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    const loadProducts = () => {
        try {
            const stored = localStorage.getItem('qryntox_local_products');
            let finalProducts = stored ? JSON.parse(stored) : [];

            finalProducts.sort((a, b) => {
                const aName = (a.objectData?.name || '').toLowerCase();
                const bName = (b.objectData?.name || '').toLowerCase();
                const aIsSam = aName.includes('sam');
                const bIsSam = bName.includes('sam');
                if (aIsSam && !bIsSam) return -1;
                if (!aIsSam && bIsSam) return 1;
                return 0;
            });

            setProducts(finalProducts.filter(p => p.objectData && p.objectData.status !== 'Draft').slice(0, 4));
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

    return (
        <section className="py-24 bg-white" data-name="featured-products" data-file="components/FeaturedProducts.js">
            <div className="container mx-auto px-6 max-w-7xl">
                <div className="flex justify-between items-end mb-12">
                    <div>
                        <h2 className="text-3xl md:text-4xl font-serif font-bold text-black uppercase tracking-widest mb-3">The Collection</h2>
                        <p className="text-sm text-gray-500 font-sans tracking-wide">Curated artifacts for the modern era.</p>
                    </div>
                    <a href="products.html" className="hidden md:inline-flex items-center gap-2 text-xs font-bold text-black uppercase tracking-widest hover:text-gray-500 transition-colors border-b border-black hover:border-gray-500 pb-1">
                        View Archive <i className="icon-arrow-right"></i>
                    </a>
                </div>
                
                {loading || products.length === 0 ? (
                    <div className="flex justify-center py-24"><i className="icon-loader animate-spin text-4xl text-gray-300"></i></div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {products.map(product => {
                            const data = product.objectData;
                            return (
                                <div key={product.objectId} className="group cursor-pointer flex flex-col h-full bg-white" onClick={() => window.location.href = `product.html?id=${product.objectId}`}>
                                    <div className="relative aspect-[3/4] overflow-hidden bg-[#F2F2F2] mb-4 flex items-center justify-center">
                                        {data.image ? (
                                            <img src={data.image} alt={data.name} className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105" />
                                        ) : (
                                            <i className="icon-image text-4xl text-gray-300"></i>
                                        )}
                                        
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10"></div>
                                        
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
                                                    className="w-full bg-black/95 backdrop-blur-sm text-white font-bold text-[10px] tracking-widest py-3 uppercase hover:bg-black transition-colors"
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
                                                className="w-full bg-white/95 backdrop-blur-sm text-black font-bold text-[10px] tracking-widest py-3 uppercase hover:bg-white transition-colors border border-transparent hover:border-black"
                                            >
                                                ADD TO CART
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <div className="flex justify-between items-start px-1 pb-2 mt-2">
                                        <div className="flex flex-col text-left pr-4">
                                            <h3 className="font-serif text-sm font-bold text-black mb-1 capitalize tracking-wide line-clamp-1">{data.name}</h3>
                                            <p className="font-sans text-[10px] font-medium text-gray-500 uppercase tracking-widest">{data.category || 'Product'}</p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-bold text-black">{data.price}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                
                <div className="mt-12 text-center md:hidden">
                    <a href="products.html" className="inline-flex items-center gap-2 text-xs font-bold text-black uppercase tracking-widest hover:text-gray-500 transition-colors border-b border-black hover:border-gray-500 pb-1">
                        View Archive <i className="icon-arrow-right"></i>
                    </a>
                </div>
            </div>
        </section>
    );
}