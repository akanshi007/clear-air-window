import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { MainLayout } from './components/layout/MainLayout';
import { AppProvider } from './contexts/AppContext';
import { AiChatPage } from './pages/AiChatPage';
import { BestTimePage } from './pages/BestTimePage';
import { CityDashboardPage } from './pages/CityDashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { ForecastPage } from './pages/ForecastPage';
import { HistoryPage } from './pages/HistoryPage';
import { OverviewPage } from './pages/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter basename={import.meta.env.BASE_URL === './' ? '/' : import.meta.env.BASE_URL}>
        <AppProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/forecast" element={<ForecastPage />} />
              <Route path="/best-time" element={<BestTimePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/city/:cityId" element={<CityDashboardPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/assistant" element={<AiChatPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MainLayout>
        </AppProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
