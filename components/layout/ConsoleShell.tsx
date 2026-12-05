"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Menu, X } from "lucide-react";
import { explorerAddressUrl } from "@/lib/chains";
import { useConsoleStore } from "@/stores";

const AttackModal = dynamic(
  () => import("./AttackModal").then((mod) => mod.AttackModal),
  { ssr: false },
);

const NAV_LINKS = [
  { href: "/feed", label: "Feed" },
  { href: "/held", label: "Held Queue" },
  { href: "/funnel", label: "Attack Funnel" },
  { href: "/policy", label: "Policy" },
] as const;

const GOVERNED_ACCOUNT = "0xd79f78Dff53094293ad0c9D738E799A81E86073C";
const BASIC_FACTORY = "0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8";
const ENGINE_BLOX = "0x3500b5A7B73d691b32Cec7BB7346DC16E7B808a3";

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const attackModalOpen = useConsoleStore((s) => s.attackModalOpen);
  const openAttackModal = useConsoleStore((s) => s.openAttackModal);
  const hydrateJudgeSteps = useConsoleStore((s) => s.hydrateJudgeSteps);

  useEffect(() => {
    hydrateJudgeSteps();
  }, [hydrateJudgeSteps]);

  const isActive = (href: string) => {
    if (href === "/feed") return pathname === "/" || pathname === "/feed";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-surface-stone bg-canvas">
        <div className="mx-auto flex h-16 max-w-[1312px] items-center justify-between gap-8 px-6 lg:px-16">
          <div className="flex items-center gap-10">
            <Link
              href="/feed"
              className="cursor-pointer inline-flex items-center gap-2.5 text-ink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className="inline-block h-3.5 w-3.5 bg-primary shrink-0"
                aria-hidden="true"
              />
              <span className="text-[20px] font-semibold leading-none tracking-[-0.01em] text-ink">
                Gerbangg
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-8 text-[16px] leading-6"
            >
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`cursor-pointer relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? "font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-primary"
                        : "font-normal text-ink-muted hover:text-ink"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openAttackModal}
              className="cursor-pointer inline-flex h-10 items-center justify-center rounded-none bg-primary px-6 text-[16px] font-medium leading-6 text-on-primary transition-colors hover:bg-primary-hover whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              Run Attack
            </button>

            <button
              type="button"
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="cursor-pointer inline-flex h-10 w-10 md:hidden items-center justify-center rounded-none border border-hairline bg-canvas text-ink transition-colors hover:bg-surface-warm"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-surface-stone bg-canvas px-6 py-4 flex flex-col gap-3 text-[16px]"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`cursor-pointer py-1.5 border-l-2 pl-3 whitespace-nowrap ${
                    active
                      ? "border-primary font-medium text-ink"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <motion.div
          key={pathname}
          initial={{ opacity: 1, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </main>

      <footer className="bg-ink text-ink-subtle">
        <div className="mx-auto max-w-[1312px] px-6 py-16 lg:px-16">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
            <div className="md:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2.5">
                <span
                  className="inline-block h-3.5 w-3.5 bg-coral"
                  aria-hidden="true"
                />
                <span className="text-[20px] font-semibold tracking-[-0.01em] text-on-primary">
                  Gerbangg
                </span>
              </div>
              <p className="max-w-md text-[14px] leading-5 text-ink-pale">
                Governed AI payment vault safety harness built on Bloxchain
                Protocol v2 (EngineBlox) and Base Sepolia. Designed so a
                compromised AI intern can only request — never execute or
                approve funds alone.
              </p>
              <p className="font-mono text-[12px] leading-5 text-ink-subtle">
                BASE SEPOLIA (84532) · @BLOXCHAIN/CONTRACTS@2.0.0 · CREATEX
                V1.1.0
              </p>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-coral">
                Console
              </h3>
              <ul className="space-y-2.5 text-[14px] leading-5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="cursor-pointer text-on-primary transition-colors hover:text-link-on-dark"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-coral">
                Base Sepolia Contracts
              </h3>
              <ul className="space-y-2.5 text-[14px] leading-5">
                <li>
                  <a
                    href={explorerAddressUrl(GOVERNED_ACCOUNT)}
                    target="_blank"
                    rel="noreferrer"
                    className="cursor-pointer inline-flex items-center gap-1.5 text-on-primary transition-colors hover:text-link-on-dark"
                  >
                    <span>Governed BasicAccount</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={explorerAddressUrl(BASIC_FACTORY)}
                    target="_blank"
                    rel="noreferrer"
                    className="cursor-pointer inline-flex items-center gap-1.5 text-on-primary transition-colors hover:text-link-on-dark"
                  >
                    <span>BasicFactory</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={explorerAddressUrl(ENGINE_BLOX)}
                    target="_blank"
                    rel="noreferrer"
                    className="cursor-pointer inline-flex items-center gap-1.5 text-on-primary transition-colors hover:text-link-on-dark"
                  >
                    <span>EngineBlox Library</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-coral">
                Verification
              </h3>
              <ul className="space-y-2.5 text-[14px] leading-5 text-ink-pale">
                <li>5-Actor Bloxchain RBAC</li>
                <li>Live Gemini Naive Intern</li>
                <li>0-Gas Base Sepolia eth_call</li>
                <li>47-Case Red-Team Ablation</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-navy-panel pt-6 text-[12px] leading-5 text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
            <p>
              Gerbangg · ETHGlobal Agentic Markets (ParticleCS Track) · Testnet
              demonstration vault (unaudited).
            </p>
            <p className="font-mono text-[12px] text-ink-subtle">
              payInvoice(bytes32) · 0x222ab347 · 86,400s timelock
            </p>
          </div>
        </div>
      </footer>

      <AnimatePresence>{attackModalOpen && <AttackModal />}</AnimatePresence>
    </div>
  );
}
