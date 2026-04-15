window.APP_CONFIG = {
    // Replace this with your actual Google Client ID from the Google Cloud Console.
    // If this is invalid or mismatched with your origin, Google will block the popup.
    GOOGLE_CLIENT_ID: "870635398284-5f8v8j0p9m2k8q6l8r1t4n9s2b7c4d1e.apps.googleusercontent.com"
};

// Global error suppression for unavoidable network or rate-limit SDK errors
window.addEventListener('unhandledrejection', function(event) {
    const errStr = String(event.reason);
    if (errStr.includes('Failed to fetch') || errStr.includes('Rate limit') || errStr.includes('Unexpected token') || errStr.includes('NoPermission')) {
        event.preventDefault();
        console.warn('Suppressed network/rate limit/permission error globally:', event.reason);
    }
});
