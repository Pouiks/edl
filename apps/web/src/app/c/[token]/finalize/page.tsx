'use client';

import { useState } from 'react';
import { useWizard } from '@/components/wizard/WizardProvider';

export default function FinalizePage() {
    const { edlCase, loading } = useWizard();
    const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);

    // Show loading state while data is being fetched
    if (loading) {
        return (
            <div className="step-card flex flex-col items-center justify-center py-12">
                <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full mb-4" />
                <p className="text-gray-500">Chargement du dossier...</p>
            </div>
        );
    }

    // Show error if case not found after loading
    if (!edlCase) {
        return (
            <div className="step-card text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                    <span className="text-3xl text-red-600">!</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Dossier introuvable</h3>
                <p className="text-gray-600 mb-6">
                    Impossible de récupérer les informations du dossier.
                    Votre session a peut-être expiré.
                </p>
                <button
                    onClick={() => window.location.reload()}
                    className="btn-primary"
                >
                    Recharger la page
                </button>
            </div>
        );
    }

    const handleFinalize = async () => {
        setStatus('processing');

        try {
            const token = localStorage.getItem('wizardToken');
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCase.id}/finalize`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        generatePdf: true,
                        sendEmails: true,
                        callbackCrm: true
                    })
                }
            );

            if (res.ok) {
                setStatus('done');
                // Poll for PDF document
                setTimeout(async () => {
                    const docsRes = await fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCase.id}/documents`,
                        { headers: { 'Authorization': `Bearer ${token}` } }
                    );
                    if (docsRes.ok) {
                        const docs = await docsRes.json();
                        if (docs.length > 0) {
                            setPdfUrl(docs[0].storagePath);
                        }
                    }
                }, 5000);
            } else {
                setStatus('error');
            }
        } catch {
            setStatus('error');
        }
    };

    return (
        <div className="step-card text-center">
            <h2 className="step-title">Finalisation</h2>

            {status === 'idle' && (
                <>
                    <div className="mb-6">
                        <div className="w-20 h-20 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-4xl">✓</span>
                        </div>
                        <p className="text-gray-600">
                            Toutes les signatures ont été recueillies.
                            <br />
                            Vous pouvez maintenant finaliser l'état des lieux.
                        </p>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left text-sm">
                        <p className="font-medium text-blue-800 mb-2">La finalisation va :</p>
                        <ul className="list-disc list-inside text-blue-700 space-y-1">
                            <li>Verrouiller définitivement le document</li>
                            <li>Générer le PDF officiel</li>
                            <li>Envoyer le document par email aux parties</li>
                            <li>Transmettre les informations au CRM</li>
                        </ul>
                    </div>

                    <button onClick={handleFinalize} className="btn-primary w-full">
                        Finaliser l'état des lieux
                    </button>
                </>
            )}

            {status === 'processing' && (
                <div className="py-8">
                    <div className="animate-spin w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full mx-auto mb-4" />
                    <p className="text-gray-600">Génération du document en cours...</p>
                </div>
            )}

            {status === 'done' && (
                <div className="py-4">
                    <div className="w-20 h-20 mx-auto mb-4 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-4xl text-white">✓</span>
                    </div>
                    <h3 className="text-xl font-semibold text-green-700 mb-2">
                        État des lieux finalisé !
                    </h3>
                    <p className="text-gray-600 mb-6">
                        Le document PDF a été généré et envoyé par email à toutes les parties.
                    </p>

                    <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600 mb-2">Numéro de dossier :</p>
                        <p className="font-mono font-medium text-lg">{edlCase?.caseNumber}</p>
                    </div>
                </div>
            )}

            {status === 'error' && (
                <div className="py-4">
                    <div className="w-20 h-20 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                        <span className="text-4xl">⚠</span>
                    </div>
                    <p className="text-red-600 mb-4">
                        Une erreur s'est produite lors de la finalisation.
                    </p>
                    <button onClick={handleFinalize} className="btn-primary">
                        Réessayer
                    </button>
                </div>
            )}
        </div>
    );
}
