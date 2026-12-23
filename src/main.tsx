import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { hideLoadingScreen } from './lib/loadingScreen';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// The tree hides the loading screen itself. This is for phones that can't draw it, so the
// welcome note and buttons never stay covered.
window.setTimeout(hideLoadingScreen, 8000);
