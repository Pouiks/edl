'use client';

import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';

export default function WizardIndexPage({ params }: { params: { token: string } }) {
    const router = useRouter();
    const { edlCase, loading } = useWizard();
    // Use token from params for initial navigation, or fallback to context if somehow params missing (unlikely in page)
    const token = params?.token;

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
            </div>
        );
    }

    return (
        <div className="step-card">
            <h1 className="step-title">Bienvenue</h1>
            <p className="text-gray-600 mb-6">
                Vous allez réaliser un état des lieux {edlCase?.type === 'ENTRY' ? "d'entrée" : 'de sortie'}.
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-medium text-blue-800 mb-2">
                    Ce formulaire comprend les étapes suivantes :
                </h3>
                <ol className="list-decimal list-inside text-blue-700 space-y-1">
                    <li>Informations générales et parties</li>
                    <li>Relevé des compteurs</li>
                    <li>Clés et accès</li>
                    <li>État des pièces</li>
                    <li>Récapitulatif et réserves</li>
                    <li>Signatures</li>
                </ol>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <p className="text-yellow-800 text-sm">
                    <strong>Mode hors-ligne :</strong> Vos données sont automatiquement
                    sauvegardées. Vous pouvez continuer même sans connexion internet.
                </p>
            </div>

            <button
                onClick={() => router.push(`/c/${token}/context`)}
                className="btn-primary w-full"
            >
                Commencer l'état des lieux
            </button>
        </div>
    );
}
