function Header() {
    const [isScrolled, setIsScrolled] = React.useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
    const [searchOpen, setSearchOpen] = React.useState(false);
    const [searchValue, setSearchValue] = React.useState('');
    const [cartCount, setCartCount] = React.useState(0);
    const [showVault, setShowVault] = React.useState(false);
    const [isAuthorized, setIsAuthorized] = React.useState(false);
    const [isVerifying, setIsVerifying] = React.useState(false);
    const [searchResults, setSearchResults] = React.useState([]);
    const searchInputRef = React.useRef(null);
    const mobileSearchInputRef = React.useRef(null);

    React.useEffect(() => {
        if (searchOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setSearchOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [searchOpen]);

    React.useEffect(() => {
        try {
            if (searchValue.trim() === '') {
                setSearchResults([]);
                return;
            }
            const query = searchValue.toLowerCase();
            let localProducts = [];
            try {
                localProducts = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]');
            } catch(e) {}
            
            const allProducts = localProducts;
            
            const results = allProducts.filter(p => {
                try {
                    const data = p.objectData || p;
                    const name = data.name || '';
                    const category = data.category || '';
                    const description = data.description || '';
                    
                    return name.toLowerCase().includes(query) || 
                           category.toLowerCase().includes(query) ||
                           description.toLowerCase().includes(query);
                } catch (e) {
                    return false;
                }
            });
            
            setSearchResults(results);
        } catch (error) {
            console.error('Search filtering error:', error);
            setSearchResults([]);
        }
    }, [searchValue]);

    const handleSearchChange = (e) => {
        const val = e.target.value;
        setSearchValue(val);
        
        if (val.toLowerCase() === 'open sam') {
            window.location.href = 'admin.html';
            return;
        }
        
        // Dispatch event so ProductsPage can filter live without refreshing
        window.dispatchEvent(new CustomEvent('liveSearch', { detail: val }));
    };

    const handleSearchCommand = (e) => {
        if (e.key === 'Enter') {
            if (searchValue.trim()) {
                window.location.href = `products.html?search=${encodeURIComponent(searchValue.trim())}`;
            }
        }
    };

    React.useEffect(() => {
        const checkUser = () => {
            setIsAuthorized(localStorage.getItem('qryntox_isAuthorized') === 'true');
        };
        checkUser();
        window.addEventListener('storage', checkUser);
        window.addEventListener('vaultAuthChanged', checkUser);
        return () => {
            window.removeEventListener('storage', checkUser);
            window.removeEventListener('vaultAuthChanged', checkUser);
        };
    }, []);

    React.useEffect(() => {
        const updateCount = () => {
            if (window.CartManager) {
                const items = window.CartManager.getItems();
                setCartCount(items.reduce((sum, item) => sum + item.quantity, 0));
            }
        };
        window.addEventListener('cartUpdated', updateCount);
        updateCount();
        return () => window.removeEventListener('cartUpdated', updateCount);
    }, []);

    React.useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${mobileMenuOpen ? 'bg-white' : ''}`} data-name="header" data-file="components/Header.js">
            {/* Top Bar */}
            <div className="bg-black text-white text-[9px] md:text-[10px] text-center py-2 tracking-[0.3em] md:tracking-[0.4em] uppercase font-sans">
                THRISSUR / KERALA / COLLECTION
            </div>

            {/* Main Navigation */}
            <div className={`transition-all duration-300 ${isScrolled || mobileMenuOpen ? 'bg-white shadow-sm py-4' : 'bg-transparent py-6'}`}>
                <div className="container mx-auto px-4 md:px-6 flex items-center justify-between relative">
                    
                    {/* Left: Primary Nav (Desktop) */}
                    <nav className="hidden md:flex flex-1 items-center gap-8 text-black relative z-10">
                        <a href="products.html" className="font-sans font-bold text-[11px] tracking-[0.15em] uppercase hover:opacity-60 transition-opacity">SHOP</a>
                        <a href="about.html" className="font-sans font-bold text-[11px] tracking-[0.15em] uppercase hover:opacity-60 transition-opacity">ABOUT</a>
                        <a href="#ethics" className="font-sans font-bold text-[11px] tracking-[0.15em] uppercase hover:opacity-60 transition-opacity" onClick={(e) => {
                            if(window.location.pathname.indexOf('index.html') === -1 && window.location.pathname !== '/' && window.location.pathname !== '') {
                                window.location.href = 'index.html#ethics';
                            } else {
                                e.preventDefault();
                                document.getElementById('ethics')?.scrollIntoView({ behavior: 'smooth' });
                            }
                        }}>ETHICS</a>
                    </nav>

                    {/* Center: Logo */}
                    <div className="flex-shrink-0 absolute left-1/2 -translate-x-1/2 z-0">
                        <a href="index.html" className="text-xl md:text-3xl font-serif font-bold tracking-[0.15em] uppercase hover:opacity-60 transition-opacity text-black whitespace-nowrap">
                            QRYNTOX
                        </a>
                    </div>

                    {/* Right: Utility Nav & Mobile Toggle */}
                    <div className="flex flex-1 items-center justify-end gap-4 md:gap-6 text-black relative z-10">
                        <div className="hidden md:flex items-center gap-6">
                            <button className="hover:opacity-60 transition-opacity" aria-label="Search" onClick={() => setSearchOpen(true)}>
                                <i className="icon-search text-xl"></i>
                            </button>
                        </div>
                        
                        <button onClick={() => window.dispatchEvent(new CustomEvent('openCart', { detail: { mode: 'full' } }))} className="hover:opacity-60 transition-opacity relative ml-4" aria-label="Cart">
                            <i className="icon-shopping-bag text-xl"></i>
                            {cartCount > 0 && (
                                <span className="absolute -top-1.5 -right-2 text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center bg-black text-white">
                                    {cartCount}
                                </span>
                            )}
                        </button>
                        
                        {/* Mobile Hamburger */}
                        <button 
                            className="md:hidden p-2 hover:opacity-60 transition-opacity"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Menu"
                        >
                            <i className={`text-2xl ${mobileMenuOpen ? 'icon-x' : 'icon-menu'}`}></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Nav Dropdown */}
            {mobileMenuOpen && (
                <div className="md:hidden absolute top-full left-0 right-0 bg-white border-t border-gray-200 animate-slide-down shadow-xl text-black">
                    <div className="flex flex-col px-6 py-8 gap-8 items-center">
                        <a href="products.html" className="font-sans text-sm font-bold uppercase tracking-[0.15em]">SHOP</a>
                        <a href="about.html" className="font-sans text-sm font-bold uppercase tracking-[0.15em]">ABOUT</a>
                        <a href="#ethics" onClick={() => setMobileMenuOpen(false)} className="font-sans text-sm font-bold uppercase tracking-[0.15em]">ETHICS</a>
                        <div className="h-px w-full bg-gray-100 my-2"></div>
                        <div className="flex flex-col gap-6 pt-2 w-full">
                            <button onClick={() => { setMobileMenuOpen(false); setSearchOpen(true); }} className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.15em] w-full py-4 border border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors text-black">
                                <i className="icon-search"></i> SEARCH ARCHIVE
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <VaultModal isOpen={showVault} onClose={() => setShowVault(false)} />
            
            {isVerifying && (
                <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-white text-black animate-fade-in">
                    <i className="icon-loader animate-spin text-3xl mb-6 text-gray-300"></i>
                    <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-gray-500">Verifying Credentials...</p>
                </div>
            )}

            {/* Global Search Overlay */}
            {searchOpen && (
                <div className="fixed inset-0 z-[1000] bg-white/95 backdrop-blur-md animate-fade-in flex flex-col overflow-hidden text-black">
                    <div className="container mx-auto px-4 md:px-8 py-6 md:py-8 flex items-center justify-between border-b border-gray-200">
                        <i className="icon-search text-2xl text-gray-400 hidden md:block"></i>
                        <input 
                            ref={searchInputRef}
                            type="text" 
                            className="w-full bg-transparent text-2xl md:text-5xl font-serif px-2 md:px-6 outline-none text-black placeholder-gray-300"
                            placeholder="Search artifacts..."
                            value={searchValue}
                            onChange={handleSearchChange}
                        />
                        <div className="flex items-center gap-4">
                            <span className="hidden md:inline text-[10px] font-bold text-gray-400 uppercase tracking-widest border border-gray-200 px-2 py-1 rounded">ESC</span>
                            <button onClick={() => setSearchOpen(false)} className="text-black hover:opacity-60 transition-opacity p-2">
                                <i className="icon-x text-3xl"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div className="container mx-auto px-6 py-8 flex-1 overflow-y-auto">
                        {searchValue.trim() !== '' ? (
                            searchResults.length > 0 ? (
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 md:gap-8">
                                    {searchResults.map(res => (
                                        <a key={res.objectId} href={`product.html?id=${res.objectId}`} className="group block flex flex-col h-full bg-white border border-transparent hover:border-gray-200 transition-colors p-2 rounded-sm">
                                            <div className="aspect-[3/4] bg-gray-100 mb-4 overflow-hidden relative">
                                                {res.objectData.image ? (
                                                    <img src={res.objectData.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center"><i className="icon-image text-gray-300 text-3xl"></i></div>
                                                )}
                                            </div>
                                            <div className="flex flex-col flex-1">
                                                <h3 className="text-xs md:text-sm font-bold text-black uppercase tracking-wide line-clamp-2 leading-snug">{res.objectData.name}</h3>
                                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1 mb-2">{res.objectData.category || 'Product'}</p>
                                                <p className="text-xs font-bold text-black mt-auto">{res.objectData.price}</p>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-32">
                                    <i className="icon-search text-5xl text-gray-200 mb-4"></i>
                                    <p className="font-serif text-2xl text-gray-500 italic">No artifacts found matching "{searchValue}"</p>
                                </div>
                            )
                        ) : (
                            <div className="text-center py-32">
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Type to search for products, categories, or keywords</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
            
        </header>
    );
}
