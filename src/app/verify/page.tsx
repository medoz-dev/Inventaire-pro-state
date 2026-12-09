"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ShieldCheck, ArrowLeft, Loader2, Search } from 'lucide-react';
import { useTranslation } from '@/context/TranslationContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function VerifyInputPage() {
  const [id, setId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) return;

    setIsLoading(true);
    router.push(`/v/${id.trim()}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="font-headline text-lg font-extrabold tracking-tight text-[#0A192F]"
          >
            Inventaire Pro
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="bg-[#0A192F] px-6 py-7 text-white sm:px-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Contrôle d’authenticité</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white">{t('verify.title')}</h1>
            <p className="mt-1 text-sm text-slate-300">{t('verify.desc')}</p>
          </div>

          <form onSubmit={handleVerify} className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="verif-id">Identifiant du rapport (VERIF-ID)</Label>
              <Input
                id="verif-id"
                placeholder={t('verify.placeholder')}
                value={id}
                onChange={(e) => setId(e.target.value)}
                className="h-12 text-center font-mono text-base tracking-widest uppercase"
                required
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-3">
              <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {t('verify.submit')}
              </Button>
              <Link href="/" className="w-full">
                <Button type="button" variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4" />
                  {t('common.back')}
                </Button>
              </Link>
            </div>
          </form>
        </div>

        <p className="mt-6 text-xs text-slate-500 text-center max-w-md">
          {t('verify.footer')}
        </p>
      </main>
    </div>
  );
}
