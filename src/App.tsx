import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { CatalogRefProvider } from './components/CatalogRef';
import { UserContentConflictDialog } from './components/UserContentConflictDialog';
import { AssistantJoinPage } from './pages/AssistantJoinPage';
import { AssistantsPage } from './pages/AssistantsPage';
import { EquipmentInfoPage, IngredientInfoPage } from './pages/CatalogInfoPage';
import { ColoringPage } from './pages/ColoringPage';
import { CookingPage } from './pages/CookingPage';
import { EditorPage } from './pages/EditorPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { ImprintPage } from './pages/ImprintPage';
import { IngredientCheckinPage } from './pages/IngredientCheckinPage';
import { InstallPage } from './pages/InstallPage';
import { MenuAssistantsPage } from './pages/MenuAssistantsPage';
import { MenuJoinPage } from './pages/MenuJoinPage';
import { MenuPage } from './pages/MenuPage';
import { MenusPage } from './pages/MenusPage';
import { PreparationPage } from './pages/PreparationPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { QuizPage } from './pages/QuizPage';
import { RecipePage } from './pages/RecipePage';
import { TimePlanPage } from './pages/TimePlanPage';

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <AppShell>
        <CatalogRefProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/installieren" element={<InstallPage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/malvorlagen" element={<ColoringPage />} />
            <Route path="/impressum" element={<ImprintPage />} />
            <Route path="/datenschutz" element={<PrivacyPage />} />
            <Route path="/editor" element={<EditorPage />} />
            <Route path="/rezept/:id" element={<RecipePage />} />
            <Route path="/rezept/:id/zutaten" element={<IngredientCheckinPage />} />
            <Route path="/rezept/:id/zeit" element={<TimePlanPage />} />
            <Route path="/rezept/:id/geraete" element={<EquipmentPage />} />
            <Route path="/rezept/:id/vorbereitung" element={<PreparationPage />} />
            <Route path="/rezept/:id/assistenz" element={<AssistantsPage />} />
            <Route path="/rezept/:id/kochen" element={<CookingPage />} />
            <Route path="/verlauf" element={<HistoryPage />} />
            <Route path="/zutat/:id" element={<IngredientInfoPage />} />
            <Route path="/geraet/:id" element={<EquipmentInfoPage />} />
            <Route path="/assistenz" element={<AssistantJoinPage />} />
            <Route path="/menue" element={<MenusPage />} />
            <Route path="/menue/assistenz" element={<MenuJoinPage />} />
            <Route path="/menue/:id" element={<MenuPage />} />
            <Route path="/menue/:id/assistenz" element={<MenuAssistantsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CatalogRefProvider>
        <UserContentConflictDialog />
      </AppShell>
    </HashRouter>
  );
}
