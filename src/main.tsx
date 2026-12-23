import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './kit';
import { App } from './App';
import './kit.css';
import './style.css';
// The Files host serves the iframe with a URL-encoded hash (#%2F), which
// react-router never matches, leaving a blank library on first load.
// Normalize the hash before the router boots.
try {
    const bootHash = window.location.hash;
    if (bootHash.startsWith('#%')) {
        window.location.replace('#' + decodeURIComponent(bootHash.slice(1)));
    }
} catch { /* leave the hash as-is */ }
createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);
