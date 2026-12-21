import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAppUpdate } from './lib/appUpdate';
import './lib/install';
import { installMachineInterface } from './lib/machineInterface';
import { prepareUserContent } from './lib/userContent';
import App from './App';
import './styles/global.css';

startAppUpdate();
installMachineInterface();
void prepareUserContent().catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
