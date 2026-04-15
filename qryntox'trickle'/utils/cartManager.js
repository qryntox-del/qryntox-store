window.CartManager = {
    getItems: () => {
        try {
            return JSON.parse(localStorage.getItem('qryntox_cart') || '[]');
        } catch (e) {
            return [];
        }
    },
    addItem: (product, quantity = 1, size = null) => {
        const items = window.CartManager.getItems();
        const existing = items.find(i => i.id === product.objectId && (i.size || null) === (size || null));
        if (existing) {
            existing.quantity += quantity;
        } else {
            items.push({ id: product.objectId, size, ...product.objectData, quantity });
        }
        localStorage.setItem('qryntox_cart', JSON.stringify(items));
        window.dispatchEvent(new Event('cartUpdated'));
    },
    removeItem: (productId, size = null) => {
        let items = window.CartManager.getItems();
        items = items.filter(i => !(i.id === productId && (i.size || null) === (size || null)));
        if (items.length === 0) {
            localStorage.removeItem('qryntox_cart');
        } else {
            localStorage.setItem('qryntox_cart', JSON.stringify(items));
        }
        window.dispatchEvent(new Event('cartUpdated'));
    },
    clearCart: () => {
        localStorage.removeItem('qryntox_cart');
        window.dispatchEvent(new Event('cartUpdated'));
    },
    getTotal: () => {
        const items = window.CartManager.getItems();
        return items.reduce((sum, item) => {
            const price = parseFloat(item.price.replace(/[^0-9.]/g, '')) || 0;
            return sum + (price * item.quantity);
        }, 0);
    }
};