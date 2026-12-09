"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, orderBy, limit, doc, updateDoc, Timestamp } from "firebase/firestore";
import { addDays, format } from "date-fns";
import { fr } from "date-fns/locale";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { UserData, ApprovalStatus } from "@/lib/types";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Eye,
  ShieldCheck,
  Building2,
  Phone,
  MapPin,
  Mail,
  User,
  Briefcase,
  CalendarPlus,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

type FilterTab = "pending" | "approved" | "rejected" | "all";

function formatDateValue(val: any): string {
  if (!val) return "—";
  try {
    const d =
      typeof val === "string"
        ? new Date(val)
        : typeof val?.toDate === "function"
        ? val.toDate()
        : new Date(val);
    return format(d, "dd MMM yyyy HH:mm", { locale: fr });
  } catch {
    return "—";
  }
}

function getEffectiveStatus(u: UserData): ApprovalStatus {
  if (u.approvalStatus === undefined) return "approved";
  return u.approvalStatus;
}

export default function PlatformAdminClient() {
  const { user, isPlatformOwner } = useAuth();
  const { toast } = useToast();

  const [accounts, setAccounts] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<UserData | null>(null);
  const [rejectTarget, setRejectTarget] = useState<UserData | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isPlatformOwner) {
      setIsLoading(false);
      return;
    }

    const usersRef = collection(db, "users");
    const q = query(usersRef, orderBy("createdAt", "desc"), limit(200));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          uid: d.id,
          ...(d.data() as Omit<UserData, "uid">),
        }));
        setAccounts(list);
        setIsLoading(false);
      },
      (error) => {
        console.error("Erreur lecture comptes clients:", error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, isPlatformOwner]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    accounts.forEach((acc) => {
      const s = getEffectiveStatus(acc);
      if (s === "pending") pending++;
      else if (s === "rejected") rejected++;
      else approved++;
    });
    return { pending, approved, rejected, total: accounts.length };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      const status = getEffectiveStatus(acc);
      if (activeTab !== "all" && status !== activeTab) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (acc.name || "").toLowerCase().includes(q) ||
        (acc.fullName || "").toLowerCase().includes(q) ||
        (acc.email || "").toLowerCase().includes(q) ||
        (acc.phone || "").toLowerCase().includes(q) ||
        (acc.city || "").toLowerCase().includes(q) ||
        (acc.sector || "").toLowerCase().includes(q)
      );
    });
  }, [accounts, activeTab, searchQuery]);

  const handleApprove = async (account: UserData) => {
    if (!user || !isPlatformOwner) return;
    setProcessingId(account.uid);
    try {
      const trialEnd = addDays(new Date(), 30).toISOString();
      await updateDoc(doc(db, "users", account.uid), {
        approvalStatus: "approved",
        approvedAt: Timestamp.now(),
        approvedBy: user.email || "Propriétaire",
        rejectedAt: null,
        rejectionReason: null,
        finAbonnement: trialEnd,
      });
      toast({
        title: "Compte approuvé",
        description: `${account.name} dispose désormais d'un accès complet (30 jours d'essai activés).`,
      });
      if (selectedAccount?.uid === account.uid) {
        setSelectedAccount((prev) =>
          prev ? { ...prev, approvalStatus: "approved", finAbonnement: trialEnd } : null
        );
      }
    } catch (error: any) {
      toast({
        title: "Erreur d'approbation",
        description: error.message || "Impossible de valider ce compte.",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!user || !isPlatformOwner || !rejectTarget) return;
    const reason = rejectionReason.trim() || "Informations incomplètes ou non conformes.";
    setProcessingId(rejectTarget.uid);
    try {
      await updateDoc(doc(db, "users", rejectTarget.uid), {
        approvalStatus: "rejected",
        rejectedAt: Timestamp.now(),
        rejectionReason: reason,
      });
      toast({
        title: "Demande refusée",
        description: `Le dossier de ${rejectTarget.name} a été marqué comme refusé.`,
      });
      if (selectedAccount?.uid === rejectTarget.uid) {
        setSelectedAccount((prev) =>
          prev ? { ...prev, approvalStatus: "rejected", rejectionReason: reason } : null
        );
      }
      setRejectTarget(null);
      setRejectionReason("");
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Action impossible.",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleExtendSubscription = async (account: UserData) => {
    if (!user || !isPlatformOwner) return;
    setProcessingId(account.uid);
    try {
      const currentExpiry = account.finAbonnement
        ? typeof account.finAbonnement === "string"
          ? new Date(account.finAbonnement)
          : account.finAbonnement.toDate()
        : new Date();
      const baseDate = currentExpiry > new Date() ? currentExpiry : new Date();
      const nextExpiry = addDays(baseDate, 30).toISOString();
      await updateDoc(doc(db, "users", account.uid), {
        finAbonnement: nextExpiry,
      });
      toast({
        title: "Abonnement prolongé",
        description: `+30 jours ajoutés pour ${account.name}.`,
      });
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de prolonger l'abonnement.",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  if (!isPlatformOwner) {
    return (
      <AppLayout sectionTitle="Accès Restreint">
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
            <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
            <h1 className="text-xl font-bold text-slate-900">Espace réservé au propriétaire</h1>
            <p className="text-sm text-slate-600">
              Seul l’administrateur principal d’Inventaire Pro peut approuver ou gérer les comptes clients de la plateforme.
            </p>
            <Button asChild variant="outline">
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4" />
                Retour au tableau de bord
              </Link>
            </Button>
          </div>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout sectionTitle="Approbation des Comptes">
      <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Validation des Comptes Clients
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Examinez les dossiers d’inscription et autorisez l’accès à la plateforme Inventaire Pro.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500 tabular-nums">
            {counts.pending > 0
              ? `${counts.pending} demande(s) en attente de décision`
              : "Aucune demande en attente"}
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">En attente</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-600">
              {counts.pending}
            </p>
            <p className="mt-1 text-xs text-slate-500">À examiner</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">Approuvés</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {counts.approved}
            </p>
            <p className="mt-1 text-xs text-slate-500">Établissements actifs</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">Refusés</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
              {counts.rejected}
            </p>
            <p className="mt-1 text-xs text-slate-500">Dossiers recalés</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">Total comptes</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {counts.total}
            </p>
            <p className="mt-1 text-xs text-slate-500">Base plateforme</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
            {(
              [
                { key: "pending", label: `En attente (${counts.pending})` },
                { key: "approved", label: `Approuvés (${counts.approved})` },
                { key: "rejected", label: `Refusés (${counts.rejected})` },
                { key: "all", label: `Tous (${counts.total})` },
              ] as { key: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0",
                  activeTab === tab.key
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher établissement, nom, ville..."
              className="pl-9 h-9 text-sm"
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement des dossiers...
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="py-16 text-center px-4">
              <p className="text-sm font-semibold text-slate-900">Aucun compte dans cette catégorie</p>
              <p className="text-xs text-slate-500 mt-1">
                Les nouvelles inscriptions apparaîtront ici en temps réel.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                    <TableHead className="text-xs font-semibold text-slate-600">Établissement</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-600">Responsable</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-600">Contact & Ville</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-600">Demande</TableHead>
                    <TableHead className="text-xs font-semibold text-slate-600">Statut</TableHead>
                    <TableHead className="text-right text-xs font-semibold text-slate-600">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAccounts.map((acc) => {
                    const status = getEffectiveStatus(acc);
                    const isBusy = processingId === acc.uid;
                    return (
                      <TableRow key={acc.uid} className="hover:bg-slate-50/60">
                        <TableCell>
                          <div className="font-semibold text-sm text-slate-900">{acc.name || "Sans nom"}</div>
                          <div className="text-xs text-slate-500">{acc.sector || "Secteur non précisé"}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-slate-800">{acc.fullName || "—"}</div>
                          <div className="text-xs text-slate-500">{acc.email}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-mono text-slate-800">{acc.phone || "—"}</div>
                          <div className="text-xs text-slate-500">{acc.city || "—"}</div>
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDateValue(acc.requestedAt || acc.createdAt)}
                        </TableCell>
                        <TableCell>
                          {status === "pending" && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                              <Clock className="h-3.5 w-3.5" /> En attente
                            </span>
                          )}
                          {status === "approved" && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approuvé
                            </span>
                          )}
                          {status === "rejected" && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <XCircle className="h-3.5 w-3.5" /> Refusé
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedAccount(acc)}
                              className="h-8 px-2.5 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Dossier
                            </Button>
                            {status !== "approved" && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleApprove(acc)}
                                className="h-8 px-3 text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                Accepter
                              </Button>
                            )}
                            {status !== "rejected" && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectTarget(acc);
                                  setRejectionReason(acc.rejectionReason || "");
                                }}
                                className="h-8 px-2.5 text-xs text-red-700 border-red-200 hover:bg-red-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Refuser
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </main>

      {/* Detail Modal */}
      <Dialog open={!!selectedAccount} onOpenChange={(open) => !open && setSelectedAccount(null)}>
        <DialogContent className="max-w-lg">
          {selectedAccount && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedAccount.name}</DialogTitle>
                <DialogDescription>
                  Dossier complet transmis lors de l’inscription client.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start gap-2">
                    <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Responsable</p>
                      <p className="font-semibold text-slate-900">{selectedAccount.fullName || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Établissement</p>
                      <p className="font-semibold text-slate-900">{selectedAccount.name}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Téléphone</p>
                      <p className="font-mono font-medium text-slate-900">{selectedAccount.phone || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Ville</p>
                      <p className="font-medium text-slate-900">{selectedAccount.city || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Briefcase className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Secteur</p>
                      <p className="font-medium text-slate-900">{selectedAccount.sector || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">Email</p>
                      <p className="font-medium text-slate-900 break-all">{selectedAccount.email}</p>
                    </div>
                  </div>
                </div>

                {selectedAccount.notes && (
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="text-xs font-semibold text-slate-500">Note du client</p>
                    <p className="mt-1 text-slate-800">{selectedAccount.notes}</p>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-200 pt-3">
                  <span>Créé le : {formatDateValue(selectedAccount.createdAt)}</span>
                  <span>Fin abo : {formatDateValue(selectedAccount.finAbonnement)}</span>
                </div>
              </div>

              <DialogFooter className="flex flex-wrap gap-2 sm:justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExtendSubscription(selectedAccount)}
                  disabled={processingId === selectedAccount.uid}
                >
                  <CalendarPlus className="h-4 w-4" />
                  +30 jours abonnement
                </Button>
                <div className="flex gap-2">
                  {getEffectiveStatus(selectedAccount) !== "rejected" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-700 border-red-200 hover:bg-red-50"
                      onClick={() => {
                        setRejectTarget(selectedAccount);
                        setRejectionReason(selectedAccount.rejectionReason || "");
                      }}
                    >
                      Refuser
                    </Button>
                  )}
                  {getEffectiveStatus(selectedAccount) !== "approved" && (
                    <Button
                      size="sm"
                      className="bg-emerald-700 hover:bg-emerald-800 text-white"
                      onClick={() => handleApprove(selectedAccount)}
                      disabled={processingId === selectedAccount.uid}
                    >
                      Accepter le compte
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Refuser la demande</DialogTitle>
            <DialogDescription>
              Indiquez le motif du refus pour {rejectTarget?.name}. Le client pourra corriger ses informations et soumettre à nouveau.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="reject-reason">Motif du refus</Label>
            <Textarea
              id="reject-reason"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              placeholder="Ex: Numéro de téléphone invalide, merci de préciser le nom exact de l'établissement."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmReject}
              disabled={!rejectTarget || processingId === rejectTarget.uid}
            >
              {processingId === rejectTarget?.uid && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirmer le refus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
