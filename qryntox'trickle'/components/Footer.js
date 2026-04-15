function Footer() {
    const [email, setEmail] = React.useState('');
    const [status, setStatus] = React.useState('');

    const handleSubscribe = (e) => {
        e.preventDefault();
        if (email) {
            setStatus('Subscribed successfully!');
            setEmail('');
            setTimeout(() => setStatus(''), 3000);
        }
    };

    return (
        <footer className="bg-white border-t border-gray-200 pt-16 pb-8 text-black" data-name="footer" data-file="components/Footer.js">
            <div className="container mx-auto px-6 max-w-7xl">
                
                {/* Newsletter Section */}
                <div className="border-b border-gray-200 pb-16 mb-16 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="md:w-1/2 text-center md:text-left">
                        <h3 className="font-serif text-2xl font-bold uppercase tracking-widest mb-2">Join the Protocol</h3>
                        <p className="font-sans text-sm text-gray-500">Subscribe for early access to new archival releases and exclusive collections.</p>
                    </div>
                    <div className="md:w-1/2 w-full max-w-md">
                        <form onSubmit={handleSubscribe} className="flex gap-2">
                            <input 
                                type="email" 
                                required
                                placeholder="Enter your email address" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="flex-1 bg-gray-50 border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                            />
                            <button type="submit" className="bg-black text-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors whitespace-nowrap">
                                Subscribe
                            </button>
                        </form>
                        {status && <p className="text-green-600 text-xs font-bold uppercase tracking-widest mt-3 animate-fade-in"><i className="icon-circle-check mr-1"></i>{status}</p>}
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row justify-between gap-16 mb-24">
                    {/* Left: Brand */}
                    <div className="lg:w-1/3">
                        <h2 className="text-3xl font-serif font-bold tracking-widest uppercase mb-6">QRYNTOX</h2>
                        <p className="font-sans text-sm text-gray-500 leading-relaxed max-w-sm mb-8">
                            Curating permanent collections of minimalist design, architectural influence, and uncompromising quality for the modern collector.
                        </p>
                        <div className="flex gap-4">
                            <a href="#" className="text-gray-400 hover:text-black transition-colors"><i className="icon-instagram text-xl"></i></a>
                            <a href="#" className="text-gray-400 hover:text-black transition-colors"><i className="icon-twitter text-xl"></i></a>
                        </div>
                    </div>

                    {/* Right: Links */}
                    <div className="lg:w-1/2 grid grid-cols-1 sm:grid-cols-3 gap-12">
                        <div>
                            <h3 className="font-serif text-sm font-bold uppercase tracking-widest mb-6">ARCHIVES</h3>
                            <ul className="space-y-4 font-sans text-sm text-gray-500">
                                <li><a href="products.html" className="hover:text-black transition-colors">All Products</a></li>
                                <li><a href="products.html?category=Accessories" className="hover:text-black transition-colors">Accessories</a></li>
                                <li><a href="products.html?category=Tech" className="hover:text-black transition-colors">Tech</a></li>
                                <li><a href="products.html?category=Lifestyle" className="hover:text-black transition-colors">Lifestyle</a></li>
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-serif text-sm font-bold uppercase tracking-widest mb-6">PROTOCOL</h3>
                            <ul className="space-y-4 font-sans text-sm text-gray-500">
                                <li><a href="#" className="hover:text-black transition-colors">Shipping & Returns</a></li>
                                <li><a href="#" className="hover:text-black transition-colors">Track Order</a></li>
                                <li><a href="#" className="hover:text-black transition-colors">FAQ</a></li>
                                <li><a href="#" className="hover:text-black transition-colors">Care Guide</a></li>
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-serif text-sm font-bold uppercase tracking-widest mb-6">COMPANY</h3>
                            <ul className="space-y-4 font-sans text-sm text-gray-500">
                                <li><a href="about.html" className="hover:text-black transition-colors">About Us</a></li>
                                <li><a href="index.html#ethics" className="hover:text-black transition-colors">Circular Ethics</a></li>
                                <li><a href="#" className="hover:text-black transition-colors">Contact</a></li>
                                <li><a href="#" className="hover:text-black transition-colors">Terms of Service</a></li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom Copyright Bar */}
                <div className="pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4 font-sans text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                    <p>© 2026 QRYNTOX — URBAN ARCHIVE V4.0</p>
                    <div className="flex gap-6 text-right">
                        <span>THRISSUR, INDIA | WORLDWIDE DISPATCH</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}