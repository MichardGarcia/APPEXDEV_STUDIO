import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { ContactView, GetStartedView, LegalView } from './components/ContactViews.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PlansView } from './components/PlansView.tsx';
import { FaqView, ProcessView } from './components/ProcessFaqViews.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { QuoteView } from './components/QuoteView.tsx';
import { ServicesView } from './components/ServicesView.tsx';
import type { PageRoute, PlanId } from './types.ts';

const VALID_ROUTES = new Set<PageRoute>([
  'inicio',
  'servicios',
  'planes',
  'cotizador',
  'proyectos',
  'proceso',
  'faq',
  'contacto',
  'get-started',
  'privacidad',
  'terminos',
  'admin',
]);

function readRouteFromHash(): PageRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as PageRoute;
  return VALID_ROUTES.has(hash) ? hash : 'inicio';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => readRouteFromHash());
  const [preselectedPlan, setPreselectedPlan] = useState<PlanId>('pro');

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute: PageRoute) => {
    setRoute(nextRoute);
    const targetHash = nextRoute === 'inicio' ? '#/' : `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPlan = (planId: PlanId, target: 'cotizador' | 'get-started') => {
    setPreselectedPlan(planId);
    navigate(target);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#05080F] text-slate-100">
        <Navbar currentRoute={route} onNavigate={navigate} />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {route === 'inicio' && (
                <HomeView onNavigate={navigate} onSelectPlan={handleSelectPlan} />
              )}
              {route === 'servicios' && <ServicesView onNavigate={navigate} />}
              {route === 'planes' && (
                <PlansView onSelectPlan={handleSelectPlan} onNavigate={navigate} />
              )}
              {route === 'cotizador' && <QuoteView initialPlanId={preselectedPlan} />}
              {route === 'proyectos' && <ProjectsView onNavigate={navigate} />}
              {route === 'proceso' && <ProcessView onNavigate={navigate} />}
              {route === 'faq' && <FaqView onNavigate={navigate} />}
              {route === 'contacto' && <ContactView />}
              {route === 'get-started' && (
                <GetStartedView initialPlanId={preselectedPlan} onNavigate={navigate} />
              )}
              {route === 'privacidad' && <LegalView type="privacidad" />}
              {route === 'terminos' && <LegalView type="terminos" />}
              {route === 'admin' && <AdminDashboard />}
            </motion.div>
          </AnimatePresence>
        </main>

        {route !== 'admin' && <Footer onNavigate={navigate} />}
      </div>
    </MotionConfig>
  );
}
