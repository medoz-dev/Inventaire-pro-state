
import type {Metadata, Viewport} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/context/AuthContext';
import AuthGuard from '@/components/AuthGuard';
import { UserFontProvider } from '@/context/UserFontContext';
import { TranslationProvider } from '@/context/TranslationContext';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

export const metadata: Metadata = {
  title: "Inventaire Pro | Gestion d'Inventaire & Aide à la Décision",
  description: "Conception et Réalisation d'un Système Informatisé pour la Gestion d'Inventaire et l'Aide à la Décision en Restauration.",
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Inventaire Pro',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#0A192F',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=PT+Sans:wght@400;700&family=Roboto:wght@400;700&family=Lobster&family=Merriweather:wght@400;700&family=Playfair+Display:wght@400;700&family=Lato:wght@400;700&family=Poppins:wght@400;700&family=Great+Vibes&display=swap" rel="stylesheet" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Inventaire Pro" />
      </head>
      <body className="min-h-screen bg-background text-foreground font-body antialiased">
        <TranslationProvider>
            <AuthProvider>
              <UserFontProvider>
                <AuthGuard>
                    <FirebaseErrorListener />
                    {children}
                </AuthGuard>
              </UserFontProvider>
            </AuthProvider>
        </TranslationProvider>
        <Toaster />
      </body>
    </html>
  );
}
