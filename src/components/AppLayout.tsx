"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "@/context/TranslationContext";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp,
  BarChart2,
  PieChart,
  History,
  SlidersHorizontal,
  Users,
  LifeBuoy,
  LogOut,
  Bell,
  User,
  ChevronDown,
  ChevronRight,
  Menu,
  Check,
  Palette,
  Calculator,
  UserX,
  UserCheck,
} from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { collection, query, where, onSnapshot, Timestamp, doc, updateDoc } from "firebase/firestore";
import { subHours } from "date-fns";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import HelpDialog from "@/components/HelpDialog";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
  sectionTitle?: string;
}

export default function AppLayout({ children, sectionTitle = "Espace Gestion" }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, userData, activeProfile, setActiveProfile, isPlatformOwner } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isSubscriptionActive, planName, expiryText, isTrial } = useSubscriptionStatus();

  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [performancesOpen, setPerformancesOpen] = useState(true);

  const [accountName, setAccountName] = useState(userData?.name || "");
  const [accountFont, setAccountFont] = useState(userData?.preferences?.font || "font-body");
  const [accountTheme, setAccountTheme] = useState(userData?.preferences?.theme || "theme-default");

  useEffect(() => {
    if (userData) {
      setAccountName(userData.name || "");
      setAccountFont(userData.preferences?.font || "font-body");
      setAccountTheme(userData.preferences?.theme || "theme-default");
    }
  }, [userData]);

  useEffect(() => {
    if (!user) return;
    const yesterday = subHours(new Date(), 24);
    const logsRef = collection(db, "users", user.uid, "security_logs");
    const q = query(logsRef, where("timestamp", ">=", Timestamp.fromDate(yesterday)));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setNotificationCount(snapshot.size);
      },
      () => {}
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || !isPlatformOwner) {
      setPendingApprovalsCount(0);
      return;
    }

    const usersRef = collection(db, "users");
    const q = query(usersRef, where("approvalStatus", "==", "pending"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPendingApprovalsCount(snapshot.size);
      },
      () => {}
    );

    return () => unsubscribe();
  }, [user, isPlatformOwner]);

  const handleSaveAccount = async () => {
    if (!user) return;
    if (!accountName.trim()) {
      toast({ title: t("common.error"), description: "Le nom ne peut pas être vide.", variant: "destructive" });
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      await updateDoc(userDocRef, {
        name: accountName.trim(),
        preferences: {
          ...userData?.preferences,
          font: accountFont,
          theme: accountTheme,
        },
      });
      toast({ title: t("common.success"), description: "Votre profil a été mis à jour." });
      setIsAccountOpen(false);
    } catch {
      toast({ title: t("common.error"), description: "Impossible de mettre à jour le profil.", variant: "destructive" });
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    router.push("/login");
  };

  const canSeeAdmin = activeProfile?.permissions.canSeeAdmin ?? true;
  const canSeeAnalysis = activeProfile?.permissions.canSeeAnalysis ?? true;
  const canSeeBilan = activeProfile?.permissions.canSeeBilan ?? true;
  const canSeeHistory = activeProfile?.permissions.canSeeHistory ?? true;

  const isPerformanceActive = pathname === "/analysis" || pathname === "/bilan" || pathname === "/history";

  const themes = [
    { id: "theme-default", name: "Bleu Nuit", color: "bg-[#0A192F]" },
    { id: "theme-emerald", name: "Émeraude", color: "bg-[#062c21]" },
    { id: "theme-heritage", name: "Bordeaux", color: "bg-[#5c001e]" },
    { id: "theme-navy", name: "Acier", color: "bg-[#2c3e50]" },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
      {/* SECTION 1: OPÉRATIONS */}
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Opérations
        </p>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
            pathname === "/dashboard"
              ? "bg-[#0A192F] text-white font-semibold"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <Calculator className={cn("h-4 w-4 shrink-0", pathname === "/dashboard" ? "text-amber-400" : "text-slate-500")} />
          <span className="truncate">{t("dashboard.title") || "Inventaire & Caisse"}</span>
        </Link>
      </div>

      {/* SECTION 2: ANALYTIQUE */}
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Analytique
        </p>
        <button
          type="button"
          onClick={() => setPerformancesOpen((prev) => !prev)}
          className={cn(
            "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors",
            isPerformanceActive
              ? "text-slate-900 bg-slate-100 font-semibold"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <div className="flex items-center gap-3">
            <TrendingUp className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="truncate">Performances</span>
          </div>
          {performancesOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        {performancesOpen && (
          <div className="pl-4 space-y-1 ml-3 border-l border-slate-200 py-1">
            {canSeeAnalysis && (
              <Link
                href="/analysis"
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  pathname === "/analysis"
                    ? "bg-[#0A192F] text-white font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <BarChart2 className={cn("h-3.5 w-3.5 shrink-0", pathname === "/analysis" ? "text-amber-400" : "text-slate-500")} />
                <span className="truncate">{t("common.analysis") || "Analyse Gérants"}</span>
              </Link>
            )}

            {canSeeBilan && (
              <Link
                href="/bilan"
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  pathname === "/bilan"
                    ? "bg-[#0A192F] text-white font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <PieChart className={cn("h-3.5 w-3.5 shrink-0", pathname === "/bilan" ? "text-amber-400" : "text-slate-500")} />
                <span className="truncate">{t("common.billing") || "Bilan Financier"}</span>
              </Link>
            )}

            {canSeeHistory && (
              <Link
                href="/history"
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  pathname === "/history"
                    ? "bg-[#0A192F] text-white font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <History className={cn("h-3.5 w-3.5 shrink-0", pathname === "/history" ? "text-amber-400" : "text-slate-500")} />
                <span className="truncate">{t("common.history") || "Historique & Audits"}</span>
              </Link>
            )}
          </div>
        )}
      </div>

      {/* SECTION 3: GESTION & SÉCURITÉ */}
      {canSeeAdmin && (
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Gestion &amp; Équipe
          </p>
          <PasswordPromptDialog
            trigger={
              <button
                type="button"
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap",
                  pathname === "/admin"
                    ? "bg-[#0A192F] text-white font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SlidersHorizontal className={cn("h-4 w-4 shrink-0", pathname === "/admin" ? "text-amber-400" : "text-slate-500")} />
                  <span className="truncate">{t("common.admin") || "Administration"}</span>
                </div>
                {notificationCount > 0 && (
                  <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-red-600 text-white tabular-nums">
                    {notificationCount > 9 ? "9+" : notificationCount}
                  </span>
                )}
              </button>
            }
            onSuccess={() => {
              if (onNavigate) onNavigate();
              router.push("/admin");
            }}
            actionDescription="l'accès à la page d'administration"
          />

          <Link
            href="/admin/managers"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              pathname === "/admin/managers"
                ? "bg-[#0A192F] text-white font-semibold"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <Users className={cn("h-4 w-4 shrink-0", pathname === "/admin/managers" ? "text-amber-400" : "text-slate-500")} />
            <span className="truncate">Gestion des Gérants</span>
          </Link>
        </div>
      )}

      {/* SECTION 4: PROPRIÉTAIRE PLATEFORME */}
      {isPlatformOwner && (
        <div className="space-y-1 border-t border-slate-200 pt-4">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
            Supervision Plateforme
          </p>
          <Link
            href="/platform-admin"
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              pathname === "/platform-admin"
                ? "bg-[#0A192F] text-white font-semibold"
                : "text-slate-700 hover:bg-amber-50 hover:text-slate-900"
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <UserCheck className={cn("h-4 w-4 shrink-0", pathname === "/platform-admin" ? "text-amber-400" : "text-amber-600")} />
              <span className="truncate">Validation Comptes</span>
            </div>
            {pendingApprovalsCount > 0 && (
              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-600 text-white tabular-nums">
                {pendingApprovalsCount}
              </span>
            )}
          </Link>
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* SIDEBAR DESKTOP */}
      <aside
        id="app-sidebar"
        className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-200 select-none no-print"
      >
        <div className="px-5 py-4 border-b border-slate-200">
          <Link href="/dashboard" className="block">
            <span className="font-headline text-lg font-extrabold tracking-tight text-[#0A192F] block">
              Inventaire Pro
            </span>
          </Link>
          {userData?.name && (
            <p className="mt-1 text-xs font-medium text-slate-500 truncate">
              {userData.name}
            </p>
          )}
        </div>

        {renderNavLinks()}

        {/* PIED DE SIDEBAR */}
        <div className="p-3 border-t border-slate-200 space-y-2.5 bg-slate-50/70">
          <div className="px-3 py-2.5 rounded-lg bg-white border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500">Abonnement</span>
              <span
                className={cn(
                  "text-[11px] font-semibold",
                  isSubscriptionActive
                    ? isTrial
                      ? "text-amber-700"
                      : "text-emerald-700"
                    : "text-red-700"
                )}
              >
                {isSubscriptionActive ? planName : "Expiré"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 truncate">{expiryText}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsHelpOpen(true)}
              className="h-8 text-xs"
            >
              <LifeBuoy className="h-3.5 w-3.5 text-slate-500" />
              <span>Aide</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="h-8 text-xs text-red-700 hover:text-red-800 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Quitter</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* TOPBAR */}
      <header
        id="app-topbar"
        className="md:pl-64 sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print"
      >
        <div className="h-14 px-4 sm:px-6 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden -ml-2 text-slate-700">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Ouvrir le menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0 flex flex-col bg-white">
                <SheetHeader className="p-5 border-b border-slate-200 text-left">
                  <SheetTitle className="font-headline text-lg font-extrabold text-[#0A192F]">
                    Inventaire Pro
                  </SheetTitle>
                  <p className="text-xs text-slate-500 truncate">
                    {userData?.name || "Espace de gestion"}
                  </p>
                </SheetHeader>
                {renderNavLinks(() => setIsMobileMenuOpen(false))}
                <div className="p-4 border-t border-slate-200 space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsHelpOpen(true);
                    }}
                  >
                    <LifeBuoy className="h-4 w-4" /> Aide &amp; Support
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full justify-start"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" /> Déconnexion
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 truncate">{sectionTitle}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="hidden sm:inline text-xs text-slate-500 truncate">
                {activeProfile ? activeProfile.nom : userData?.name || "Session Principale"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />

            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-slate-600"
              title="Aide & Guide"
              onClick={() => setIsHelpOpen(true)}
            >
              <LifeBuoy className="h-4 w-4" />
              <span className="sr-only">Aide</span>
            </Button>

            {canSeeAdmin && (
              <PasswordPromptDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-slate-600 relative"
                    title="Alertes & Journal de sécurité"
                  >
                    <Bell className="h-4 w-4" />
                    {notificationCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white tabular-nums">
                        {notificationCount > 9 ? "9+" : notificationCount}
                      </span>
                    )}
                    <span className="sr-only">Notifications</span>
                  </Button>
                }
                onSuccess={() => router.push("/admin")}
                actionDescription="l'accès aux alertes et journaux de sécurité"
              />
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="h-7 w-7 rounded-md bg-[#0A192F] text-white font-bold text-xs flex items-center justify-center uppercase">
                    {activeProfile?.nom ? activeProfile.nom.charAt(0) : userData?.name ? userData.name.charAt(0) : "U"}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 max-w-[130px] truncate">
                    {activeProfile?.nom || userData?.name || user?.email?.split("@")[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:inline" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-1">
                <DropdownMenuLabel className="font-normal p-3 pb-2">
                  <p className="text-xs font-bold text-slate-900">
                    {activeProfile?.nom || userData?.name || "Compte Pro"}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isPlatformOwner && (
                  <DropdownMenuItem onClick={() => router.push("/platform-admin")} className="gap-2 cursor-pointer">
                    <UserCheck className="h-4 w-4 text-amber-600" />
                    <span>Validation Comptes</span>
                  </DropdownMenuItem>
                )}
                {canSeeAdmin && (
                  <DropdownMenuItem onClick={() => setIsAccountOpen(true)} className="gap-2 cursor-pointer">
                    <User className="h-4 w-4" />
                    <span>Paramètres &amp; Ambiance</span>
                  </DropdownMenuItem>
                )}
                {activeProfile && (
                  <DropdownMenuItem onClick={() => setActiveProfile(null)} className="gap-2 cursor-pointer">
                    <UserX className="h-4 w-4" />
                    <span>Changer de Profil</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setIsHelpOpen(true)} className="gap-2 cursor-pointer">
                  <LifeBuoy className="h-4 w-4" />
                  <span>Centre d’aide</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="gap-2 text-red-700 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Déconnexion</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="md:pl-64 flex-1 flex flex-col">{children}</div>

      <HelpDialog isOpen={isHelpOpen} setIsOpen={setIsHelpOpen} />

      <Dialog open={isAccountOpen} onOpenChange={setIsAccountOpen}>
        <DialogContent className="max-w-md max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 shrink-0 border-b border-slate-200">
            <DialogTitle>Paramètres du Compte</DialogTitle>
            <DialogDescription>Personnalisez vos informations et votre thème visuel.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 p-6 space-y-5 overflow-y-auto">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">Identifiant Email</Label>
              <Input value={user?.email || ""} disabled className="bg-slate-50 font-medium" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-name" className="text-xs font-semibold text-slate-600">
                Nom de l’établissement
              </Label>
              <Input
                id="account-name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="font-semibold"
              />
            </div>

            <Separator />

            <div className="space-y-2.5">
              <Label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" /> Palette d’accentuation
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {themes.map((tItem) => (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => setAccountTheme(tItem.id)}
                    className={cn(
                      "flex items-center gap-2 p-2.5 rounded-lg border transition-colors text-left",
                      accountTheme === tItem.id
                        ? "border-[#0A192F] bg-slate-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <div className={cn("h-4 w-4 rounded-sm shrink-0", tItem.color)} />
                    <span className="text-xs font-semibold truncate">{tItem.name}</span>
                    {accountTheme === tItem.id && <Check className="h-3.5 w-3.5 ml-auto text-[#0A192F]" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="font-select" className="text-xs font-semibold text-slate-600">
                Typographie de l’application
              </Label>
              <Select value={accountFont} onValueChange={setAccountFont}>
                <SelectTrigger id="font-select">
                  <SelectValue placeholder="Choisir une police" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="font-body">Défaut (DM Sans)</SelectItem>
                  <SelectItem value="font-lato">Simple (Lato)</SelectItem>
                  <SelectItem value="font-poppins">Géométrique (Plus Jakarta)</SelectItem>
                  <SelectItem value="font-merriweather">Classique (Merriweather)</SelectItem>
                  <SelectItem value="font-playfair">Éditoriale (Playfair)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="p-6 pt-4 border-t border-slate-200 bg-slate-50 shrink-0 flex gap-2">
            <Button variant="outline" onClick={() => setIsAccountOpen(false)}>Annuler</Button>
            <Button onClick={handleSaveAccount}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
