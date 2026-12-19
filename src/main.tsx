import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './lib/install';
import { ensureEditorDatabase } from './lib/editorDatabase';
import { installMachineInterface } from './lib/machineInterface';
import App from './App';
import './styles/global.css';

registerSW({ immediate: true });
installMachineInterface();
void ensureEditorDatabase();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
