function AboutPage() {
    return (
        <div className="container mx-auto px-6 py-12" data-name="about-page" data-file="components/AboutPage.js">
            <div className="max-w-4xl mx-auto text-center mb-16 animate-slide-up">
                <h1 className="text-4xl md:text-6xl font-serif font-bold mb-6 tracking-tight">Redefining Elegance <br/>Through Simplicity</h1>
                <p className="text-lg text-secondary leading-relaxed">
                    QRYNTOX was born from a desire to strip away the unnecessary. 
                    We believe that true luxury lies in the purity of form, exceptional materials, 
                    and a dark, uncompromising aesthetic that speaks volumes without saying a word.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-24 animate-slide-up stagger-1">
                <div className="glass-panel rounded-2xl overflow-hidden aspect-square md:aspect-[4/3]">
                    <img 
                        src="https://images.unsplash.com/photo-1490127252417-7c393f993ee4?auto=format&fit=crop&q=80&w=1000" 
                        alt="Design Process" 
                        className="w-full h-full object-cover grayscale-[0.8] hover:grayscale-0 transition-all duration-700"
                    />
                </div>
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold">Our Philosophy</h2>
                    <p className="text-secondary leading-relaxed">
                        Every piece in our collection undergoes a rigorous design process where we question every seam, every curve, and every material choice. If it doesn't serve a purpose or elevate the aesthetic, it is removed.
                    </p>
                    <p className="text-secondary leading-relaxed">
                        We source only the finest materials—from aerospace-grade titanium to full-grain leather—ensuring that our products not only look exceptional on day one but age gracefully over time.
                    </p>
                    <div className="flex items-center gap-4 pt-4">
                        <div className="w-12 h-12 rounded-full glass-panel flex items-center justify-center">
                            <i className="icon-leaf text-xl"></i>
                        </div>
                        <div>
                            <h4 className="font-bold">Sustainable Practice</h4>
                            <p className="text-sm text-secondary">Zero-waste packaging</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center animate-slide-up stagger-2">
                <div className="glass-panel p-8 rounded-xl">
                    <i className="icon-gem text-4xl mb-6 mx-auto text-black"></i>
                    <h3 className="text-xl font-bold mb-3">Premium Materials</h3>
                    <p className="text-secondary text-sm">Sourced globally from ethical suppliers who share our uncompromising standards.</p>
                </div>
                <div className="glass-panel p-8 rounded-xl">
                    <i className="icon-ruler text-4xl mb-6 mx-auto text-black"></i>
                    <h3 className="text-xl font-bold mb-3">Precision Engineering</h3>
                    <p className="text-secondary text-sm">Manufactured using state-of-the-art techniques for exact tolerances.</p>
                </div>
                <div className="glass-panel p-8 rounded-xl">
                    <i className="icon-shield-check text-4xl mb-6 mx-auto text-black"></i>
                    <h3 className="text-xl font-bold mb-3">Lifetime Guarantee</h3>
                    <p className="text-secondary text-sm">We stand behind our products. Every item is backed by our lifetime warranty.</p>
                </div>
            </div>
        </div>
    );
}