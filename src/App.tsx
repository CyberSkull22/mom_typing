import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import ChildHome from './features/child/Home';
import AdventureMap from './features/child/AdventureMap';
import PlayScreen from './features/child/PlayScreen';
import Shop from './features/gamification/Shop';
import ParentDashboard from './features/parent/Dashboard';
import TherapistDashboard from './features/therapist/Dashboard';
import PatientFile from './features/therapist/PatientFile';
import ProtocolEditor from './features/therapist/ProtocolEditor';
import ProtocolRunner from './features/therapist/ProtocolRunner';
import Settings from './features/settings/Settings';
import { ToastViewport } from './ui/Toast';

function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
      transition={{ duration: 0.32, ease: [0.22, 0.8, 0.2, 1] }}
      style={{ minHeight: '100vh' }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Home — profile selection */}
        <Route
          path="/"
          element={
            <PageTransition>
              <ChildHome />
            </PageTransition>
          }
        />

        {/* Child routes */}
        <Route
          path="/child/exercises"
          element={
            <PageTransition>
              <AdventureMap />
            </PageTransition>
          }
        />
        <Route
          path="/child/play/:exerciseId"
          element={
            <PageTransition>
              <PlayScreen />
            </PageTransition>
          }
        />
        <Route
          path="/child/shop"
          element={
            <PageTransition>
              <Shop />
            </PageTransition>
          }
        />

        {/* Parent dashboard */}
        <Route
          path="/parent/*"
          element={
            <PageTransition>
              <ParentDashboard />
            </PageTransition>
          }
        />

        {/* Therapist workspace */}
        <Route
          path="/therapist"
          element={
            <PageTransition>
              <TherapistDashboard />
            </PageTransition>
          }
        />
        <Route
          path="/therapist/patient/:id"
          element={
            <PageTransition>
              <PatientFile />
            </PageTransition>
          }
        />
        <Route
          path="/therapist/patient/:id/protocol/new"
          element={
            <PageTransition>
              <ProtocolEditor />
            </PageTransition>
          }
        />
        <Route
          path="/therapist/patient/:id/protocol/:protocolId"
          element={
            <PageTransition>
              <ProtocolEditor />
            </PageTransition>
          }
        />
        <Route
          path="/therapist/patient/:id/protocol/:protocolId/run"
          element={
            <PageTransition>
              <ProtocolRunner />
            </PageTransition>
          }
        />

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <PageTransition>
              <Settings />
            </PageTransition>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <HashRouter>
      <AnimatedRoutes />
      <ToastViewport />
    </HashRouter>
  );
}

export default App;
