import type { ArrivalItem } from "@/components/arrival-tab";
import type { Expense } from "@/components/calculations-tab";
import type { StockItem } from "@/components/stock-tab";
import type { Timestamp } from "firebase/firestore";

export interface CalculationData {
    date: string;
    managerName: string;
    managerPhone?: string;
    oldStock: number;
    arrivalTotal: number;
    generalStock: number;
    currentStockTotal: number;
    theoreticalSales: number;
    encaissement: number;
    reste: number;
    totalExpenses: number;
    finalReste: number;
    especeGerant: number;
    finalResult: number;
}

export interface StockMovement {
    nom: string;
    initial: number; // En bouteilles
    arrival: number; // En casiers/cartons (pour affichage)
    arrivalUnits: number; // En bouteilles (pour calcul)
    theoretical: number; // En bouteilles
    physical: number; // En bouteilles
    sold: number; // En bouteilles
    unitPrice: number;
    totalValue: number;
    type: string; // Type de conditionnement (casier, carton, etc.)
    trous?: number; // Nombre de trous pour les conversions historiques
}

export interface ChangeLog {
    type: 'stock' | 'expense_added' | 'expense_removed' | 'field' | 'arrival_added' | 'arrival_removed' | 'arrival_modified';
    champ: string;
    ancienneValeur: any;
    nouvelleValeur: any;
}

export interface Modification {
    dateModification: string;
    changements: ChangeLog[];
}
  
export interface HistoryEntry extends CalculationData {
    id: string; 
    stockDetails: StockItem[];
    arrivalDetails: ArrivalItem[];
    expenseDetails: Expense[];
    movements?: StockMovement[];
    modifieLe?: string; 
    modificationLog?: Modification[]; 
    isDeleted?: boolean; // Pour la restauration
    deletedAt?: Timestamp | null;
}

export interface SecurityLog {
    id: string;
    timestamp: Timestamp;
    type: 'anomaly' | 'correction' | 'deletion' | 'suspicious' | 'lockout' | 'manual_block' | 'price_change' | 'config_change' | 'drink_deletion' | 'security_alert';
    managerName: string;
    message: string;
    details?: any;
    severity: 'low' | 'medium' | 'high';
}

export interface ProfilePermissions {
    canSeeHistory: boolean;
    canSeeAnalysis: boolean;
    canSeeBilan: boolean;
    canSeeAdmin: boolean;
}

export interface Manager {
    id: string; 
    nom: string;
    telephone: string;
    dateEntree: string; 
    pinCode: string; 
    permissions: ProfilePermissions;
    failedPinAttempts?: number;
    isBlocked?: boolean;
    blockedUntil?: Timestamp | null;
    accessExpiresAt?: Timestamp | null; // Heure à laquelle l'accès s'auto-bloque
    isOwner?: boolean; // Marqueur pour le profil maître
    isCashier?: boolean; // Si vrai, le nom apparaît dans le choix du gérant pour le point
    securityQuestion?: string; // Question secrète pour le patron
    securityAnswer?: string; // Réponse secrète pour le patron
}

export interface UserPreferences {
    font?: string;
    theme?: string;
}

export interface ConnectionInfo {
    timestamp: Timestamp;
    device: string;
    browser: string;
    ip?: string;
    city?: string;
}

export interface UserSecurity {
    failedAttempts: number;
    isLocked: boolean;
    lockReason?: string;
    lockedAt?: Timestamp;
    lastConnection?: ConnectionInfo;
    lastLogin?: Timestamp;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface UserData {
    uid: string;
    email: string;
    name: string;
    fullName?: string;
    phone?: string;
    city?: string;
    sector?: string;
    notes?: string;
    approvalStatus?: ApprovalStatus;
    requestedAt?: Timestamp | string | null;
    approvedAt?: Timestamp | string | null;
    approvedBy?: string | null;
    rejectedAt?: Timestamp | string | null;
    rejectionReason?: string | null;
    createdAt: Timestamp;
    finAbonnement: Timestamp | string | null;
    preferences: UserPreferences;
    security: UserSecurity;
}
