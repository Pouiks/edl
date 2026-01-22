'use client';

import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';
import { ROOM_TYPES, METER_TYPES } from '@edl/shared/constants';

export default function SummaryPage() {
    const { edlCase, token } = useWizard();
    const router = useRouter();

    // Calculate stats
    const defectCount = edlCase?.rooms?.reduce((acc: number, room: any) =>
        acc + (room.defects?.length || 0), 0) || 0;

    const metersCount = edlCase?.meters?.length || 0;
    const keysCount = edlCase?.keysAccess?.length || 0;

    return (
        <div className="step-card">
            <h2 className="step-title">Récapitulatif</h2>

            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-700">{metersCount}</div>
                    <div className="text-xs text-blue-600 uppercase tracking-wide">Compteurs</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-700">{keysCount}</div>
                    <div className="text-xs text-green-600 uppercase tracking-wide">Clés</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-red-700">{defectCount}</div>
                    <div className="text-xs text-red-600 uppercase tracking-wide">Anomalies</div>
                </div>
            </div>

            <div className="space-y-6">
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 font-medium">
                        Liste des pièces
                    </div>
                    <div className="divide-y divide-gray-100">
                        {edlCase?.rooms?.map((room: any, i: number) => (
                            <div key={i} className="px-4 py-3 flex justify-between items-center">
                                <div>
                                    <div className="font-medium">{room.name}</div>
                                    <div className="text-sm text-gray-500">
                                        {room.defects?.length || 0} défaut(s)
                                    </div>
                                </div>
                                <div className={`px-2 py-1 rounded text-xs font-medium ${room.overallCondition === 'VERY_GOOD' ? 'bg-green-100 text-green-800' :
                                    room.overallCondition === 'GOOD' ? 'bg-green-50 text-green-700' :
                                        room.overallCondition === 'FAIR' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-red-100 text-red-800'
                                    }`}>
                                    {room.overallCondition || '-'}
                                </div>
                            </div>
                        ))}
                        {(!edlCase?.rooms || edlCase.rooms.length === 0) && (
                            <div className="px-4 py-8 text-center text-gray-400 italic">
                                Aucune pièce ajoutée
                            </div>
                        )}
                    </div>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 font-medium">
                        Observations générales
                    </div>
                    <div className="p-4 bg-white min-h-[100px] text-gray-600">
                        {edlCase?.generalNotes || "Aucune observation générale."}
                    </div>
                </div>
            </div>

            <div className="mt-8">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800 mb-6">
                    <p className="font-bold mb-1">Attention :</p>
                    <p>
                        Une fois signé, l'état des lieux ne pourra plus être modifié.
                        Vérifiez bien toutes les informations ci-dessus.
                    </p>
                </div>

                <div className="flex gap-4">
                    <button
                        onClick={() => router.push(`/c/${token}/signature`)}
                        className="btn-primary w-full shadow-lg transition-all transform active:scale-95"
                    >
                        Valider et passer à la signature
                    </button>
                </div>
            </div>
        </div>
    );
}
