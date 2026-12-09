
"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function PaymentStatusPage() {
    const searchParams = useSearchParams();
    const status = searchParams.get('status');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Simulating a delay to process payment status, in a real scenario
        // this might involve a check with your backend.
        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 1500);

        return () => clearTimeout(timer);
    }, []);

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-[#0A192F] mb-4" />
                    <p className="text-sm text-slate-600">Vérification du statut du paiement en cours...</p>
                </div>
            );
        }

        if (status === 'success') {
            return (
                <div className="flex flex-col items-center justify-center text-center">
                    <div className="h-14 w-14 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4">
                        <CheckCircle2 className="h-8 w-8 text-emerald-700" />
                    </div>
                    <CardTitle className="text-xl font-bold font-headline text-[#0A192F] mb-2">Paiement Réussi</CardTitle>
                    <CardDescription className="text-sm text-slate-600">
                        Votre abonnement a été activé avec succès. Vous pouvez maintenant accéder à toutes les fonctionnalités.
                    </CardDescription>
                </div>
            );
        }
        
        return (
            <div className="flex flex-col items-center justify-center text-center">
                <div className="h-14 w-14 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4">
                    <XCircle className="h-8 w-8 text-rose-700" />
                </div>
                <CardTitle className="text-xl font-bold font-headline text-[#0A192F] mb-2">Échec du Paiement</CardTitle>
                <CardDescription className="text-sm text-slate-600">
                    Une erreur est survenue lors de la transaction. Veuillez réessayer ou contacter le support si le problème persiste.
                </CardDescription>
            </div>
        );
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
            <Card className="w-full max-w-md text-center border-slate-200 bg-white overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-slate-50/70 py-5">
                    <h1 className="text-xl font-bold font-headline text-[#0A192F] tracking-tight">Inventaire Pro</h1>
                </CardHeader>
                <CardContent className="p-8">
                    {renderContent()}
                </CardContent>
                <div className="p-5 border-t border-slate-100 bg-slate-50/40">
                    {!isLoading && (
                         <Link href="/dashboard">
                            <Button className="w-full h-10 bg-[#0A192F] hover:bg-[#112240] font-semibold">
                                {status === 'success' ? "Accéder à l'application" : "Retourner à l'accueil"}
                            </Button>
                        </Link>
                    )}
                </div>
            </Card>
        </main>
    );
}

    