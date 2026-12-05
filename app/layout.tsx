import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { WalletProvider, ConsoleShell } from '@/components/layout';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gerbangg — Governed AI Payment Vault on Bloxchain',
  description:
    'A safety harness for AI agents that handle money: Bloxchain governed account, off-chain Policy Guard, and automated red-team benchmark on Base Sepolia.',
  openGraph: {
    title: 'Gerbangg — Governed AI Payment Vault on Bloxchain',
    description:
      'A safety harness for AI agents that handle money: Bloxchain governed account, off-chain Policy Guard, and automated red-team benchmark on Base Sepolia.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gerbangg — Governed AI Payment Vault on Bloxchain',
    description:
      'A safety harness for AI agents that handle money: Bloxchain governed account, off-chain Policy Guard, and automated red-team benchmark on Base Sepolia.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen bg-main-bg text-text-main">
        <WalletProvider>
          <ConsoleShell>{children}</ConsoleShell>
          <Toaster
            position="bottom-right"
            toastOptions={{
              className:
                'border border-border-main bg-surface text-text-main font-sans text-sm shadow-sm',
            }}
          />
        </WalletProvider>
      </body>
    </html>
  );
}
