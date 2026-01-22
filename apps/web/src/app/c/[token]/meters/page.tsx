'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';
import { PhotoUpload } from '@/components/PhotoUpload';
import { METER_LABELS } from '@edl/shared/constants';

export default function MetersPage() {
    const { edlCase, updateEdlCase, saveProgress, token } = useWizard();
    const router = useRouter();
    const [meters, setMeters] = useState<any[]>(edlCase?.meters || []);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

    const addMeter = (type: string) => {
        // Prevent duplicates for standard meters (unless type is OTHER)
        if (meters.some((m: any) => m.type === type) && type !== 'OTHER') {
            return;
        }

        setMeters([...meters, {
            type,
            meterNumber: '',
            indexValue: '', // Initialize as empty string
            unit: type === 'ELECTRICITY' ? 'kWh' : type.includes('WATER') ? 'm³' : 'kWh',
            comment: ''
        }]);
    };

    const updateMeter = (index: number, field: string, value: any) => {
        const updated = [...meters];
        updated[index] = { ...updated[index], [field]: value };
        setMeters(updated);
    };

    const removeMeter = (index: number) => {
        setMeters(meters.filter((_: any, i: number) => i !== index));
    };

    const handleSave = async () => {
        setSaveStatus('saving');
        // Convert string values to numbers for API
        const formattedMeters = meters.map((m: any) => ({
            ...m,
            indexValue: m.indexValue === '' ? 0 : Number(m.indexValue)
        }));
        await updateEdlCase({ meters: formattedMeters });
        await saveProgress();
        setSaveStatus('saved');

        // Navigate to Keys
        setTimeout(() => {
            setSaveStatus('idle');
            router.push(`/c/${token}/keys`);
        }, 500);
    };

    // Logic to determine available meters
    const availableMeters = Object.entries(METER_LABELS).filter(([type]) => {
        if (type === 'OTHER') return true;
        return !meters.some((m: any) => m.type === type);
    });

    return (
        <div className="step-card">
            <h2 className="step-title">Relevé des compteurs</h2>

            {/* Existing Meters List */}
            <div className="space-y-6 mb-8">
                {meters.map((meter: any, index: number) => (
                    <div key={index} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative">
                        <button
                            onClick={() => removeMeter(index)}
                            className="absolute top-3 right-3 text-gray-400 hover:text-red-500 transition-colors p-1"
                            title="Supprimer"
                        >
                            ✕
                        </button>

                        <div className="flex items-center gap-3 mb-4">
                            <div className={`p-2 rounded-lg ${meter.type === 'ELECTRICITY' ? 'bg-yellow-100 text-yellow-700' :
                                meter.type === 'COLD_WATER' ? 'bg-blue-100 text-blue-700' :
                                    meter.type === 'HOT_WATER' ? 'bg-red-100 text-red-700' :
                                        'bg-gray-100 text-gray-700'
                                }`}>
                                {meter.type === 'ELECTRICITY' ? '⚡' :
                                    meter.type.includes('WATER') ? '💧' : '📊'}
                            </div>
                            <h3 className="font-semibold text-gray-900">{METER_LABELS[meter.type]}</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="label">Numéro de compteur</label>
                                    <input
                                        type="text"
                                        value={meter.meterNumber}
                                        onChange={(e) => updateMeter(index, 'meterNumber', e.target.value)}
                                        className="input-field font-mono"
                                        placeholder="Ex: 123456"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div className="col-span-1">
                                        <label className="label">Index (Relevé)</label>
                                        <input
                                            type="number"
                                            value={meter.indexValue}
                                            onChange={(e) => updateMeter(index, 'indexValue', e.target.value)}
                                            className="input-field text-lg font-bold text-gray-900"
                                            step="any"
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="label">Unité</label>
                                        <div className="pt-2 px-3 text-gray-600 font-medium">
                                            {meter.unit}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="label mb-2">Photo du relevé</label>
                                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                    <PhotoUpload
                                        edlCaseId={edlCase?.id || ''}
                                        category="METER_PHOTO"
                                        // Use a unique ID combination for meter photos if ID missing
                                        roomId={`meter-${index}`}
                                        onUpload={() => { }}
                                        maxPhotos={2}
                                        initialPhotos={meter.photoMedia ? [{ id: meter.photoMedia.id, url: meter.photoMedia.storagePath || '' }] : []}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {meters.length === 0 && (
                    <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                        <p className="text-gray-500">Aucun compteur ajouté.</p>
                    </div>
                )}
            </div>

            {/* Add Meter Section */}
            <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-6 mb-8">
                <p className="text-sm font-medium text-blue-900 mb-3">Ajouter un autre compteur :</p>
                <div className="flex flex-wrap gap-2">
                    {availableMeters.map(([type, label]) => (
                        <button
                            key={type}
                            onClick={() => addMeter(type)}
                            className="group flex items-center gap-2 px-4 py-2 bg-white border border-blue-200 hover:border-blue-400 hover:text-blue-700 rounded-lg shadow-sm transition-all"
                        >
                            <span className="bg-blue-100 text-blue-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">+</span>
                            <span className="text-sm font-medium">{label}</span>
                        </button>
                    ))}
                    {availableMeters.length === 0 && (
                        <span className="text-sm text-gray-400 italic flex items-center gap-2">
                            <span>✓</span> Tous les types de compteurs ont été ajoutés
                        </span>
                    )}
                </div>
            </div>

            <button
                onClick={handleSave}
                className={`btn-primary w-full shadow-lg transition-all transform active:scale-95 ${saveStatus === 'saved'
                    ? 'bg-green-600 hover:bg-green-700 ring-2 ring-green-300'
                    : ''
                    }`}
            >
                {saveStatus === 'saving' ? 'Enregistrement...' :
                    saveStatus === 'saved' ? 'Enregistré avec succès ✓' :
                        'Enregistrer et continuer'}
            </button>
        </div>
    );
}
