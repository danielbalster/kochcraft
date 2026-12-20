import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAppUpdate } from './lib/appUpdate';
import './lib/install';
import { ensureEditorDatabase } from './lib/editorDatabase';
import { installMachineInterface } from './lib/machineInterface';
import App from './App';
import './styles/global.css';

startAppUpdate();
installMachineInterface();
void ensureEditorDatabase();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
