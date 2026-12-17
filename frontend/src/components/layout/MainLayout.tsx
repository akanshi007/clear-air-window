import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useAppContext } from '../../contexts/AppContext';
import { LoginModal } from '../auth/LoginModal';
import { SnowfallOverlay } from '../SnowfallOverlay';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function MainLayout({ children }: { children: ReactNode }) {
  const { theme } = useAppContext();

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        theme === 'festive' ? 'festive-canvas-bg' : ''
      }`}
    >
      {theme === 'festive' && <SnowfallOverlay />}

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />

        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="mx-auto w-full max-w-[1280px] flex-1 space-y-10 px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </motion.main>

        <Footer />
      </div>

      <LoginModal />
    </div>
  );
}
