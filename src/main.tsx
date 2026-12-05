import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/cairo';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/big-shoulders-display/latin-900';
import './index.css';
import { App } from './App';
import { registerSW } from 'virtual:pwa-register';

// Mise à jour automatique : dès qu'une nouvelle version est publiée, la page se recharge
// d'elle-même (plus besoin de vider le cache). Vérification à chaque retour sur l'onglet.
const updateSW = registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => document.visibilityState === 'visible' && reg.update().catch(() => {});
    document.addEventListener('visibilitychange', check);
    setInterval(check, 30 * 60 * 1000);
  },
});
void updateSW;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
