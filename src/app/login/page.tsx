"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/context/TranslationContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { Lock, Mail, Loader2, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        'security.lastLogin': Timestamp.now(),
      }).catch(() => {});

      toast({ title: t('login.success_title'), description: t('login.success_desc') });
      router.push('/dashboard');
    } catch (error: any) {
      let errorMessage = 'Identifiants incorrects.';
      if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Trop de tentatives. Veuillez patienter quelques minutes.';
      }

      toast({
        title: t('login.error_title'),
        description: errorMessage,
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      toast({
        title: 'Email requis',
        description: 'Saisissez d’abord votre adresse email dans le champ ci-dessus.',
        variant: 'destructive',
      });
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast({
        title: 'Lien envoyé',
        description: 'Vérifiez votre boîte de réception pour réinitialiser votre mot de passe.',
      });
    } catch {
      toast({
        title: 'Erreur',
        description: 'Impossible d’envoyer le lien de réinitialisation.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-headline text-lg font-extrabold tracking-tight text-[#0A192F] whitespace-nowrap"
          >
            Inventaire Pro
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link href="/register">
              <Button variant="outline" size="sm" className="whitespace-nowrap">
                Créer un compte
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col justify-center">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A192F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('common.back')}
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Left Panel */}
          <aside className="lg:col-span-5 bg-[#0A192F] text-white p-8 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Accès établissement certifié</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Connectez-vous à votre console d’inventaire
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Accédez à la saisie du stock physique, aux réceptions d’arrivages, aux bilans financiers et au suivi de vos gérants.
              </p>
            </div>

            <div className="border-t border-white/10 pt-6 space-y-3 text-xs text-slate-300">
              <p>Vous ouvrez un nouvel établissement ?</p>
              <Link
                href="/register"
                className="inline-flex items-center font-semibold text-amber-400 hover:underline"
              >
                Soumettre une demande d’ouverture de compte →
              </Link>
            </div>
          </aside>

          {/* Right Form */}
          <form onSubmit={handleLogin} className="lg:col-span-7 p-6 sm:p-10 space-y-6">
            <div className="space-y-1 border-b border-slate-200 pb-4">
              <h2 className="text-xl font-bold text-slate-900">{t('login.title')}</h2>
              <p className="text-sm text-slate-500">
                Saisissez vos identifiants pour ouvrir votre session.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">{t('login.email')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-11"
                    placeholder="votre@email.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">{t('login.password')}</Label>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    className="text-xs font-semibold text-slate-500 hover:text-[#0A192F]"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 h-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Afficher ou masquer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-4">
              <Button className="w-full h-11" type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('login.submit')}
              </Button>
              <p className="text-center text-xs text-slate-500">
                Pas encore de compte ?{' '}
                <Link href="/register" className="font-semibold text-[#0A192F] hover:underline">
                  Créer un compte établissement
                </Link>
              </p>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
