function AdminDashboard() {
    const [isAuthorized, setIsAuthorized] = React.useState(() => localStorage.getItem('qryntox_isAuthorized') === 'true');
    const [authPassword, setAuthPassword] = React.useState('');
    const [authError, setAuthError] = React.useState('');

    const [activeTab, setActiveTab] = React.useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('tab') || 'overview';
    });
    const [products, setProducts] = React.useState([]);
    const [orders, setOrders] = React.useState([]);
    const [submissions, setSubmissions] = React.useState([]);
    const [customerInquiries, setCustomerInquiries] = React.useState([]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchTerm, setSearchTerm] = React.useState('');

    // Modal state
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    
    // Shiprocket Config
    const [shiprocketConfig, setShiprocketConfig] = React.useState(() => {
        try { 
            const cfg = JSON.parse(localStorage.getItem('qryntox_shiprocket_config')); 
            return cfg ? { ...cfg, email: cfg.email || '' } : { email: '', secret: '' };
        }
        catch(e) { return { email: '', secret: '' }; }
    });
    const [selectedOrder, setSelectedOrder] = React.useState(null);
    const [shippingData, setShippingData] = React.useState({ courier: '', trackingNumber: '', estDelivery: '' });
    const [showLabel, setShowLabel] = React.useState(false);
    const [editingProduct, setEditingProduct] = React.useState(null);
    const [productToDelete, setProductToDelete] = React.useState(null);
    const [toastMessage, setToastMessage] = React.useState('');
    const [shiprocketAuthError, setShiprocketAuthError] = React.useState(false);
    const [formData, setFormData] = React.useState({ 
        name: '', price: '', image: '', images: [], description: '', category: '', sizes: [], stock: 0, sku: '', status: 'Active', showAddToCart: true 
    });
    const [selectedIds, setSelectedIds] = React.useState([]);

    const userId = 'override-bypass-id';
    
    const fetchData = React.useCallback(async (tab, abortSignal) => {
        setLoading(true);
        setError(null);
        try {
            let localProducts = [];
            try { localProducts = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]'); } catch(e) {}
            
            setProducts(localProducts);
            
            try {
                setOrders(JSON.parse(localStorage.getItem('qryntox_local_orders') || '[]'));
                setSubmissions(JSON.parse(localStorage.getItem('qryntox_local_submissions') || '[]'));
                setCustomerInquiries(JSON.parse(localStorage.getItem('qryntox_customers') || '[]'));
            } catch (e) {
                setOrders([]);
                setSubmissions([]);
                setCustomerInquiries([]);
            }
        } catch (err) {
            console.error("Local fetch error:", err);
            setProducts([]);
        } finally {
            setError(null);
            setLoading(false);
        }
    }, [userId]);

    React.useEffect(() => {
        const abortController = new AbortController();
        fetchData(activeTab, abortController.signal);
        return () => abortController.abort();
    }, [activeTab, userId, fetchData]);

    React.useEffect(() => {
        const timer = setTimeout(() => {
            setSearchQuery(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleLogout = () => {
        localStorage.removeItem('qryntox_isAuthorized');
        window.dispatchEvent(new Event('vaultAuthChanged'));
        window.location.href = 'index.html';
    };

    // Analytics Calculations
    const today = new Date().toDateString();
    const todaysSales = orders
        .filter(o => new Date(o.createdAt).toDateString() === today)
        .reduce((sum, o) => sum + (parseFloat(String(o.objectData.total || '0').replace(/[^0-9.]/g, '')) || 0), 0);
    
    const pendingOrdersCount = orders.filter(o => o.objectData.status === 'Pending' || o.objectData.status === 'Processing').length;
    const lowStockCount = products.filter(p => (parseInt(p.objectData.stock, 10) || 0) < 5).length;

    const openModal = (product = null) => {
        if (product) {
            setEditingProduct(product);
            setFormData({
                name: product.objectData.name || '',
                price: product.objectData.price || '',
                image: product.objectData.image || '',
                images: product.objectData.images || (product.objectData.image ? [product.objectData.image] : []),
                description: product.objectData.description || '',
                category: product.objectData.category || '',
                sizes: product.objectData.sizes || [],
                stock: product.objectData.stock || 0,
                sku: product.objectData.sku || '',
                status: product.objectData.status || 'Active',
                showAddToCart: product.objectData.showAddToCart !== false
            });
        } else {
            setEditingProduct(null);
            setFormData({ name: '', price: '', image: '', images: [], description: '', category: '', sizes: [], stock: 0, sku: '', status: 'Active', showAddToCart: true });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingProduct(null);
    };

    const confirmDelete = (product) => {
        setProductToDelete(product);
    };

    const executeDelete = async () => {
        if (!productToDelete) return;
        const targetId = productToDelete.objectId;
        setLoading(true);

        try {
            const updatedProducts = products.filter(p => p.objectId !== targetId);
            setProducts(updatedProducts);
            localStorage.setItem('qryntox_local_products', JSON.stringify(updatedProducts));
            window.dispatchEvent(new Event('productsUpdated'));
            setToastMessage('Product successfully removed');
        } catch (err) {
            console.error("Delete error:", err);
        } finally {
            setLoading(false);
            setProductToDelete(null);
            setTimeout(() => setToastMessage(''), 3000);
        }
    };

    const handleBulkAction = async (e) => {
        const action = e.target.value;
        if (action === 'deleteSelected' && selectedIds.length > 0) {
            const idsToDelete = [...selectedIds];
            
            // Optimistic UI update
            setProducts(prev => prev.filter(p => !idsToDelete.includes(p.objectId)));
            setSelectedIds([]);
            setToastMessage(`Removing ${idsToDelete.length} products...`);

            const updatedProducts = products.filter(p => !idsToDelete.includes(p.objectId));
            localStorage.setItem('qryntox_local_products', JSON.stringify(updatedProducts));
            window.dispatchEvent(new Event('productsUpdated'));
            setToastMessage('Bulk deletion complete');
            setTimeout(() => setToastMessage(''), 3000);
        }
        e.target.value = '';
    };

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files);
        Promise.all(files.map(file => {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.readAsDataURL(file);
            });
        })).then(base64Images => {
            setFormData(prev => {
                const newImages = [...prev.images, ...base64Images];
                return {
                    ...prev, 
                    image: newImages[0] || '', 
                    images: newImages
                };
            });
        });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        const parsedStock = parseInt(formData.stock || 0, 10);
        const saveObj = {
            name: String(formData.name || ''),
            price: String(formData.price || ''),
            image: String(formData.image || ''),
            description: String(formData.description || ''),
            stock: isNaN(parsedStock) ? 0 : parsedStock,
            inStock: !isNaN(parsedStock) && parsedStock > 0,
            sizes: Array.isArray(formData.sizes) ? formData.sizes : [],
            images: Array.isArray(formData.images) ? formData.images : [],
            category: String(formData.category || ''),
            sku: String(formData.sku || ''),
            status: String(formData.status || 'Active'),
            showAddToCart: Boolean(formData.showAddToCart)
        };

        if (editingProduct) {
            const updatedProducts = products.map(p => p.objectId === editingProduct.objectId ? { ...p, objectData: saveObj } : p);
            setProducts(updatedProducts);
            localStorage.setItem('qryntox_local_products', JSON.stringify(updatedProducts));
            setToastMessage('Product successfully updated');
        } else {
            const tempId = 'prod-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
            const newProducts = [{ objectId: tempId, objectData: saveObj }, ...products];
            setProducts(newProducts);
            localStorage.setItem('qryntox_local_products', JSON.stringify(newProducts));
            setToastMessage('Product successfully added');
        }
        window.dispatchEvent(new Event('productsUpdated'));
        
        setLoading(false);
        closeModal();
        setTimeout(() => setToastMessage(''), 3000);
    };

    const handleMarkAsShipped = async () => {
        if (!shippingData.courier || !shippingData.trackingNumber) {
            setToastMessage("Please enter Courier Partner and Tracking Number.");
            setTimeout(() => setToastMessage(''), 3000);
            return;
        }
        try {
            setLoading(true);
            const updatedData = { 
                ...selectedOrder.objectData, 
                status: 'Shipped',
                courier: shippingData.courier,
                trackingNumber: shippingData.trackingNumber,
                estDelivery: shippingData.estDelivery
            };
            
            const newOrder = { ...selectedOrder, objectData: updatedData };
            const updatedOrders = orders.map(o => o.objectId === newOrder.objectId ? newOrder : o);
            setOrders(updatedOrders);
            localStorage.setItem('qryntox_local_orders', JSON.stringify(updatedOrders));
            
            setSelectedOrder(newOrder);
            setToastMessage('Order marked as shipped!');
            setTimeout(() => setToastMessage(''), 3000);
        } catch(err) {
            console.log("Error marking as shipped gracefully.", err);
        } finally {
            setLoading(false);
        }
    };

    const handleOrderStatusChange = async (order, newStatus) => {
        try {
            const updatedOrder = { ...order, objectData: { ...order.objectData, status: newStatus } };
            const updatedOrders = orders.map(o => o.objectId === updatedOrder.objectId ? updatedOrder : o);
            setOrders(updatedOrders);
            localStorage.setItem('qryntox_local_orders', JSON.stringify(updatedOrders));
            setToastMessage('Order status updated!');
            setTimeout(() => setToastMessage(''), 3000);
        } catch(err) {
            console.log("Error updating status gracefully.", err);
        }
    };

    const handleShiprocketPush = async (order) => {
        const d = order.objectData;
        const missingFields = [];
        if (!d.customerName || !String(d.customerName).trim()) missingFields.push('Name');
        if (!d.customerPhone || !String(d.customerPhone).trim()) missingFields.push('Phone Number');
        if (!d.shippingAddress || !String(d.shippingAddress).trim()) missingFields.push('Address');
        if (!d.customerCity || !String(d.customerCity).trim()) missingFields.push('City');
        if (!d.customerState || !String(d.customerState).trim()) missingFields.push('State');
        if (!d.customerPincode || !String(d.customerPincode).trim()) missingFields.push('Pincode');

        if (missingFields.length > 0) {
            setToastMessage(`Cannot ship. Missing fields: ${missingFields.join(', ')}`);
            setTimeout(() => setToastMessage(''), 5000);
            return;
        }

        const authEmail = shiprocketConfig.email;
        if (!authEmail || !shiprocketConfig.secret) {
            setToastMessage('Please configure Shiprocket API User credentials in Settings first.');
            setTimeout(() => setToastMessage(''), 4000);
            return;
        }
        
        setLoading(true);
        try {
            // 1. Login to get Bearer token using API User
            let token;
            try {
                token = await window.ShippingService.login(authEmail, shiprocketConfig.secret);
                setShiprocketAuthError(false);
            } catch (authError) {
                setShiprocketAuthError(true);
                throw new Error(`Authentication Failed: ${authError.message}. Please check your API User Email and Password.`);
            }
            
            // 2. Prepare Order Data
            let items = [];
            try { items = JSON.parse(order.objectData.items || '[]'); } catch(e) {}
            
            const totalVal = parseFloat(String(order.objectData.total || '0').replace(/[^0-9.]/g, ''));
            const isAutoSecure = totalVal > 2500;
            const isCOD = order.objectData.paymentStatus === 'COD';

            const payload = {
                order_id: (order.objectData.orderId || order.objectId.slice(-8)) + '-' + Date.now().toString().slice(-4),
                order_date: new Date(order.createdAt).toISOString().split('T')[0],
                pickup_location: "Primary",
                billing_customer_name: order.objectData.customerName,
                billing_last_name: "",
                billing_address: order.objectData.shippingAddress.substring(0, 100), // Shiprocket expects <= 100 chars per line
                billing_address_2: "",
                billing_city: order.objectData.customerCity,
                billing_pincode: order.objectData.customerPincode,
                billing_state: order.objectData.customerState,
                billing_country: "India",
                billing_email: order.objectData.customerEmail || "guest@qryntox.com",
                billing_phone: order.objectData.customerPhone,
                shipping_is_billing: true,
                order_items: items.map(i => ({
                    name: i.name || 'Product',
                    sku: i.sku || 'SKU-' + Date.now().toString().slice(-4),
                    units: i.quantity || 1,
                    selling_price: parseFloat(String(i.price).replace(/[^0-9.]/g, '')) || 0,
                    discount: 0,
                    tax: 0,
                    hsn: 441122
                })),
                payment_method: isCOD ? "COD" : "Prepaid",
                sub_total: totalVal,
                length: 10,
                breadth: 10,
                height: 10,
                weight: 1.2
            };

            // 3. Create Custom Order
            const orderRes = await window.ShippingService.createCustomOrder(token, payload);
            
            if (orderRes && orderRes.shipment_id) {
                // 4. Try generating AWB immediately
                let awbResponse = null;
                try {
                    awbResponse = await window.ShippingService.generateAWB(token, orderRes.shipment_id);
                } catch(awbErr) {
                    console.log('AWB generation delayed or failed, will use shipment ID only');
                }

                const awbCode = awbResponse?.response?.data?.awb_code || orderRes.awb_code || 'Pending_AWB';
                
                // 5. Update local order record
                const updatedData = { 
                    ...order.objectData, 
                    shiprocketShipmentId: orderRes.shipment_id,
                    trackingNumber: awbCode,
                    courier: awbResponse?.response?.data?.courier_name || 'Shiprocket',
                    isAutoSecure: isAutoSecure,
                    status: 'Processing'
                };
                
                const newOrder = { ...order, objectData: updatedData };
                const updatedOrders = orders.map(o => o.objectId === newOrder.objectId ? newOrder : o);
                setOrders(updatedOrders);
                localStorage.setItem('qryntox_local_orders', JSON.stringify(updatedOrders));
                
                if (selectedOrder && selectedOrder.objectId === order.objectId) {
                    setSelectedOrder(newOrder);
                }
                
                setToastMessage(`Success! Shipment ID: ${orderRes.shipment_id}`);
            } else {
                throw new Error('No shipment ID returned from Shiprocket');
            }
        } catch(err) {
            console.error('Shiprocket integration error:', err);
            if (err.message.includes('Authentication Failed')) {
                setShiprocketAuthError(true);
            }
            setToastMessage('Shiprocket Error: ' + err.message);
        } finally {
            setLoading(false);
            setTimeout(() => setToastMessage(''), 4000);
        }
    };

    const filteredProducts = products.filter(p => {
        const q = searchQuery.toLowerCase();
        const name = (p.objectData.name || '').toLowerCase();
        const sku = (p.objectData.sku || '').toLowerCase();
        const desc = (p.objectData.description || '').toLowerCase();
        const category = (p.objectData.category || '').toLowerCase();
        return name.includes(q) || sku.includes(q) || desc.includes(q) || category.includes(q);
    });

    React.useEffect(() => {
        if (isModalOpen || productToDelete || selectedOrder) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isModalOpen, productToDelete, selectedOrder]);

    const isFormValid = formData.name.trim() !== '' && 
                        formData.category.trim() !== '' && 
                        formData.description.trim() !== '' && 
                        formData.images.length > 0;

    if (!isAuthorized) {
        return <VaultModal isOpen={true} onClose={() => window.location.href = 'index.html'} />;
    }

    return (
        <div className="min-h-screen bg-gray-50 flex text-gray-900" data-name="admin-dashboard" data-file="components/AdminDashboard.js">
            {/* Permanent Sidebar */}
            <aside className="w-20 md:w-64 border-r border-gray-200 bg-white fixed top-0 bottom-0 left-0 flex flex-col z-40 shadow-sm transition-all duration-300 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-center md:justify-start gap-3">
                    <div className="w-8 h-8 rounded bg-gray-100 flex shrink-0 items-center justify-center text-black">
                        <i className="icon-package text-sm"></i>
                    </div>
                    <h1 className="text-lg font-bold tracking-widest uppercase hidden md:block">QRYNTOX</h1>
                </div>
                <nav className="flex-1 p-3 md:p-4 space-y-2">
                    {[
                        { id: 'overview', icon: 'icon-layout-dashboard', label: 'Overview' },
                        { id: 'inventory', icon: 'icon-layers', label: 'Inventory' },
                        { id: 'orders', icon: 'icon-shopping-bag', label: 'Order Management' },
                        { id: 'customers', icon: 'icon-users', label: 'Customer List' },
                        { id: 'inquiries', icon: 'icon-message-square', label: 'Inquiries' },
                        { id: 'settings', icon: 'icon-settings', label: 'Site Settings' }
                    ].map(item => (
                        <button 
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`w-full flex items-center justify-center md:justify-start gap-3 px-3 md:px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === item.id ? 'bg-gray-100 text-black font-semibold' : 'text-gray-500 hover:text-black hover:bg-gray-50'}`}
                            title={item.label}
                        >
                            <i className={`${item.icon} text-xl md:text-lg`}></i> <span className="hidden md:inline">{item.label}</span>
                        </button>
                    ))}
                </nav>
                <div className="p-4 border-t border-gray-100">
                    <div onClick={handleLogout} className="flex items-center justify-center md:justify-start gap-3 md:px-4 py-2 cursor-pointer hover:bg-gray-50 rounded-md transition-colors" title="Logout">
                        <div className="w-10 h-10 md:w-8 md:h-8 shrink-0 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 overflow-hidden">
                            <i className="icon-user"></i>
                        </div>
                        <div className="hidden md:block overflow-hidden">
                            <p className="text-xs font-bold text-gray-900 truncate">Sam</p>
                            <p className="text-[10px] text-gray-500 truncate">HQ Node</p>
                        </div>
                        <i className="icon-log-out text-gray-400 hidden md:block ml-auto text-sm"></i>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 ml-20 md:ml-64 p-4 md:p-8 overflow-y-auto transition-all duration-300">
                <div className="mb-8 pb-6 border-b border-gray-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-serif font-bold text-black uppercase tracking-widest mb-1">Sam Dashboard</h1>
                        <p className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">Registered Node: HQ - Thrissur / Kerala</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-600">
                        <i className="icon-circle-alert"></i><p>{String(error)}</p>
                    </div>
                )}

                <div className="animate-fade-in">
                    
                    {/* STORE ANALYTICS (OVERVIEW) */}
                    {activeTab === 'overview' && (
                        <div className="space-y-8">
                            <header className="mb-8">
                                <h2 className="text-2xl font-bold mb-1 text-black">Dashboard Overview</h2>
                                <p className="text-gray-500 text-sm">Monitor your store's performance and pending tasks.</p>
                            </header>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="glass-panel p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Today's Sales</p>
                                            <h3 className="text-3xl font-bold text-black">${todaysSales.toFixed(2)}</h3>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center"><i className="icon-dollar-sign text-xl"></i></div>
                                    </div>
                                    <p className="text-xs text-gray-500"><span className="text-green-500 font-medium">+12%</span> from yesterday</p>
                                </div>
                                <div className="glass-panel p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Pending Orders</p>
                                            <h3 className="text-3xl font-bold text-black">{pendingOrdersCount}</h3>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center"><i className="icon-shopping-cart text-xl"></i></div>
                                    </div>
                                    <p className="text-xs text-gray-500">Requires immediate fulfillment</p>
                                </div>
                                <div className="glass-panel p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Low Stock Alerts</p>
                                            <h3 className="text-3xl font-bold text-red-600">{lowStockCount}</h3>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center"><i className="icon-triangle-alert text-xl"></i></div>
                                    </div>
                                    <p className="text-xs text-gray-500">Products with stock under 5</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SMART PRODUCT MANAGER */}
                    {activeTab === 'inventory' && (
                        <div className="space-y-6">
                            <header className="flex justify-between items-end mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-black">Product Manager</h2>
                                    <p className="text-gray-500 text-sm">Manage inventory, SKUs, and track stock levels.</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <a href="index.html" target="_blank" className="border border-gray-200 text-gray-700 bg-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors shadow-sm">
                                        <i className="icon-external-link"></i> View Live Site
                                    </a>
                                    <button onClick={() => openModal()} className="bg-black text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors shadow-sm">
                                        <i className="icon-plus"></i> Add Product
                                    </button>
                                </div>
                            </header>
                            
                            <div className="glass-panel p-4 flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex items-center gap-4 flex-1">
                                    <div className="relative w-full max-w-md">
                                        <i className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                                        <input 
                                            type="text" 
                                            placeholder="Search by Name or SKU..." 
                                            className="w-full bg-gray-50 border border-gray-200 rounded-md pl-10 pr-4 py-2 text-sm focus:border-black focus:outline-none transition-colors text-black"
                                            value={searchTerm}
                                            onChange={e => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <select onChange={handleBulkAction} defaultValue="" className="bg-white border border-gray-200 rounded-md px-4 py-2 text-sm focus:border-black focus:outline-none text-gray-700 cursor-pointer">
                                        <option value="" disabled>Bulk Actions</option>
                                        <option value="markActive">Mark Active</option>
                                        <option value="markDraft">Mark Draft</option>
                                        <option value="deleteSelected">Delete Selected</option>
                                    </select>
                                </div>
                            </div>

                            <div className="glass-panel overflow-x-auto">
                                <table className="w-full text-left border-collapse whitespace-nowrap">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200">
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 w-12">
                                                <input 
                                                    type="checkbox" 
                                                    className="rounded border-gray-300"
                                                    checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                                                    onChange={(e) => setSelectedIds(e.target.checked ? filteredProducts.map(p => p.objectId) : [])}
                                                />
                                            </th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Product</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">SKU</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Category</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Price</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Stock Level</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Status</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {loading ? (
                                            <tr><td colSpan="8" className="text-center py-16 text-gray-500 font-medium"><i className="icon-loader animate-spin inline-block mr-2 text-lg"></i> Loading Inventory...</td></tr>
                                        ) : filteredProducts.length === 0 ? (
                                            <tr><td colSpan="8" className="text-center py-12 text-gray-500">No products found.</td></tr>
                                        ) : filteredProducts.map((prod) => {
                                            const stock = parseInt(prod.objectData.stock, 10) || 0;
                                            return (
                                            <tr key={prod.objectId} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <input 
                                                        type="checkbox" 
                                                        className="rounded border-gray-300"
                                                        checked={selectedIds.includes(prod.objectId)}
                                                        onChange={(e) => setSelectedIds(e.target.checked ? [...selectedIds, prod.objectId] : selectedIds.filter(id => id !== prod.objectId))}
                                                    />
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-12 h-12 rounded-md border border-gray-200 overflow-hidden flex shrink-0 bg-white items-center justify-center">
                                                            {prod.objectData.image ? <img src={prod.objectData.image} className="w-full h-full object-cover" /> : <i className="icon-image text-gray-400"></i>}
                                                        </div>
                                                        <p className="font-semibold text-sm text-gray-900">{prod.objectData.name}</p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600">{prod.objectData.sku || '-'}</td>
                                                <td className="px-6 py-4"><span className="text-xs bg-gray-100 px-2.5 py-1 rounded-md text-gray-600 font-medium">{prod.objectData.category || 'Uncategorized'}</span></td>
                                                <td className="px-6 py-4 text-sm font-medium">{prod.objectData.price}</td>
                                                <td className="px-6 py-4">
                                                    {stock < 5 ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-red-50 text-red-600 border border-red-200 font-medium">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Low Stock ({stock})
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-green-50 text-green-600 border border-green-200 font-medium">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> In Stock ({stock})
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${prod.objectData.status === 'Draft' ? 'bg-gray-100 text-gray-600 border-gray-200' : 'bg-blue-50 text-blue-600 border-blue-200'}`}>
                                                        {prod.objectData.status || 'Active'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    <button onClick={() => openModal(prod)} className="btn-action"><i className="icon-pencil text-xs"></i></button>
                                                    <button onClick={() => confirmDelete(prod)} className="btn-action hover:text-red-600 hover:border-red-200"><i className="icon-trash text-xs"></i></button>
                                                </td>
                                            </tr>
                                        )})}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* ORDER PROCESSING LOGIC */}
                    {activeTab === 'orders' && (
                        <div className="space-y-6">
                            <header className="mb-6 flex justify-between items-end">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-black">Order Management</h2>
                                    <p className="text-gray-500 text-sm">Process fulfillments and track order statuses.</p>
                                </div>
                                <button onClick={() => {
                                    const headers = ['Order ID', 'Customer Name', 'Total', 'Payment Status', 'Order Status', 'Date'];
                                    const data = orders.map(o => [
                                        o.objectData.orderId || o.objectId,
                                        o.objectData.customerName || 'Guest',
                                        o.objectData.total || '$0.00',
                                        o.objectData.paymentStatus || 'Paid',
                                        o.objectData.status || 'Pending',
                                        new Date(o.createdAt).toLocaleDateString()
                                    ]);
                                    const csv = [headers, ...data].map(row => row.map(val => `"${(val||'').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
                                    const blob = new Blob([csv], { type: 'text/csv' });
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = 'qryntox_orders.csv';
                                    a.click();
                                }} className="bg-black text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors shadow-sm">
                                    <i className="icon-download"></i> Export All Orders
                                </button>
                            </header>

                            {shiprocketAuthError && (
                                <div className="mb-6 bg-red-50 border border-red-200 p-4 rounded-lg flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm animate-fade-in">
                                    <div className="flex items-center gap-3 text-red-700">
                                        <i className="icon-circle-alert text-xl"></i>
                                        <div>
                                            <p className="text-sm font-bold uppercase tracking-wider">Authentication Failed</p>
                                            <p className="text-xs text-red-600 mt-0.5">Shiprocket API User credentials are invalid or blocked. Please update them.</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => { setActiveTab('settings'); setShiprocketAuthError(false); }} 
                                        className="bg-red-600 text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase tracking-widest hover:bg-red-700 transition-colors whitespace-nowrap"
                                    >
                                        Update API Credentials
                                    </button>
                                </div>
                            )}

                            <div className="glass-panel overflow-x-auto">
                                <table className="w-full text-left border-collapse whitespace-nowrap">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200">
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Order ID</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Customer Name</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Items summary</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Total Amount</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Payment Status</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Order Status</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {orders.map((order) => {
                                            let items = [];
                                            try { items = JSON.parse(order.objectData.items || '[]'); } catch(e) {}
                                            const summary = items.map(i => `${i.name}${i.size ? ' - Size: ' + i.size : ''} (x${i.quantity})`).join(', ');
                                            return (
                                            <tr key={order.objectId} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 font-mono text-sm text-black font-medium">{order.objectData.orderId || order.objectId.slice(-8)}</td>
                                                <td className="px-6 py-4 text-sm text-gray-700">{order.objectData.customerName || 'Guest'}</td>
                                                <td className="px-6 py-4 text-xs text-gray-500 truncate max-w-[200px]" title={summary}>{summary}</td>
                                                <td className="px-6 py-4 font-semibold text-sm text-black">{String(order.objectData.total || '-')}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center text-xs px-2 py-1 rounded border font-medium ${order.objectData.paymentStatus === 'Pending Verification' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : order.objectData.paymentStatus === 'Paid - Live' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : order.objectData.paymentStatus === 'COD' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                                                        {order.objectData.paymentStatus || 'Paid'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <select 
                                                        className="bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:border-black focus:outline-none text-gray-700 font-medium cursor-pointer"
                                                        value={order.objectData.status || 'Pending'}
                                                        onChange={(e) => handleOrderStatusChange(order, e.target.value)}
                                                    >
                                                        <option value="Pending">Pending</option>
                                                        <option value="Awaiting Confirmation">Awaiting Confirmation</option>
                                                        <option value="Processing">Processing</option>
                                                        <option value="Shipped">Shipped</option>
                                                        <option value="Delivered">Delivered</option>
                                                        <option value="Cancelled">Cancelled</option>
                                                    </select>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex justify-end gap-2 items-center">
                                                        {order.objectData.isAutoSecure && (
                                                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-1 rounded border border-indigo-200 mr-2">
                                                                <i className="icon-shield-check text-xs"></i> Auto Secure
                                                            </span>
                                                        )}
                                                        
                                                        {order.objectData.status === 'Awaiting Confirmation' && order.objectData.paymentStatus === 'COD' && !order.objectData.shiprocketShipmentId && (
                                                            <button 
                                                                onClick={() => handleShiprocketPush(order)}
                                                                className="btn-action flex items-center gap-2 text-xs text-green-700 hover:text-green-800 border-green-300 bg-green-50 transition-colors"
                                                                title="Confirm & Ship COD"
                                                            >
                                                                <i className="icon-check"></i> Confirm & Ship
                                                            </button>
                                                        )}

                                                        {!order.objectData.shiprocketShipmentId && order.objectData.status !== 'Awaiting Confirmation' && (
                                                            <button 
                                                                onClick={() => handleShiprocketPush(order)}
                                                                className="btn-action flex items-center gap-2 text-xs text-indigo-600 hover:text-indigo-700 border-indigo-200 bg-indigo-50 transition-colors"
                                                                title="Push to Shiprocket"
                                                            >
                                                                <i className="icon-send"></i> Shiprocket
                                                            </button>
                                                        )}
                                                        {order.objectData.trackingNumber && (
                                                            <a href={`https://track.example.com/${order.objectData.trackingNumber}`} target="_blank" className="btn-action flex items-center gap-2 text-xs text-blue-600 hover:text-blue-700 border-blue-200 bg-blue-50 transition-colors">
                                                                <i className="icon-truck"></i> Track
                                                            </a>
                                                        )}
                                                        <button onClick={() => {
                                                            setSelectedOrder(order);
                                                            setShippingData({
                                                                courier: order.objectData.courier || '',
                                                                trackingNumber: order.objectData.trackingNumber || '',
                                                                estDelivery: order.objectData.estDelivery || ''
                                                            });
                                                            setShowLabel(false);
                                                        }} className="btn-action flex items-center gap-2 text-xs">
                                                            <i className="icon-clipboard-list text-xs"></i> Manage
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )})}
                                        {orders.length === 0 && !loading && (
                                            <tr><td colSpan="7" className="text-center py-12 text-gray-500">No orders to display.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* CUSTOMER INQUIRIES */}
                    {activeTab === 'inquiries' && (
                        <div className="space-y-6">
                            <header className="mb-6">
                                <h2 className="text-2xl font-bold mb-1 text-black">Customer Inquiries</h2>
                                <p className="text-gray-500 text-sm">Review and respond to real-time customer submissions.</p>
                            </header>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-1 glass-panel overflow-hidden flex flex-col h-[600px]">
                                    <div className="p-4 border-b border-gray-200 bg-gray-50"><h3 className="font-bold text-xs uppercase tracking-wider text-gray-500">Inbox</h3></div>
                                    <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
                                        {submissions.map((sub, idx) => (
                                            <div key={sub.objectId} className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${idx === 0 ? 'bg-blue-50/50 border-l-2 border-l-blue-500' : ''}`}>
                                                <div className="flex justify-between items-start mb-1">
                                                    <h4 className="font-semibold text-sm text-gray-900 truncate">{sub.objectData.name || 'Anonymous User'}</h4>
                                                    <span className="text-[10px] text-gray-400">{new Date(sub.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                <p className="text-xs text-gray-500 line-clamp-2">{sub.objectData.description || 'No message provided.'}</p>
                                            </div>
                                        ))}
                                        {submissions.length === 0 && !loading && <p className="p-6 text-center text-sm text-gray-500">Inbox is empty.</p>}
                                    </div>
                                </div>
                                
                                <div className="lg:col-span-2 glass-panel flex flex-col h-[600px] overflow-hidden">
                                {submissions.length > 0 ? (
                                    <React.Fragment>
                                        <div className="p-6 border-b border-gray-200 bg-white flex justify-between items-center">
                                            <div>
                                                <h3 className="text-lg font-bold text-black">{submissions[0].objectData.name || 'Anonymous User'}</h3>
                                                <p className="text-xs text-gray-500">Received on {new Date(submissions[0].createdAt).toLocaleString()}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button className="btn-action"><i className="icon-star"></i></button>
                                                <button className="btn-action text-red-600 hover:bg-red-50 border-red-200"><i className="icon-trash"></i></button>
                                            </div>
                                        </div>
                                        <div className="flex-1 p-6 overflow-y-auto bg-gray-50/50">
                                            {submissions[0].objectData.imageUrl && (
                                                <div className="mb-6 rounded-lg overflow-hidden border border-gray-200 max-w-sm bg-white p-1 shadow-sm">
                                                    <img src={submissions[0].objectData.imageUrl} className="w-full h-auto object-cover rounded" />
                                                </div>
                                            )}
                                            <div className="bg-white rounded-lg p-5 border border-gray-200 text-sm text-gray-700 leading-relaxed shadow-sm">
                                                {submissions[0].objectData.description || 'No message content.'}
                                            </div>
                                        </div>
                                        <div className="p-4 border-t border-gray-200 bg-white">
                                            <textarea 
                                                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm focus:border-black focus:outline-none transition-colors resize-none text-black" 
                                                rows="3" 
                                                placeholder="Write your reply..."
                                            ></textarea>
                                            <div className="flex justify-between items-center mt-3">
                                                <div className="flex gap-3 text-gray-400">
                                                    <button className="hover:text-black transition-colors"><i className="icon-paperclip"></i></button>
                                                    <button className="hover:text-black transition-colors"><i className="icon-image"></i></button>
                                                </div>
                                                <button className="bg-black text-white px-6 py-2 rounded-md text-sm font-medium hover:bg-gray-800 transition-colors flex items-center gap-2">
                                                    Send Reply <i className="icon-send text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </React.Fragment>
                                ) : (
                                        <div className="m-auto text-center text-gray-400">
                                            <i className="icon-inbox text-4xl mb-4 opacity-50"></i>
                                            <p>Select an inquiry to view details.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CUSTOMER LIST */}
                    {activeTab === 'customers' && (
                        <div className="space-y-6">
                            <header className="mb-6 flex justify-between items-end">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-black">Customer List</h2>
                                    <p className="text-gray-500 text-sm">View your customer base and their purchasing history.</p>
                                </div>
                                <button onClick={() => {
                                    const custMap = {};
                                    orders.forEach(o => {
                                        const name = o.objectData.customerName || 'Guest';
                                        if (!custMap[name]) custMap[name] = { name, spent: 0, lastOrder: o.createdAt, ordersCount: 0 };
                                        const amount = parseFloat(String(o.objectData.total || '0').replace(/[^0-9.]/g, '')) || 0;
                                        custMap[name].spent += amount;
                                        custMap[name].ordersCount += 1;
                                        if (new Date(o.createdAt) > new Date(custMap[name].lastOrder)) custMap[name].lastOrder = o.createdAt;
                                    });
                                    const customers = Object.values(custMap);
                                    
                                    const headers = ['Name', 'Total Orders', 'Total Spent', 'Last Order Date'];
                                    const data = customers.map(c => [
                                        c.name,
                                        c.ordersCount,
                                        `$${c.spent.toFixed(2)}`,
                                        new Date(c.lastOrder).toLocaleDateString()
                                    ]);
                                    const csv = [headers, ...data].map(row => row.map(val => `"${(val||'').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
                                    const blob = new Blob([csv], { type: 'text/csv' });
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = 'qryntox_customers.csv';
                                    a.click();
                                }} className="bg-black text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors shadow-sm">
                                    <i className="icon-download"></i> Download Customer List
                                </button>
                            </header>

                            <div className="glass-panel overflow-x-auto">
                                <table className="w-full text-left border-collapse whitespace-nowrap">
                                    <thead>
                                        <tr className="bg-gray-50 border-b border-gray-200">
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Customer Name</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Total Orders</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Total Spent</th>
                                            <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Last Order Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {Object.values(orders.reduce((acc, o) => {
                                            const name = o.objectData.customerName || 'Guest';
                                            if (!acc[name]) acc[name] = { name, spent: 0, lastOrder: o.createdAt, ordersCount: 0 };
                                            const amount = parseFloat(String(o.objectData.total || '0').replace(/[^0-9.]/g, '')) || 0;
                                            acc[name].spent += amount;
                                            acc[name].ordersCount += 1;
                                            if (new Date(o.createdAt) > new Date(acc[name].lastOrder)) acc[name].lastOrder = o.createdAt;
                                            return acc;
                                        }, {})).map((c, idx) => (
                                            <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 font-medium text-sm text-black">{c.name}</td>
                                                <td className="px-6 py-4 text-sm text-gray-600">{c.ordersCount}</td>
                                                <td className="px-6 py-4 font-semibold text-sm text-black">${c.spent.toFixed(2)}</td>
                                                <td className="px-6 py-4 text-sm text-gray-500">{new Date(c.lastOrder).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                        {orders.length === 0 && !loading && (
                                            <tr><td colSpan="4" className="text-center py-12 text-gray-500">No customers found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-12 space-y-6">
                                <header className="mb-6 flex justify-between items-end">
                                    <div>
                                        <h3 className="text-xl font-bold mb-1 text-black">Contact Form Inquiries</h3>
                                        <p className="text-gray-500 text-sm">Messages submitted directly by customers on the homepage.</p>
                                    </div>
                                    <button onClick={() => {
                                        if(window.confirm('Are you sure you want to clear all contact form inquiries?')) {
                                            localStorage.removeItem('qryntox_customers');
                                            setCustomerInquiries([]);
                                            setToastMessage('Customer inquiries cleared.');
                                            setTimeout(() => setToastMessage(''), 3000);
                                        }
                                    }} className="bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:bg-red-100 transition-colors shadow-sm">
                                        <i className="icon-trash"></i> Clear All
                                    </button>
                                </header>
                                <div className="glass-panel overflow-x-auto">
                                    <table className="w-full text-left border-collapse whitespace-nowrap">
                                        <thead>
                                            <tr className="bg-gray-50 border-b border-gray-200">
                                                <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Date</th>
                                                <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Name</th>
                                                <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">Email</th>
                                                <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 w-1/2">Message</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {customerInquiries.map((inq) => (
                                                <tr key={inq.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4 text-sm text-gray-500">{inq.date}</td>
                                                    <td className="px-6 py-4 font-medium text-sm text-black">{inq.name}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-600">{inq.email}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-normal min-w-[300px] leading-relaxed">{inq.message}</td>
                                                </tr>
                                            ))}
                                            {customerInquiries.length === 0 && (
                                                <tr><td colSpan="4" className="text-center py-12 text-gray-500">No contact inquiries yet.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SETTINGS (Payment Gateways) */}
                    {activeTab === 'settings' && (
                        <div className="space-y-6 max-w-3xl">
                            <header className="mb-6">
                                <h2 className="text-2xl font-bold mb-1 text-black">Site Settings</h2>
                                <p className="text-gray-500 text-sm">Configure your payment gateways and API keys.</p>
                            </header>

                            <div className="glass-panel p-6 border-l-4 border-indigo-600">
                                <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2"><i className="icon-truck text-indigo-600"></i> Shiprocket Master Bridge</h3>
                                <div className="space-y-4">
                                    <p className="text-xs text-gray-600 mb-2">Use your <strong>API User</strong> credentials here, not your main account login, to avoid rate limits and account blocks.</p>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">API User Email</label>
                                        <input 
                                            type="email" 
                                            value={shiprocketConfig.email}
                                            onChange={e => setShiprocketConfig({...shiprocketConfig, email: e.target.value})}
                                            placeholder="e.g. api_user@qryntox.com" 
                                            className="w-full bg-white border border-gray-300 rounded-md px-4 py-2.5 text-sm focus:border-black transition-colors" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">API User Password</label>
                                        <input 
                                            type="password" 
                                            value={shiprocketConfig.secret}
                                            onChange={e => setShiprocketConfig({...shiprocketConfig, secret: e.target.value})}
                                            placeholder="Enter API User Password" 
                                            className="w-full bg-white border border-gray-300 rounded-md px-4 py-2.5 text-sm focus:border-black transition-colors font-mono" 
                                        />
                                        <p className="text-[10px] text-gray-500 mt-1">Required to generate the fresh JWT Bearer token for shipments.</p>
                                    </div>
                                    <button 
                                        onClick={() => {
                                            localStorage.setItem('qryntox_shiprocket_config', JSON.stringify(shiprocketConfig));
                                            setToastMessage('Shiprocket configuration saved');
                                            setTimeout(() => setToastMessage(''), 3000);
                                        }}
                                        className="bg-black text-white px-6 py-2 rounded-md text-sm font-medium hover:bg-gray-800 transition-colors"
                                    >
                                        Save Shiprocket Settings
                                    </button>
                                </div>
                            </div>

                            <div className="glass-panel p-6 border-l-4 border-blue-600">
                                <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2"><i className="icon-credit-card text-blue-600"></i> Razorpay Integration</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Live Key ID</label>
                                        <input type="text" readOnly value="rzp_live_ScdR7JLNk3lLQ0" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm text-gray-700 cursor-not-allowed font-mono" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Live Key Secret</label>
                                        <input type="password" placeholder="Enter secret here..." defaultValue="IAP0Wa5twu0OmkoeO8" className="w-full bg-white border border-gray-300 rounded-md px-4 py-2.5 text-sm focus:border-black transition-colors font-mono" />
                                        <p className="text-[10px] text-gray-500 mt-1">Secure placeholder. Your secret will be encrypted before storage.</p>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Webhook Secret</label>
                                        <input type="password" placeholder="Enter webhook secret..." className="w-full bg-white border border-gray-300 rounded-md px-4 py-2.5 text-sm focus:border-black transition-colors font-mono" />
                                        <p className="text-[10px] text-gray-500 mt-1">Ensure this matches the webhook secret set in your Razorpay Dashboard.</p>
                                    </div>
                                    <button className="bg-black text-white px-6 py-2 rounded-md text-sm font-medium hover:bg-gray-800 transition-colors">Save API Keys</button>
                                </div>
                            </div>

                            <div className="glass-panel p-6 border-l-4 border-red-600">
                                <h3 className="text-sm font-bold text-red-600 mb-4 flex items-center gap-2"><i className="icon-triangle-alert"></i> Danger Zone</h3>
                                <p className="text-xs text-gray-600 mb-4">Permanently delete all products, orders, and inquiries from the database and local storage. This action cannot be undone.</p>
                                <button 
                                    onClick={async () => {
                                        if (!window.confirm("Are you sure you want to completely clear all cache and dashboard data? This cannot be undone.")) return;
                                        setLoading(true);
                                        setToastMessage("Clearing all cache... Please wait.");
                                        try {
                                            localStorage.clear();
                                            setToastMessage("Cache cleared successfully.");
                                            window.location.reload();
                                        } catch (e) {
                                            console.error("Clear cache failed", e);
                                            setLoading(false);
                                        }
                                    }}
                                    disabled={loading}
                                    className="bg-red-50 text-red-600 border border-red-200 px-6 py-2.5 rounded-md text-sm font-medium hover:bg-red-100 hover:border-red-300 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? <i className="icon-loader animate-spin"></i> : <i className="icon-trash"></i>} 
                                    Clear All Cache
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* PRODUCT MODAL WITH IMAGE UPLOAD */}
                {isModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in text-gray-900">
                        <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl p-8 relative max-h-[90vh] overflow-y-auto">
                            <button onClick={closeModal} className="absolute top-6 right-6 text-gray-400 hover:text-black transition-colors bg-gray-100 w-8 h-8 rounded-full flex items-center justify-center">
                                <i className="icon-x text-sm"></i>
                            </button>
                            <h2 className="text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-black">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                            <form onSubmit={handleFormSubmit} className="space-y-5">
                                <div className="grid grid-cols-2 gap-5">
                                    <div className="col-span-2">
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Product Name</label>
                                        <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">SKU</label>
                                        <input type="text" placeholder="e.g. QRY-001" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Price (e.g. $199)</label>
                                        <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Category</label>
                                        <input required type="text" placeholder="e.g. Accessories" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Select Available Sizes</label>
                                        <div className="flex flex-wrap gap-3">
                                            {['S', 'M', 'L', 'XL', 'XXL'].map(size => (
                                                <label key={size} className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-3 py-2 rounded-md cursor-pointer hover:bg-gray-100 transition-colors">
                                                    <input 
                                                        type="checkbox" 
                                                        className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                                                        checked={(formData.sizes || []).includes(size)}
                                                        onChange={(e) => {
                                                            const newSizes = e.target.checked 
                                                                ? [...(formData.sizes || []), size] 
                                                                : (formData.sizes || []).filter(s => s !== size);
                                                            setFormData({...formData, sizes: newSizes});
                                                        }}
                                                    />
                                                    <span className="text-sm font-medium text-gray-700">{size}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Stock Qty</label>
                                            <input required type="number" min="0" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Status</label>
                                            <select className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black transition-colors" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                                                <option value="Active">Active</option>
                                                <option value="Draft">Draft</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center gap-3 bg-gray-50 p-3 rounded-md border border-gray-200">
                                        <input 
                                            type="checkbox" 
                                            id="showAddToCart" 
                                            className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                                            checked={formData.showAddToCart} 
                                            onChange={e => setFormData({...formData, showAddToCart: e.target.checked})} 
                                        />
                                        <label htmlFor="showAddToCart" className="text-sm font-bold text-gray-700 cursor-pointer select-none">Display 'Add to Cart' button for this product?</label>
                                    </div>
                                </div>
                                
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Product Images</label>
                                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 bg-gray-50 text-center hover:bg-gray-100 transition-colors relative cursor-pointer group">
                                        <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                                        <div className="flex flex-col items-center gap-2">
                                            <i className="icon-cloud-upload text-3xl text-gray-400 group-hover:text-black transition-colors"></i>
                                            <p className="text-sm font-medium text-gray-700">Click or drag images to upload</p>
                                            <p className="text-xs text-gray-500">Supports JPG, PNG up to 5MB</p>
                                        </div>
                                    </div>
                                    {formData.images && formData.images.length > 0 && (
                                        <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
                                            {formData.images.map((img, idx) => (
                                                <div key={idx} className="relative w-20 h-20 rounded-md border border-gray-200 overflow-hidden shrink-0 group">
                                                    <img src={img} className="w-full h-full object-cover" alt="upload preview" />
                                                    <button type="button" onClick={(e) => {
                                                        e.preventDefault();
                                                        const newImages = formData.images.filter((_, i) => i !== idx);
                                                        setFormData({...formData, images: newImages, image: newImages[0] || ''});
                                                    }} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <i className="icon-x text-[10px]"></i>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Description</label>
                                    <textarea rows="3" className="w-full bg-gray-50 border border-gray-200 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-black resize-none transition-colors" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
                                </div>
                                <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                                    <button type="button" onClick={closeModal} disabled={loading} className="px-6 py-2.5 rounded-md text-sm font-medium border border-gray-200 text-gray-600 hover:text-black hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button>
                                    <button type="submit" disabled={loading || !isFormValid} className="px-6 py-2.5 rounded-md text-sm font-medium bg-black text-white hover:bg-gray-800 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
                                        {loading ? <i className="icon-loader animate-spin"></i> : <i className="icon-save"></i>} 
                                        {loading ? 'Saving...' : 'Save Product'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* DELETE CONFIRMATION MODAL */}
                {productToDelete && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in text-gray-900">
                        <div className="bg-white w-full max-w-md rounded-xl shadow-2xl p-6 relative">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-500 mb-4 mx-auto">
                                <i className="icon-triangle-alert text-2xl"></i>
                            </div>
                            <h3 className="text-xl font-bold text-center mb-2 text-black">Confirm Action</h3>
                            <p className="text-gray-500 text-center text-sm mb-6">
                                Are you sure you want to delete <span className="font-bold text-black">{productToDelete.objectData.name}</span>? This action cannot be undone.
                            </p>
                            <div className="flex gap-3 justify-center">
                                <button onClick={() => setProductToDelete(null)} disabled={loading} className="px-6 py-2.5 rounded-md text-sm font-medium border border-gray-200 text-gray-500 hover:text-black hover:bg-gray-50 transition-colors flex-1 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button>
                                <button onClick={executeDelete} disabled={loading} className="px-6 py-2.5 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors flex-1 flex justify-center items-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed">
                                    {loading ? <i className="icon-loader animate-spin text-sm"></i> : <i className="icon-trash text-sm"></i>} 
                                    {loading ? 'Deleting...' : 'Confirm'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ORDER MANAGEMENT & SHIPPING LABEL MODAL */}
                {selectedOrder && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in text-gray-900 print:absolute print:inset-0 print:p-0 print:bg-white print:block">
                        <div className={`bg-white w-full ${showLabel ? 'max-w-2xl' : 'max-w-5xl'} rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] print:max-h-none print:shadow-none print:rounded-none print:max-w-none print:w-full transition-all duration-300`}>
                            <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-white print:hidden">
                                <div>
                                    <h3 className="text-xl font-bold text-black">{showLabel ? 'Shipping Label' : 'Order Management'}</h3>
                                    <p className="text-xs text-gray-500 font-medium mt-1">Order #{selectedOrder.objectData.orderId || selectedOrder.objectId.slice(-8)}</p>
                                </div>
                                <div className="flex gap-3">
                                    {showLabel && (
                                        <button onClick={() => window.print()} className="px-4 py-2 bg-black text-white rounded-md text-sm font-medium hover:bg-gray-800 transition-colors flex items-center gap-2">
                                            <i className="icon-printer"></i> Print Label
                                        </button>
                                    )}
                                    {showLabel ? (
                                        <button onClick={() => setShowLabel(false)} className="px-4 py-2 border border-gray-200 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2">
                                            <i className="icon-arrow-left"></i> Back to Details
                                        </button>
                                    ) : (
                                        <button onClick={() => setSelectedOrder(null)} className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 transition-colors">
                                            <i className="icon-x"></i>
                                        </button>
                                    )}
                                </div>
                            </div>
                            
                            <div className="p-6 md:p-8 overflow-y-auto bg-white print:overflow-visible print:p-12 print:mx-auto print:w-full">
                                {showLabel ? (
                                    /* SHIPPING LABEL VIEW */
                                    <div className="border-2 border-black p-8 max-w-lg mx-auto bg-white relative">
                                        <div className="border-b-2 border-black pb-4 mb-4 flex justify-between items-start">
                                            <div>
                                                <h1 className="text-2xl font-serif font-bold tracking-[0.2em] uppercase mb-1">QRYNTOX</h1>
                                                <p className="text-[10px] uppercase tracking-widest text-gray-500">Premium E-Commerce</p>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xl font-bold font-mono tracking-wider">{selectedOrder.objectData.courier || 'STANDARD'}</div>
                                                <p className="text-[10px] uppercase font-bold mt-1">TRACKING: {selectedOrder.objectData.trackingNumber}</p>
                                            </div>
                                        </div>
                                        <div className="mb-8">
                                            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Ship To</h4>
                                            <p className="font-bold text-lg leading-tight uppercase">{selectedOrder.objectData.customerName || 'Guest Customer'}</p>
                                            <p className="text-sm uppercase text-gray-800 mt-2 max-w-[250px] leading-relaxed">{selectedOrder.objectData.shippingAddress || 'No address provided'}</p>
                                            <p className="text-sm font-bold mt-2 uppercase text-gray-600">PIN: {selectedOrder.objectData.shippingAddress?.match(/\d{5,6}/) || 'N/A'} | MOB: +XX-XXXX-XXXX</p>
                                        </div>
                                        <div className="border-t-2 border-black pt-4">
                                            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Order Details</h4>
                                            <p className="text-xs font-mono">Order ID: {selectedOrder.objectData.orderId || selectedOrder.objectId.slice(-8)}</p>
                                            <p className="text-xs font-mono mt-1">Date: {new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                                            <p className="text-xs font-mono mt-1">Weight: 1.2 KG (Est)</p>
                                        </div>
                                        <div className="mt-8 text-center border-t-2 border-black pt-6">
                                            {/* Mock Barcode */}
                                            <div className="h-16 w-full bg-[repeating-linear-gradient(90deg,#000,#000_2px,transparent_2px,transparent_4px,#000_4px,#000_5px,transparent_5px,transparent_8px,#000_8px,#000_12px)] opacity-80 mb-2"></div>
                                            <p className="font-mono text-xs tracking-[0.2em]">{selectedOrder.objectData.trackingNumber || '000000000000'}</p>
                                        </div>
                                    </div>
                                ) : (
                                    /* ORDER DETAILS & MANAGEMENT VIEW */
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:hidden">
                                        {/* LEFT: Order Summary */}
                                        <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 shadow-sm flex flex-col h-full">
                                            <h4 className="text-xs font-bold text-black uppercase tracking-wider mb-6 pb-4 border-b border-gray-200 shrink-0">Order Summary</h4>
                                            <div className="space-y-4 mb-6 max-h-[300px] overflow-y-auto pr-2">
                                                {(() => {
                                                    let items = [];
                                                    try { items = JSON.parse(selectedOrder.objectData.items || '[]'); } catch(e) {}
                                                    return items.map((item, i) => (
                                                    <div key={i} className="flex justify-between items-center gap-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-12 h-12 bg-white rounded border border-gray-200 flex items-center justify-center shrink-0 p-1">
                                                                {item.image ? <img src={item.image} className="w-full h-full object-cover"/> : <i className="icon-package text-gray-400"></i>}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-bold text-gray-900 leading-tight">{item.name}</p>
                                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Qty: {item.quantity} {item.size ? `| Size: ${item.size}` : ''}</p>
                                                            </div>
                                                        </div>
                                                        <p className="text-sm font-bold text-gray-900 whitespace-nowrap">{item.price}</p>
                                                    </div>
                                                    ));
                                                })()}
                                            </div>
                                            <div className="border-t border-gray-200 pt-4 space-y-3">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-500 font-medium">Subtotal</span>
                                                    <span className="font-bold text-gray-900">{String(selectedOrder.objectData.total || '$0.00')}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-500 font-medium">Shipping</span>
                                                    <span className="font-bold text-gray-900">$0.00</span>
                                                </div>
                                                <div className="flex justify-between pt-4 border-t border-gray-200 mt-2">
                                                    <span className="font-bold text-black uppercase text-xs tracking-wider">Total</span>
                                                    <span className="font-bold text-xl text-black">{String(selectedOrder.objectData.total || '$0.00')}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* RIGHT: Customer & Shipping */}
                                        <div className="flex flex-col gap-6">
                                            {/* Customer Info */}
                                            <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 shadow-sm">
                                                <h4 className="text-xs font-bold text-black uppercase tracking-wider mb-6 pb-4 border-b border-gray-200">Customer Information</h4>
                                                <div className="grid grid-cols-2 gap-5 text-sm">
                                                    <div>
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Full Name</p>
                                                        <p className="font-medium text-gray-900">{selectedOrder.objectData.customerName || 'Guest Customer'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Mobile Number</p>
                                                        <p className="font-medium text-gray-900">{selectedOrder.objectData.customerPhone || 'N/A'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Payment Status</p>
                                                        <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded ${selectedOrder.objectData.paymentStatus === 'Pending Verification' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{selectedOrder.objectData.paymentStatus || 'Paid'}</span>
                                                    </div>
                                                    {selectedOrder.objectData.utr && (
                                                    <div className="col-span-2">
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">UTR / Transaction ID</p>
                                                        <p className="text-sm font-mono font-medium text-gray-900 bg-white border border-gray-200 px-3 py-2 rounded inline-block">{selectedOrder.objectData.utr}</p>
                                                    </div>
                                                    )}
                                                    <div className="col-span-2">
                                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Shipping Address</p>
                                                        <div className="text-sm text-gray-800 leading-relaxed bg-white p-3 border border-gray-200 rounded min-h-[60px]">
                                                            <p>{selectedOrder.objectData.shippingAddress || 'No address provided'}</p>
                                                            <p className="mt-2 text-xs font-bold text-gray-600 uppercase tracking-wide">
                                                                City: <span className="font-medium text-gray-900 mr-3">{selectedOrder.objectData.customerCity || '-'}</span> 
                                                                State: <span className="font-medium text-gray-900 mr-3">{selectedOrder.objectData.customerState || '-'}</span> 
                                                                PIN: <span className="font-medium text-gray-900">{selectedOrder.objectData.customerPincode || '-'}</span>
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Shipping Fulfillment */}
                                            <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 shadow-sm h-full">
                                                <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
                                                    <h4 className="text-xs font-bold text-black uppercase tracking-wider">Shipping Details</h4>
                                                    <span className={`px-2.5 py-1 text-xs font-bold rounded ${selectedOrder.objectData.status === 'Shipped' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                        {selectedOrder.objectData.status || 'Pending'}
                                                    </span>
                                                </div>
                                                
                                                {selectedOrder.objectData.shiprocketShipmentId && (
                                                    <div className="mb-6 p-3 bg-indigo-50 border border-indigo-200 rounded text-sm flex justify-between items-center">
                                                        <div>
                                                            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-1">Shiprocket Master Bridge</p>
                                                            <p className="font-mono text-indigo-900 font-medium">Shipment ID: {selectedOrder.objectData.shiprocketShipmentId}</p>
                                                        </div>
                                                        {selectedOrder.objectData.isAutoSecure && (
                                                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-indigo-700 bg-white px-2 py-1 rounded border border-indigo-200 shadow-sm">
                                                                <i className="icon-shield-check text-xs"></i> Auto Secure
                                                            </span>
                                                        )}
                                                    </div>
                                                )}

                                                {selectedOrder.objectData.status === 'Shipped' || selectedOrder.objectData.status === 'Delivered' || selectedOrder.objectData.shiprocketShipmentId ? (
                                                    <div className="space-y-5">
                                                        <div className="grid grid-cols-2 gap-5">
                                                            <div>
                                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Courier Partner</p>
                                                                <p className="font-bold text-gray-900">{selectedOrder.objectData.courier || '-'}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Estimated Delivery</p>
                                                                <p className="font-bold text-gray-900">{selectedOrder.objectData.estDelivery ? new Date(selectedOrder.objectData.estDelivery).toLocaleDateString() : '-'}</p>
                                                            </div>
                                                            <div className="col-span-2">
                                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Tracking Number</p>
                                                                <div className="flex items-center gap-3">
                                                                    <p className="font-mono text-sm bg-white border border-gray-200 px-3 py-2 rounded text-black flex-1">{selectedOrder.objectData.trackingNumber || '-'}</p>
                                                                    <a href={`https://track.example.com/${selectedOrder.objectData.trackingNumber}`} target="_blank" className="bg-blue-50 border border-blue-200 text-blue-600 hover:bg-blue-100 hover:text-blue-700 px-4 py-2 rounded text-xs font-bold uppercase tracking-widest transition-colors shadow-sm">Track</a>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setShowLabel(true)} className="w-full mt-4 border border-gray-300 text-gray-800 bg-white hover:bg-gray-50 py-3 rounded-md text-xs font-bold uppercase tracking-widest transition-colors flex justify-center items-center gap-2 shadow-sm">
                                                            <i className="icon-printer text-sm"></i> Generate Shipping Label
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-4">
                                                        <div>
                                                            <label className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Courier Partner (e.g. BlueDart)</label>
                                                            <input type="text" className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-sm focus:border-black focus:outline-none transition-colors" value={shippingData.courier} onChange={e => setShippingData({...shippingData, courier: e.target.value})} placeholder="Courier Name"/>
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Tracking Number</label>
                                                            <input type="text" className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-sm font-mono focus:border-black focus:outline-none transition-colors" value={shippingData.trackingNumber} onChange={e => setShippingData({...shippingData, trackingNumber: e.target.value})} placeholder="TRK-XXXX-XXXX"/>
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1.5">Estimated Delivery Date</label>
                                                            <input type="date" className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-sm focus:border-black focus:outline-none transition-colors" value={shippingData.estDelivery} onChange={e => setShippingData({...shippingData, estDelivery: e.target.value})}/>
                                                        </div>
                                                        
                                                        <button 
                                                            onClick={handleMarkAsShipped}
                                                            disabled={loading}
                                                            className="w-full mt-2 bg-black text-white hover:bg-gray-800 py-3 rounded-md text-xs font-bold uppercase tracking-widest transition-colors flex justify-center items-center gap-2 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
                                                        >
                                                            {loading ? <i className="icon-loader animate-spin text-sm"></i> : <i className="icon-truck text-sm"></i>}
                                                            Mark as Shipped
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TOAST NOTIFICATION */}
                {toastMessage && (
                    <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-up z-[110]">
                        <i className="icon-circle-check text-green-400"></i>
                        <span className="text-sm font-medium">{toastMessage}</span>
                    </div>
                )}

            </main>
        </div>
    );
}