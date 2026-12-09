"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ESTABLISHMENT_SECTORS } from '@/lib/platform-owner';
import {
  Loader2,
  Clock,
  ShieldAlert,
  LogOut,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Building2,
  User,
  Phone,
  MapPin,
  Mail,
  Briefcase,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const publicPaths = ['/login', '/register', '/payment-status', '/', '/verify'];
const publicPrefixes = ['/v/'];

function formatDateSafe(val: any): string {
  if (!val) return '—';
  try {
    const date = typeof val === 'string' ? new Date(val) : typeof val?.toDate === 'function' ? val.toDate() : new Date(val);
    return format(date, "d MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return '—';
  }
}

function LockedAccountPage() {
  const handleLogout = async () => {
    await auth.signOut();
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-red-50 text-red-700 border border-red-200">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Compte verrouillé par sécurité</h1>
        <p className="mt-2 text-sm text-slate-600">
          Trop de tentatives erronées ont été détectées sur cet espace. Contactez le propriétaire de la plateforme pour réactiver votre accès.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <a
            href="https://wa.me/2290161170017"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0A192F] px-4 text-sm font-semibold text-white hover:bg-[#13294B] transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            Contacter le support
          </a>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </Button>
        </div>
      </div>
    </main>
  );
}

function PendingOrRejectedView({ status }: { status: 'pending' | 'rejected' }) {
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(status === 'rejected');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullName, setFullName] = useState(userData?.fullName || '');
  const [name, setName] = useState(userData?.name || '');
  const [phone, setPhone] = useState(userData?.phone || '');
  const [city, setCity] = useState(userData?.city || '');
  const [sector, setSector] = useState(userData?.sector || ESTABLISHMENT_SECTORS[0]);
  const [notes, setNotes] = useState(userData?.notes || '');

  useEffect(() => {
    if (userData) {
      setFullName(userData.fullName || '');
      setName(userData.name || '');
      setPhone(userData.phone || '');
      setCity(userData.city || '');
      setSector(userData.sector || ESTABLISHMENT_SECTORS[0]);
      setNotes(userData.notes || '');
    }
  }, [userData]);

  const handleLogout = async () => {
    await auth.signOut();
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!fullName.trim() || !name.trim() || !phone.trim() || !city.trim()) {
      toast({
        title: 'Champs requis',
        description: 'Veuillez renseigner votre nom, établissement, téléphone et ville.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        fullName: fullName.trim(),
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        sector,
        notes: notes.trim(),
        approvalStatus: 'pending',
        requestedAt: Timestamp.now(),
      });
      setIsEditing(false);
      toast({
        title: 'Dossier mis à jour',
        description: 'Votre demande a été soumise à nouveau au propriétaire.',
      });
    } catch {
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour votre dossier pour le moment.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRejected = status === 'rejected';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A192F] text-amber-400 font-headline font-extrabold text-sm">
              IP
            </div>
            <span className="font-headline text-base font-bold tracking-tight text-[#0A192F] whitespace-nowrap">
              Inventaire Pro
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout} className="whitespace-nowrap shrink-0">
            <LogOut className="h-4 w-4" />
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Status Header */}
          <div className="border-b border-slate-200 bg-[#0A192F] px-6 py-7 text-white sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                  {isRejected ? <XCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                  <span>
                    {isRejected ? 'Dossier refusé' : 'En attente de validation'}
                  </span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {isRejected
                    ? 'Votre demande nécessite une correction'
                    : 'Votre compte est en cours d’examen'}
                </h1>
                <p className="text-sm text-slate-300 max-w-xl">
                  {isRejected
                    ? 'Le propriétaire d’Inventaire Pro a demandé des ajustements avant d’activer votre espace.'
                    : 'Le propriétaire d’Inventaire Pro vérifie vos informations. Dès validation, cette page s’ouvrira automatiquement sur votre espace de travail.'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {isRejected && userData?.rejectionReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <p className="font-semibold text-red-800">Motif indiqué par le propriétaire :</p>
                <p className="mt-1 text-red-700">{userData.rejectionReason}</p>
              </div>
            )}

            {/* Etapes de validation */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-slate-200 pb-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">1. Compte créé</p>
                  <p className="text-xs text-slate-500 mt-0.5">Identifiants enregistrés</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                {isRejected ? (
                  <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-semibold text-slate-900">2. Approbation propriétaire</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isRejected ? 'Correction requise' : 'Vérification en cours'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 opacity-60">
                <CheckCircle2 className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">3. Ouverture de l’espace</p>
                  <p className="text-xs text-slate-500 mt-0.5">30 jours d’essai activés</p>
                </div>
              </div>
            </div>

            {/* Dossier ou Formulaire de correction */}
            {isEditing ? (
              <form onSubmit={handleResubmit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Mettre à jour votre dossier</h2>
                  {!isRejected && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                      Annuler
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-fullname">Nom complet du responsable</Label>
                    <Input
                      id="edit-fullname"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-name">Nom de l’établissement</Label>
                    <Input
                      id="edit-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-phone">Téléphone</Label>
                    <Input
                      id="edit-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-city">Ville / Localité</Label>
                    <Input
                      id="edit-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-sector">Secteur d’activité</Label>
                    <Select value={sector} onValueChange={setSector}>
                      <SelectTrigger id="edit-sector">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ESTABLISHMENT_SECTORS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-notes">Informations complémentaires</Label>
                    <Textarea
                      id="edit-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder="Précisez votre activité ou toute information utile pour la validation..."
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Soumettre le dossier pour approbation
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Informations transmises</h2>
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    Modifier mes infos
                  </Button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm border border-slate-200 rounded-lg p-4 bg-slate-50/70">
                  <div className="flex items-start gap-2.5">
                    <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Responsable</dt>
                      <dd className="font-semibold text-slate-900">{userData?.fullName || 'Non renseigné'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Établissement</dt>
                      <dd className="font-semibold text-slate-900">{userData?.name || '—'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Téléphone</dt>
                      <dd className="font-mono font-medium text-slate-900">{userData?.phone || 'Non renseigné'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Ville</dt>
                      <dd className="font-medium text-slate-900">{userData?.city || 'Non renseignée'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Briefcase className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Secteur d’activité</dt>
                      <dd className="font-medium text-slate-900">{userData?.sector || 'Non précisé'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Email</dt>
                      <dd className="font-medium text-slate-900 break-all">{userData?.email || user?.email}</dd>
                    </div>
                  </div>
                  {userData?.notes && (
                    <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                      <dt className="text-xs text-slate-500">Note au propriétaire</dt>
                      <dd className="mt-1 text-slate-700">{userData.notes}</dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 text-xs text-slate-500">
                  <span>Demande enregistrée le {formatDateSafe(userData?.requestedAt || userData?.createdAt)}</span>
                  <a
                    href="https://wa.me/2290161170017"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0A192F] hover:underline"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Contacter le propriétaire sur WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, userData, isLoading: authLoading, effectiveApprovalStatus } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authLoading) return;

    const isPublicPath = publicPaths.includes(pathname) || publicPrefixes.some(prefix => pathname.startsWith(prefix));

    if (!user) {
      if (!isPublicPath) {
        router.push('/login');
      }
      return;
    }

    if (isPublicPath && (pathname === '/login' || pathname === '/register')) {
      router.push('/dashboard');
    }
  }, [user, authLoading, router, pathname]);

  const isPublicPath = publicPaths.includes(pathname) || publicPrefixes.some(prefix => pathname.startsWith(prefix));

  if (authLoading || (user && !userData && !isPublicPath)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-[#0A192F]" />
          <p className="text-sm font-medium text-slate-600">Chargement de votre espace...</p>
        </div>
      </div>
    );
  }

  if (!user) return isPublicPath ? <>{children}</> : null;
  if (isPublicPath && (pathname === '/login' || pathname === '/register')) return null;

  if (!isPublicPath && userData?.security?.isLocked) {
    return <LockedAccountPage />;
  }

  if (!isPublicPath && effectiveApprovalStatus === 'pending') {
    return <PendingOrRejectedView status="pending" />;
  }

  if (!isPublicPath && effectiveApprovalStatus === 'rejected') {
    return <PendingOrRejectedView status="rejected" />;
  }

  return <>{children}</>;
}
