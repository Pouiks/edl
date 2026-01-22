'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';
import { SignaturePad } from '@/components/SignaturePad';

export default function SignaturePage() {
    const router = useRouter();
    const { edlCase, updateEdlCase, saveProgress } = useWizard();
    // Use local state to track new signatures in this session
    // Initialize with existing signatures from edlCase if any (though edlCase updates might lag)
    const [localSignatures, setLocalSignatures] = useState<Record<string, any>>({});
    const [finalizing, setFinalizing] = useState(false);

    const realSigners = edlCase?.parties?.filter((p: any) =>
        p.role === 'TENANT' || p.role === 'OWNER' || p.role === 'MANAGER'
    ) || [];

    // Fallback for demo if no parties defined
    const signers = realSigners.length > 0 ? realSigners : [
        { id: 'mock-tenant', role: 'TENANT', firstName: 'Jean', lastName: 'Dupont' },
        { id: 'mock-owner', role: 'OWNER', firstName: 'Agence', lastName: 'Immo' }
    ];

    const isSigned = (partyId: string) => {
        // Check local state OR backend state
        const party = edlCase?.parties?.find((p: any) => p.id === partyId);
        return localSignatures[partyId] || party?.signatureId;
    };

    const handleSign = async (partyId: string, data: { signatureData: string; hash: string }) => {
        try {
            const token = localStorage.getItem('wizardToken') || edlCase?.accessToken; // Fallback

            // Note: In a real app we might want to handle errors if token is missing

            const proof = {
                timestamp: new Date().toISOString(),
                ipAddress: 'client',
                userAgent: navigator.userAgent,
                consentTextVersion: '1.0',
                consentText: "Je certifie avoir effectué cet état des lieux et en accepter le contenu.",
                signatureHash: data.hash
            };

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCase?.id}/sign`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        partyId: partyId,
                        type: 'CANVAS',
                        signatureData: data.signatureData,
                        proof
                    })
                }
            );

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                console.error('Signature failed', errorData);
                throw new Error(errorData.message || 'Erreur lors de la signature');
            }

            setLocalSignatures(prev => ({ ...prev, [partyId]: data }));

            // Refresh wizard data to confirm sync? 
            // updateEdlCase({}) triggers re-fetch if implemented, simpler to just set local state.
        } catch (error) {
            console.error('Signature error:', error);
            alert("Erreur lors de l'enregistrement de la signature. Veuillez réessayer.");
        }
    };

    const handleFinalize = async () => {
        setFinalizing(true);
        // Navigate to finalize page
        router.push(`/c/${edlCase?.accessToken}/finalize`);
    };

    // Check if ALL signers have signed
    const allSigned = signers.length > 0 && signers.every((p: any) => isSigned(p.id));

    return (
        <div className="step-card max-w-5xl"> {/* Wider container for 2 columns */}
            <h2 className="step-title">Signatures</h2>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8 text-sm text-blue-800">
                <p className="font-bold mb-1">Dernière étape !</p>
                <p>
                    Veuillez apposer ci-dessous les signatures de toutes les parties présentes.
                    Vous pouvez signer dans l'ordre de votre choix.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {signers.map((party: any) => {
                    const signed = isSigned(party.id);

                    return (
                        <div key={party.id} className={`border rounded-xl p-6 transition-all ${signed ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200 shadow-sm'
                            }`}>
                            <div className="mb-4 text-center">
                                <h3 className="text-lg font-bold text-gray-900">
                                    {party.firstName} {party.lastName}
                                </h3>
                                <div className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 mt-1">
                                    {party.role === 'TENANT' ? 'LOCATAIRE' :
                                        party.role === 'OWNER' ? 'PROPRIÉTAIRE' :
                                            party.role === 'MANAGER' ? 'GESTIONNAIRE' : party.role}
                                </div>
                            </div>

                            {signed ? (
                                <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-green-200 rounded-lg bg-green-50/50">
                                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-3">
                                        <span className="text-2xl text-green-600">✓</span>
                                    </div>
                                    <p className="text-green-800 font-medium">Signé</p>
                                    <p className="text-xs text-green-600 mt-1">
                                        {new Date().toLocaleDateString()}
                                    </p>
                                </div>
                            ) : (
                                <div className="animate-fadeIn">
                                    <SignaturePad
                                        onSave={(data) => handleSign(party.id, data)}
                                    // onClear is handled internally by SignaturePad for the canvas itself
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="border-t pt-6">
                <button
                    onClick={handleFinalize}
                    disabled={!allSigned || finalizing}
                    className={`btn-primary w-full py-4 text-lg shadow-xl transition-all ${!allSigned ? 'opacity-50 cursor-not-allowed bg-gray-400' :
                        'bg-green-600 hover:bg-green-700 hover:scale-[1.01]'
                        }`}
                >
                    {finalizing ? 'Finalisation...' :
                        allSigned ? 'Terminer et générer l\'état des lieux' :
                            'En attente des signatures...'}
                </button>
                {!allSigned && (
                    <p className="text-center text-sm text-gray-500 mt-3">
                        Toutes les parties doivent signer pour terminer.
                    </p>
                )}
            </div>
        </div>
    );
}
