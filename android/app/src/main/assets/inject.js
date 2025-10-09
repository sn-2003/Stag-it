// This script will be injected into the WebView
document.addEventListener('DOMContentLoaded', function() {
    // Add meta viewport tag if it doesn't exist
    let viewportMeta = document.querySelector('meta[name="viewport"]');
    if (!viewportMeta) {
        viewportMeta = document.createElement('meta');
        viewportMeta.name = 'viewport';
        document.head.appendChild(viewportMeta);
    }
    viewportMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

    // Add padding to the top of the body
    const style = document.createElement('style');
    style.textContent = `
        body {
            padding-top: env(safe-area-inset-top, 0px) !important;
            -webkit-text-size-adjust: 100% !important;
            touch-action: pan-y !important;
        }
        /* Prevent zooming on input focus */
        input, select, textarea {
            font-size: 16px !important;
        }
    `;
    document.head.appendChild(style);
});
