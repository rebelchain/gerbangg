'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useConsoleStore } from '@/stores';

const AttackModal = dynamic(
  () => import('./AttackModal').then((mod) => mod.AttackModal),
  { ssr: false }
);

const NAV_LINKS = [
  { href: '/feed', label: 'Feed' },
  { href: '/held', label: 'Held Queue' },
  { href: '/funnel', label: 'Attack Funnel' },
  { href: '/policy', label: 'Policy' },
] as const;

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const attackModalOpen = useConsoleStore((s) => s.attackModalOpen);
  const openAttackModal = useConsoleStore((s) => s.openAttackModal);

  const isActive = (href: string) => {
    if (href === '/feed') return pathname === '/' || pathname === '/feed';
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-main-bg text-text-main">
      <header className="sticky top-0 z-40 border-b border-border-main bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <Link
            href="/feed"
            className="cursor-pointer font-display text-lg font-bold tracking-tight text-text-main whitespace-nowrap shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Gerbangg
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    active
                      ? 'border-brand text-brand'
                      : 'border-transparent text-slate-600 hover:text-text-main'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openAttackModal}
              className="cursor-pointer rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Run Attack
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="cursor-pointer inline-flex md:hidden items-center justify-center rounded-lg border border-border-main bg-surface p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-text-main"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-border-main bg-surface px-6 py-3 flex flex-wrap gap-5 text-sm font-medium"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`cursor-pointer py-1.5 whitespace-nowrap ${
                  isActive(link.href) ? 'text-brand' : 'text-slate-600 hover:text-text-main'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-7xl px-6 py-8"
        >
          {children}
        </motion.div>
      </main>

      <footer className="border-t border-border-main bg-surface py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Gerbangg — Base Sepolia (84532) · Bloxchain Protocol Beta · Demo vault (not audited)
          </p>
          <div className="flex items-center gap-4">
            <Link href="/feed" className="cursor-pointer transition-colors hover:text-brand">
              Feed
            </Link>
            <Link href="/held" className="cursor-pointer transition-colors hover:text-brand">
              Held Queue
            </Link>
            <Link href="/funnel" className="cursor-pointer transition-colors hover:text-brand">
              Attack Funnel
            </Link>
            <Link href="/policy" className="cursor-pointer transition-colors hover:text-brand">
              Policy
            </Link>
          </div>
        </div>
      </footer>

      <AnimatePresence>{attackModalOpen && <AttackModal />}</AnimatePresence>
    </div>
  );
}
