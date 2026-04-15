window.ShippingService = {
    login: async (email, password) => {
        try {
            const targetUrl = encodeURIComponent('https://apiv2.shiprocket.in/v1/external/auth/login');
            const res = await fetch(`https://proxy-api.trickle-app.host/?url=${targetUrl}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch(e) {}
            
            if (!res.ok) {
                const errorMsg = data.message || data.error || (text.includes('Rate limit') ? 'Rate limit exceeded' : 'Shiprocket login failed');
                throw new Error(errorMsg);
            }
            return data.token;
        } catch (error) {
            console.error('Shiprocket Login Error:', error);
            throw error;
        }
    },
    
    createCustomOrder: async (token, orderData) => {
        try {
            const targetUrl = encodeURIComponent('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc');
            const res = await fetch(`https://proxy-api.trickle-app.host/?url=${targetUrl}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(orderData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to create Shiprocket order');
            return data;
        } catch (error) {
            console.error('Shiprocket Create Order Error:', error);
            throw error;
        }
    },

    generateAWB: async (token, shipmentId) => {
        try {
            const targetUrl = encodeURIComponent('https://apiv2.shiprocket.in/v1/external/courier/assign/awb');
            const res = await fetch(`https://proxy-api.trickle-app.host/?url=${targetUrl}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ shipment_id: shipmentId })
            });
            const data = await res.json();
            return data;
        } catch (error) {
            console.error('Shiprocket AWB Error:', error);
            throw error;
        }
    }
};