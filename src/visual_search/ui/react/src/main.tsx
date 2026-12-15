import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { TooltipProvider } from './components/ui/Tooltip';
import { SessionProvider } from './providers/SessionProvider';
import { AppToastProvider } from './providers/ToastProvider';
import './i18n';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider delayDuration={150}>
      <AppToastProvider>
        <SessionProvider>
          <App />
        </SessionProvider>
      </AppToastProvider>
    </TooltipProvider>
  </StrictMode>,
);
