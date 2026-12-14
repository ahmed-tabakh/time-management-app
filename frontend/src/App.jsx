import { Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "./components/theme-provider";
import { BackgroundProvider } from "./context/BackgroundContext";
import { PomodoroProvider } from "./context/PomodoroContext";
import { LanguageProvider } from "./context/LanguageContext";

// Import Pages/Components
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ScheduleWizardPage from './pages/ScheduleWizardPage';
import LessonsPage from './pages/LessonsPage';
import NotFoundPage from './pages/NotFoundPage';
import Layout from './components/Layout';
import PomodoroPage from './pages/PomodoroPage';

import { useAuthStore } from './store/authStore';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

// Reactive root redirect component
function RootRedirect() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
}

function App() {
  const appContent = (
    <LanguageProvider>
      <BackgroundProvider>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
          <PomodoroProvider>
            <Layout>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                
                {/* Protected Routes */}
                <Route 
                  path="/dashboard" 
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route 
                  path="/create-schedule" 
                  element={
                    <ProtectedRoute>
                      <ScheduleWizardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/pomodoro" element={
                  <ProtectedRoute>
                    <PomodoroPage />
                  </ProtectedRoute>
                } />
                 <Route 
                  path="/lessons" 
                  element={
                    <ProtectedRoute>
                      <LessonsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Redirect root to dashboard if logged in, else to login */}
                <Route path="/" element={<RootRedirect />} />

                {/* Catch-all 404 */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </PomodoroProvider>
          <Toaster />
        </ThemeProvider>
      </BackgroundProvider>
    </LanguageProvider>
  );

  if (!googleClientId) return appContent;

  return <GoogleOAuthProvider clientId={googleClientId}>{appContent}</GoogleOAuthProvider>;
}

export default App

