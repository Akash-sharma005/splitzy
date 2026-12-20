import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Global styles first, so their cascade layer stays the lowest (page styles win).
import './styles/global.css';
import App from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
