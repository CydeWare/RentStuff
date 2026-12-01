import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useViewTransitionState } from 'react-router';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useInteractiveSurfaces } from '@/motion/useInteractiveSurfaces';

function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export function MainLayout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const isNativeTransition = useViewTransitionState(pathname);
  useInteractiveSurfaces(main);

  // Fade only the content on route changes; preserve mounted layouts, focus and sticky positioning.
  useEffect(() => {
    if (isNativeTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = main.current?.animate?.([{ opacity: 0.65 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTop />
      <a href="#main-content" className="sr-only z-50 rounded-xl bg-white px-4 py-3 font-bold text-brand-800 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Navbar />
      <main ref={main} id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
