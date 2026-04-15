function CheckoutPage() {
    const [items, setItems] = React.useState([]);
    const [formData, setFormData] = React.useState({ 
        mobile: '', pincode: '', city: '', district: '', state: '', houseNo: '', roadName: '', landmark: '', name: '',
        card: '', expiry: '', cvc: ''
    });
    const [status, setStatus] = React.useState('idle'); 
    const [step, setStep] = React.useState('address'); // summary, address, payment, success
    const [paymentMethod, setPaymentMethod] = React.useState('prepaid');
    const [orderId, setOrderId] = React.useState('');
    const [liveKeySecret, setLiveKeySecret] = React.useState('[PASTE YOUR SECRET FROM THE DOWNLOADED FILE HERE]');
    const [apiError, setApiError] = React.useState('');
    const ENV = 'PRODUCTION';

    React.useEffect(() => {
        // Clear any old test keys/cache to ensure clean live environment
        localStorage.removeItem('rzp_test_keys');
        localStorage.removeItem('qryntox_test_mode');
        setItems(window.CartManager.getItems());
    }, []);

    const total = items.reduce((sum, item) => sum + (parseFloat(String(item.price || '0').replace(/[^0-9.]/g, '')) || 0) * item.quantity, 0);

    const handleContinue = (e) => {
        e.preventDefault();
        
        setOrderId('ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase());
        setStep('payment');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCheckout = async (e) => {
        e.preventDefault();
        if (items.length === 0) return;

        if (paymentMethod === 'cod') {
            setStatus('processing');
            setApiError('');
            try {
                const fullAddress = `${formData.houseNo}, ${formData.roadName}, ${formData.landmark ? formData.landmark + ', ' : ''}${formData.city}, ${formData.district}, ${formData.state} - ${formData.pincode}`;
                
                let orderData = {
                    objectId: 'ord-' + Date.now(),
                    createdAt: new Date().toISOString(),
                    objectData: {
                        orderId: orderId,
                        customerName: formData.name,
                        customerPhone: formData.mobile,
                        customerCity: formData.city,
                        customerState: formData.state,
                        customerPincode: formData.pincode,
                        shippingAddress: fullAddress,
                        total: `₹${total.toFixed(2)}`,
                        status: 'Awaiting Confirmation',
                        paymentStatus: 'COD',
                        paymentId: 'COD',
                        utr: 'Pending Delivery',
                        items: JSON.stringify(items),
                        customerEmail: 'guest@qryntox.com',
                        isAutoSecure: total > 2500
                    }
                };
                
                const localOrders = JSON.parse(localStorage.getItem('qryntox_local_orders') || '[]');
                localOrders.unshift(orderData);
                localStorage.setItem('qryntox_local_orders', JSON.stringify(localOrders));
                
                const localProducts = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]');
                for (const item of items) {
                    const pIndex = localProducts.findIndex(p => p.objectId === item.id);
                    if (pIndex > -1) {
                        const product = localProducts[pIndex];
                        const newStock = Math.max(0, (product.objectData.stock || 0) - item.quantity);
                        localProducts[pIndex].objectData = { ...product.objectData, stock: newStock, inStock: newStock > 0 };
                    }
                }
                localStorage.setItem('qryntox_local_products', JSON.stringify(localProducts));

                window.CartManager.clearCart();
                setStatus('success');
                setStep('success');
            } catch(err) {
                setStatus('error');
                setApiError('Failed to save COD order.');
            }
            return;
        }

        if (!liveKeySecret) {
            setApiError('Live Key Secret is required to generate the order.');
            return;
        }

        setStatus('processing');
        setApiError('');
        
        const amountInPaise = Math.round(total * 100);
        
        // Razorpay minimum amount is 1 INR (100 paise)
        if (amountInPaise < 100) {
            setApiError('Order total must be at least ₹1.00 to process payment.');
            setStatus('error');
            return;
        }

        let razorpayOrderId = null;

        try {
            // 3. API Verification: Call Razorpay Server via Proxy
            // Re-hash/clean the Secret Key to ensure it hasn't been corrupted
            const cleanSecret = liveKeySecret.trim().replace(/\s+/g, '');
            // Enforce Basic Auth with the explicit Live Key ID and Secret
            const authHeader = 'Basic ' + btoa(`rzp_live_ScdR7JLNk3lLQ0:${cleanSecret}`);
            
            console.log(`Initiating Razorpay Order: Amount ${amountInPaise} paise (₹${total.toFixed(2)}), Currency: INR, Receipt: ${orderId}`);
            // Force the API endpoint to the exact Live URL
            const targetUrl = encodeURIComponent('https://api.razorpay.com/v1/orders');
            const response = await fetch(`https://proxy-api.trickle-app.host/?url=${targetUrl}`, {
                method: 'POST',
                headers: {
                    'Authorization': authHeader,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    amount: amountInPaise,
                    currency: 'INR',
                    receipt: orderId
                })
            });

            const responseText = await response.text();
            
            if (!response.ok) {
                throw new Error(responseText.includes('Rate limit') ? 'Rate limit exceeded.' : 'Failed to authenticate with API. ' + responseText.substring(0, 50));
            }
            
            let data = {};
            try {
                data = JSON.parse(responseText);
            } catch (e) {
                throw new Error('Invalid JSON response from server');
            }
            
            razorpayOrderId = data.id;

        } catch (error) {
            console.log('Razorpay API Error caught:', error);
            alert(`Razorpay API Verification Error: ${error.message}\n\nPlease check your Live Secret Key and Domain Whitelisting.`);
            setApiError(`API Verification Failed: ${error.message}`);
            setStatus('error');
            return;
        }

        const options = {
            key: 'rzp_live_ScdR7JLNk3lLQ0',
            amount: amountInPaise,
            currency: 'INR',
            name: 'QRYNTOX',
            description: 'Premium Apparel Purchase',
            order_id: razorpayOrderId, // Bind the generated order ID
            handler: async function (response) {
                try {
                    const fullAddress = `${formData.houseNo}, ${formData.roadName}, ${formData.landmark ? formData.landmark + ', ' : ''}${formData.city}, ${formData.district}, ${formData.state} - ${formData.pincode}`;
                    
                    let orderData = {
                        objectId: 'ord-' + Date.now(),
                        createdAt: new Date().toISOString(),
                        objectData: {
                            orderId: orderId,
                            customerName: formData.name,
                            customerPhone: formData.mobile,
                            customerCity: formData.city,
                            customerState: formData.state,
                            customerPincode: formData.pincode,
                            shippingAddress: fullAddress,
                            total: `₹${total.toFixed(2)}`,
                            status: 'Processing',
                            paymentStatus: 'Paid - Live',
                            paymentId: response.razorpay_payment_id,
                            utr: response.razorpay_signature || 'Verified',
                            items: JSON.stringify(items),
                            customerEmail: 'guest@qryntox.com',
                            isAutoSecure: total > 2500
                        }
                    };

                    const localOrders = JSON.parse(localStorage.getItem('qryntox_local_orders') || '[]');
                    localOrders.unshift(orderData);
                    localStorage.setItem('qryntox_local_orders', JSON.stringify(localOrders));
                    
                    const localProducts = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]');
                    for (const item of items) {
                        const pIndex = localProducts.findIndex(p => p.objectId === item.id);
                        if (pIndex > -1) {
                            const product = localProducts[pIndex];
                            const newStock = Math.max(0, (product.objectData.stock || 0) - item.quantity);
                            localProducts[pIndex].objectData = {
                                ...product.objectData,
                                stock: newStock,
                                inStock: newStock > 0
                            };
                        }
                    }
                    localStorage.setItem('qryntox_local_products', JSON.stringify(localProducts));

                    window.CartManager.clearCart();
                    setStatus('success');
                    setStep('success');
                } catch (err) {
                    console.log("Order saved locally as fallback.");
                    setStatus('error');
                    setApiError('Failed to save order to database.');
                }
            },
            prefill: {
                name: formData.name,
                contact: formData.mobile
            },
            theme: {
                color: '#000000' // 4. Solid Black Theme
            },
            modal: {
                ondismiss: function() {
                    setStatus('idle');
                }
            }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response){
            console.log("Razorpay Checkout Modal Error:", response.error);
            alert(`Payment Failed: ${response.error.description}\nReason: ${response.error.reason || 'Unknown'}\nStep: ${response.error.step || 'Unknown'}`);
            setApiError(`Payment Failed: ${response.error.description}`);
            setStatus('error');
        });
        rzp.open();
    };

    const handleWhatsAppPay = async () => {
        setStatus('processing');
        try {
            const fullAddress = `${formData.houseNo}, ${formData.roadName}, ${formData.landmark ? formData.landmark + ', ' : ''}${formData.city}, ${formData.district}, ${formData.state} - ${formData.pincode}`;
            
            const orderData = {
                objectId: 'ord-' + Date.now(),
                createdAt: new Date().toISOString(),
                objectData: {
                    orderId: orderId,
                    customerName: formData.name,
                    customerPhone: formData.mobile,
                    customerCity: formData.city,
                    customerState: formData.state,
                    customerPincode: formData.pincode,
                    shippingAddress: fullAddress,
                    total: `₹${total.toFixed(2)}`,
                    status: 'Pending',
                    paymentStatus: 'Pending Verification',
                    paymentId: 'WhatsApp Manual Payment',
                    utr: 'Pending',
                    items: JSON.stringify(items),
                    customerEmail: 'guest@qryntox.com'
                }
            };
            
            const localOrders = JSON.parse(localStorage.getItem('qryntox_local_orders') || '[]');
            localOrders.unshift(orderData);
            localStorage.setItem('qryntox_local_orders', JSON.stringify(localOrders));
            
            const localProducts = JSON.parse(localStorage.getItem('qryntox_local_products') || '[]');
            for (const item of items) {
                const pIndex = localProducts.findIndex(p => p.objectId === item.id);
                if (pIndex > -1) {
                    const product = localProducts[pIndex];
                    const newStock = Math.max(0, (product.objectData.stock || 0) - item.quantity);
                    localProducts[pIndex].objectData = {
                        ...product.objectData,
                        stock: newStock,
                        inStock: newStock > 0
                    };
                }
            }
            localStorage.setItem('qryntox_local_products', JSON.stringify(localProducts));

            window.CartManager.clearCart();
            
            // Format WhatsApp Message
            const message = `Hello QRYNTOX Team! 👋\n\nI'd like to place an order via manual payment (KYC Pending Fallback).\n\n*Order Details:*\n- Order ID: ${orderId}\n- Name: ${formData.name}\n- Total Amount: ₹${total.toFixed(2)}\n\nPlease share your UPI ID or payment link to complete this order.`;
            // Redirect to admin's WhatsApp number
            const waUrl = `https://wa.me/919999999999?text=${encodeURIComponent(message)}`;
            window.open(waUrl, '_blank');

            setStatus('success');
            setStep('success');
        } catch (err) {
            console.log("WhatsApp order fallback.");
            setStatus('error');
            setApiError('Failed to process WhatsApp order.');
        }
    };

    if (step === 'success') {
        return (
            <div className="container mx-auto px-6 py-24 text-center max-w-lg bg-white">
                <i className="icon-circle-check text-6xl text-[#111111] mb-6 mx-auto"></i>
                <h1 className="text-3xl font-bold mb-4 text-[#111111]">Order Placed Successfully</h1>
                <p className="text-[#777777] mb-6">Thank you for your purchase. Your order ID is <span className="text-[#111111] font-mono font-bold">{orderId}</span>.</p>
                <a href="index.html" className="inline-block px-8 py-4 bg-[#111111] text-white font-bold text-xs uppercase tracking-widest hover:bg-black transition-colors rounded-sm shadow-md">Return Home</a>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 sm:px-6 py-8 md:py-12 max-w-6xl bg-white font-sans text-[#111111]" data-name="checkout-page" data-file="components/CheckoutPage.js">
            
            {/* Progress Indicator */}
            <div className="flex items-center justify-center max-w-lg mx-auto mb-10">
                <div className="flex flex-col items-center">
                    <span className={`text-[10px] font-bold tracking-widest uppercase mb-2 ${step === 'summary' ? 'text-black' : 'text-[#777777]'}`}>SUMMARY</span>
                    <div className={`w-2 h-2 rounded-full ${step === 'summary' ? 'bg-[#111111]' : 'bg-[#E0E0E0]'}`}></div>
                </div>
                <div className="flex-1 h-px bg-[#E0E0E0] mx-4 mt-4"></div>
                <div className="flex flex-col items-center">
                    <span className={`text-[10px] font-bold tracking-widest uppercase mb-2 ${step === 'address' ? 'text-black' : 'text-[#777777]'}`}>ADDRESS</span>
                    <div className={`w-2 h-2 rounded-full ${step === 'address' ? 'bg-[#111111]' : 'bg-[#E0E0E0]'}`}></div>
                </div>
                <div className="flex-1 h-px bg-[#E0E0E0] mx-4 mt-4"></div>
                <div className="flex flex-col items-center">
                    <span className={`text-[10px] font-bold tracking-widest uppercase mb-2 ${step === 'payment' ? 'text-black' : 'text-[#777777]'}`}>PAYMENT</span>
                    <div className={`w-2 h-2 rounded-full ${step === 'payment' ? 'bg-[#111111]' : 'bg-[#E0E0E0]'}`}></div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Left Column */}
                <div className="lg:col-span-7">
                    {step === 'summary' ? (
                        <div className="animate-fade-in space-y-6">
                            <h2 className="text-xs font-bold tracking-widest text-[#111111] mb-4 uppercase">Review Your Order</h2>
                            <div className="bg-gray-50 border border-[#E0E0E0] p-6 rounded-sm">
                                <div className="space-y-4">
                                    {items.length === 0 ? <p className="text-[#777777] text-sm">Your cart is empty.</p> : items.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center border-b border-gray-200 pb-4 last:border-0 last:pb-0">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-20 bg-white border border-[#E0E0E0] rounded-sm overflow-hidden shrink-0">
                                                    {item.image ? <img src={item.image} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center bg-gray-50"><i className="icon-image text-[#E0E0E0] text-xl"></i></div>}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-[#111111] leading-tight mb-1">{item.name}</p>
                                                    {item.size && <p className="text-[10px] font-bold text-[#777777] uppercase tracking-widest">Size: {item.size}</p>}
                                                    <p className="text-[10px] font-bold text-[#777777] uppercase tracking-widest mt-1">Qty: {item.quantity}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-[#111111]">{item.price}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-between items-center bg-[#F8F8F8] p-4 border border-[#E0E0E0] rounded-sm">
                                <span className="font-bold text-[#111111] uppercase tracking-widest text-sm">Subtotal</span>
                                <span className="text-xl font-bold text-[#111111]">₹{total.toFixed(2)}</span>
                            </div>
                            <button onClick={() => { setStep('address'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={items.length === 0} className="w-full bg-[#111111] text-white font-bold text-sm tracking-widest py-4 rounded-sm hover:bg-black transition-colors flex justify-center items-center shadow-md">
                                CONFIRM DETAILS
                            </button>
                        </div>
                    ) : step === 'address' ? (
                        <form onSubmit={handleContinue} className="space-y-10 animate-fade-in">
                            
                            {/* Shipping Address Section */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xs font-bold tracking-widest text-[#111111] uppercase">Shipping Address</h2>
                                    <a href="products.html" className="text-[10px] font-bold text-[#777777] uppercase tracking-widest hover:text-black">Back to Cart</a>
                                </div>
                                <div className="space-y-4">
                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="Name" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.name || ''}
                                        onChange={e => setFormData({...formData, name: e.target.value})}
                                    />
                                    
                                    <input 
                                        required 
                                        type="tel" 
                                        pattern="[0-9]{10}"
                                        maxLength="10"
                                        title="Please enter exactly 10 numeric digits."
                                        placeholder="Mobile Number (10 Digits)" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.mobile || ''}
                                        onChange={e => {
                                            const val = e.target.value.replace(/\D/g, '');
                                            setFormData({...formData, mobile: val});
                                        }}
                                    />

                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="House No./Building Name" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.houseNo || ''}
                                        onChange={e => setFormData({...formData, houseNo: e.target.value})}
                                    />
                                    
                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="Road Name/Area/Colony" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.roadName || ''}
                                        onChange={e => setFormData({...formData, roadName: e.target.value})}
                                    />
                                    
                                    <input 
                                        type="text" 
                                        placeholder="Add Nearby Famous Shop/Mall/Landmark (Optional)" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.landmark || ''}
                                        onChange={e => setFormData({...formData, landmark: e.target.value})}
                                    />

                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="Pincode" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.pincode || ''}
                                        onChange={e => setFormData({...formData, pincode: e.target.value})}
                                    />
                                    
                                    <div className="flex gap-4">
                                        <input 
                                            required 
                                            type="text" 
                                            placeholder="City" 
                                            className="w-full flex-1 bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                            value={formData.city || ''}
                                            onChange={e => setFormData({...formData, city: e.target.value})}
                                        />
                                        <input 
                                            required 
                                            type="text" 
                                            placeholder="District" 
                                            className="w-full flex-1 bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                            value={formData.district || ''}
                                            onChange={e => setFormData({...formData, district: e.target.value})}
                                        />
                                    </div>
                                    
                                    <input 
                                        required 
                                        type="text" 
                                        placeholder="State" 
                                        className="w-full bg-white border border-[#E0E0E0] rounded-sm px-4 py-3.5 text-sm focus:outline-none focus:border-black text-[#111111] transition-colors" 
                                        value={formData.state || ''}
                                        onChange={e => setFormData({...formData, state: e.target.value})}
                                    />
                                </div>
                                

                            </div>

                            <button type="submit" disabled={items.length === 0} className="w-full bg-[#111111] text-white font-bold text-sm tracking-widest py-4 rounded-sm hover:bg-black transition-colors flex justify-center items-center shadow-md">
                                CONTINUE TO PAYMENT
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleCheckout} className="space-y-10 animate-fade-in">
                            <div>
                                <div className="flex items-center justify-between mb-5">
                                    <h2 className="text-xs font-bold tracking-widest text-[#111111] uppercase">Payment Details</h2>
                                    <button type="button" onClick={() => setStep('address')} className="text-[10px] font-bold text-[#777777] uppercase tracking-widest hover:text-black">Back to Address</button>
                                </div>
                                
                                <div className="space-y-4 mb-6">
                                    <label className={`border-2 rounded-sm p-4 flex items-center gap-3 cursor-pointer transition-colors ${paymentMethod === 'prepaid' ? 'border-[#111111] bg-gray-50' : 'border-[#E0E0E0] bg-white'}`}>
                                        <input type="radio" name="payment_method" value="prepaid" checked={paymentMethod === 'prepaid'} onChange={() => setPaymentMethod('prepaid')} className="w-4 h-4 accent-black" />
                                        <div className="flex-1 flex justify-between items-center">
                                            <span className="font-bold text-sm text-[#111111]">Razorpay Secure (Prepaid)</span>
                                            <div className="flex gap-2 text-gray-500"><i className="icon-credit-card"></i></div>
                                        </div>
                                    </label>
                                    
                                    <label className={`border-2 rounded-sm p-4 flex items-center gap-3 cursor-pointer transition-colors ${paymentMethod === 'cod' ? 'border-[#111111] bg-gray-50' : 'border-[#E0E0E0] bg-white'}`}>
                                        <input type="radio" name="payment_method" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-4 h-4 accent-black" />
                                        <div className="flex-1 flex justify-between items-center">
                                            <span className="font-bold text-sm text-[#111111]">Cash on Delivery (COD)</span>
                                            <div className="flex gap-2 text-gray-500"><i className="icon-indian-rupee"></i></div>
                                        </div>
                                    </label>
                                </div>
                                {paymentMethod === 'prepaid' ? (
                                    <p className="text-xs text-[#777777] leading-relaxed">
                                        You will be redirected to Razorpay to securely complete your purchase. Supports UPI, Credit/Debit Cards, NetBanking, and Wallets.
                                    </p>
                                ) : (
                                    <p className="text-xs text-[#777777] leading-relaxed">
                                        Pay via Cash or UPI when your order arrives. Your order will require confirmation before shipping.
                                    </p>
                                )}
                            </div>

                            {apiError && (
                                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-sm flex items-start gap-3">
                                    <i className="icon-circle-alert mt-0.5 shrink-0"></i>
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-widest mb-1">Integration Error</p>
                                        <p className="text-sm">{apiError}</p>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                <button type="submit" disabled={status === 'processing' || items.length === 0} className="w-full bg-[#111111] text-white font-bold text-sm tracking-widest py-4 rounded-sm hover:bg-black transition-colors flex justify-center items-center gap-2 shadow-md">
                                    {status === 'processing' ? <i className="icon-loader animate-spin"></i> : <i className="icon-lock text-sm"></i>} 
                                    {paymentMethod === 'cod' ? `PLACE ORDER VIA COD (₹${total.toFixed(2)})` : `PAY VIA RAZORPAY (₹${total.toFixed(2)})`}
                                </button>
                                <div className="flex justify-center items-center gap-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                    <span className="flex items-center gap-1"><i className="icon-shield-check text-green-600 text-sm"></i> Secure SSL</span>
                                    <span className="flex items-center gap-1"><i className="icon-badge-check text-blue-600 text-sm"></i> Razorpay Verified</span>
                                </div>
                            </div>
                            {status === 'error' && <p className="text-red-500 text-sm mt-2 text-center font-medium">Error processing checkout. Please try again.</p>}
                        </form>
                    )}
                </div>

                {/* Right Column: Sticky Order Summary */}
                <div className="lg:col-span-5 mt-10 lg:mt-0">
                    <div className="sticky top-28 bg-[#FDFDFD] border border-[#E0E0E0] p-6 md:p-8 rounded-sm">
                        <h2 className="text-xs font-bold text-[#111111] tracking-widest uppercase mb-6 pb-4 border-b border-[#E0E0E0]">Order Summary</h2>
                        
                        <div className="space-y-5 mb-6 max-h-80 overflow-y-auto pr-2 hide-scrollbar">
                            {items.length === 0 ? <p className="text-[#777777] text-sm">Your cart is empty.</p> : items.map((item, idx) => (
                                <div key={idx} className="flex items-start gap-4">
                                    <div className="w-16 h-20 bg-white border border-[#E0E0E0] rounded-sm overflow-hidden shrink-0">
                                        {item.image ? <img src={item.image} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center bg-gray-50"><i className="icon-image text-[#E0E0E0] text-xl"></i></div>}
                                    </div>
                                    <div className="flex-1 py-1">
                                        <p className="text-sm font-bold text-[#111111] leading-tight mb-1">{item.name}</p>
                                        {item.size && <p className="text-[10px] font-bold text-[#777777] uppercase tracking-widest">Size: {item.size}</p>}
                                        <p className="text-[10px] font-bold text-[#777777] uppercase tracking-widest mt-1">Qty: {item.quantity}</p>
                                    </div>
                                    <div className="py-1">
                                        <p className="text-sm font-bold text-[#111111]">{item.price}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-3 pt-6 border-t border-[#E0E0E0] text-sm">
                            <div className="flex justify-between">
                                <span className="text-[#777777] font-medium">Total MRP</span>
                                <span className="text-[#111111] font-bold">₹{total.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[#777777] font-medium">Discount on MRP</span>
                                <span className="text-green-600 font-bold">-₹0.00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[#777777] font-medium">Shipping Fee</span>
                                <span className="text-green-600 font-bold">FREE</span>
                            </div>
                        </div>

                        <div className="border-t border-[#E0E0E0] pt-5 mt-5 flex justify-between items-center">
                            <span className="font-bold text-[#111111] uppercase tracking-widest text-sm">Total Amount</span>
                            <span className="text-2xl font-bold text-[#111111]">₹{total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}