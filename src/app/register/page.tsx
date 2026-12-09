"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ESTABLISHMENT_SECTORS, isPlatformOwnerEmail } from '@/lib/platform-owner';
import {
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [barName, setBarName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [sector, setSector] = useState<string>(ESTABLISHMENT_SECTORS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const { toast } = useToast();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !barName.trim() || !phone.trim() || !city.trim() || !email.trim()) {
      toast({
        title: 'Informations incomplètes',
        description: 'Veuillez remplir tous les champs obligatoires du dossier.',
        variant: 'destructive',
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: 'Mot de passe trop court',
        description: 'Le mot de passe doit contenir au moins 6 caractères.',
        variant: 'destructive',
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: 'Mots de passe différents',
        description: 'La confirmation du mot de passe ne correspond pas.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      await updateProfile(user, { displayName: barName.trim() }).catch(() => {});

      const ownerAccount = isPlatformOwnerEmail(user.email);
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + 30);

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email || email.trim(),
        fullName: fullName.trim(),
        name: barName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        sector,
        notes: notes.trim(),
        approvalStatus: ownerAccount ? 'approved' : 'pending',
        requestedAt: Timestamp.now(),
        ...(ownerAccount ? { approvedAt: Timestamp.now(), approvedBy: user.email } : {}),
        createdAt: Timestamp.now(),
        finAbonnement: trialEndDate.toISOString(),
        preferences: { font: 'font-body', theme: 'theme-default' },
        security: {
          failedAttempts: 0,
          isLocked: false,
        },
      });

      toast({
        title: ownerAccount ? 'Compte propriétaire activé' : 'Dossier enregistré',
        description: ownerAccount
          ? 'Bienvenue sur votre espace administrateur.'
          : 'Votre demande a été transmise au propriétaire pour approbation.',
      });
      router.push('/dashboard');
    } catch (error: any) {
      let message = error.message || 'Impossible de créer le compte.';
      if (error.code === 'auth/email-already-in-use') {
        message = 'Cette adresse email est déjà associée à un compte existant.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Format d’adresse email invalide.';
      } else if (error.code === 'auth/weak-password') {
        message = 'Mot de passe trop faible (6 caractères minimum).';
      }

      toast({
        title: 'Inscription impossible',
        description: message,
        variant: 'destructive',
      });
      setIsLoading(false);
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
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-600 hover:text-[#0A192F] whitespace-nowrap"
            >
              Déjà inscrit ? Connexion
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A192F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à l’accueil
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Left Panel: Architectural Context */}
          <aside className="lg:col-span-4 bg-[#0A192F] text-white p-8 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Ouverture de compte client
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Créez votre espace Inventaire Pro
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Renseignez les coordonnées complètes de votre établissement. Chaque nouvelle demande est vérifiée par le propriétaire avant activation.
                </p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">1. Dossier client complet</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Identification du responsable, établissement, secteur et coordonnées.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">2. Validation propriétaire</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Examen et acceptation par l’administrateur principal d’Inventaire Pro.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">3. 30 jours d’essai inclus</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Accès immédiat à tous les outils dès l’approbation de votre compte.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-white">Besoin d’assistance ?</p>
              <p>Service Client : +229 0161170017</p>
            </div>
          </aside>

          {/* Right Panel: Full Client Form */}
          <form onSubmit={handleRegister} className="lg:col-span-8 p-6 sm:p-8 lg:p-10 space-y-8">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Informations du client et de l’établissement
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Tous les champs marqués d’un astérisque (*) sont obligatoires pour l’examen du dossier.
              </p>
            </div>

            {/* Section 1: Responsable & Établissement */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                01. Identification &amp; Activité
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Nom complet du responsable *</Label>
                  <Input
                    id="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Jean-Marc Kossi"
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="barName">Nom de l’établissement *</Label>
                  <Input
                    id="barName"
                    required
                    value={barName}
                    onChange={(e) => setBarName(e.target.value)}
                    placeholder="Ex: Lounge L'Horizon"
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Téléphone professionnel *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex: +229 01 97 00 00 00"
                    className="h-10 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="city">Ville / Localité *</Label>
                  <Input
                    id="city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Cotonou, Abomey-Calavi..."
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sector">Secteur d’activité *</Label>
                  <Select value={sector} onValueChange={setSector}>
                    <SelectTrigger id="sector" className="h-10">
                      <SelectValue placeholder="Sélectionner un secteur" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTABLISHMENT_SECTORS.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Section 2: Identifiants de connexion */}
            <div className="space-y-4 border-t border-slate-200 pt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                02. Identifiants d’accès
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="email">Adresse email de gestion *</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@etablissement.com"
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Mot de passe *</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 caractères minimum"
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label="Afficher ou masquer le mot de passe"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirmer le mot de passe *</Label>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Répéter le mot de passe"
                    className="h-10"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Note optionnelle */}
            <div className="space-y-2 border-t border-slate-200 pt-6">
              <Label htmlFor="notes">Précisions pour le propriétaire (optionnel)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Ex: Nombre de caisses, adresse précise ou demande particulière..."
              />
            </div>

            {/* Submit */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <p className="text-xs text-slate-500">
                Après soumission, votre compte reste en attente jusqu’à validation du propriétaire.
              </p>
              <Button type="submit" size="lg" disabled={isLoading} className="shrink-0">
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Créer et soumettre mon compte
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
