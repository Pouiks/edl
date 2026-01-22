'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';
import { PhotoUpload } from '@/components/PhotoUpload';

const KEY_TYPES = [
    { value: 'DOOR_KEY', label: 'Clé de porte' },
    { value: 'MAILBOX_KEY', label: 'Clé boîte aux lettres' },
    { value: 'CELLAR_KEY', label: 'Clé cave' },
    { value: 'BADGE', label: 'Badge' },
    { value: 'REMOTE', label: 'Télécommande' },
    { value: 'INTERCOM', label: 'Interphone' },
    { value: 'PARKING_GATE', label: 'Bip parking' },
    { value: 'OTHER', label: 'Autre' }
];

const CONDITIONS = [
    { value: 'VERY_GOOD', label: 'Très bon' },
    { value: 'GOOD', label: 'Bon' },
    { value: 'FAIR', label: 'Passable' },
    { value: 'POOR', label: 'Mauvais' }
];

export default function KeysPage() {
    const { edlCase, updateEdlCase, saveProgress } = useWizard();
    const [keys, setKeys] = useState(edlCase?.keysAccess || []);

    const addKey = () => {
        setKeys([...keys, {
            type: 'DOOR_KEY',
            description: 'Clé',
            quantity: 1,
            condition: 'GOOD',
            comment: ''
        }]);
    };

    const updateKey = (index: number, field: string, value: any) => {
        const updated = [...keys];
        updated[index] = { ...updated[index], [field]: value };
        setKeys(updated);
    };

    const removeKey = (index: number) => {
        setKeys(keys.filter((_: any, i: number) => i !== index));
    };

    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const { token } = useWizard();
    const router = useRouter();

    const handleSave = async () => {
        setSaveStatus('saving');
        await updateEdlCase({ keysAccess: keys });
        await saveProgress();
        setSaveStatus('saved');
        setTimeout(() => {
            setSaveStatus('idle');
            // Navigate to next step
            router.push(`/c/${token}/rooms`);
        }, 500);
    };

    return (
        <div className="step-card">
            <h2 className="step-title">Clés et accès</h2>

            <p className="text-gray-600 mb-6">
                Listez toutes les clés, badges et dispositifs d'accès remis.
            </p>

            {keys.map((key: any, index: number) => (
                <div key={index} className="border rounded-lg p-4 mb-4">
                    <div className="flex justify-between items-center mb-3">
                        <select
                            value={key.type}
                            onChange={(e) => updateKey(index, 'type', e.target.value)}
                            className="form-input w-auto"
                        >
                            {KEY_TYPES.map(t => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                        </select>
                        <button
                            onClick={() => removeKey(index)}
                            className="text-red-500 text-sm hover:underline"
                        >
                            Supprimer
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="form-label">Description</label>
                            <input
                                type="text"
                                value={key.description}
                                onChange={(e) => updateKey(index, 'description', e.target.value)}
                                className="form-input"
                            />
                        </div>
                        <div>
                            <label className="form-label">Quantité</label>
                            <input
                                type="number"
                                min="1"
                                value={key.quantity}
                                onChange={(e) => updateKey(index, 'quantity', parseInt(e.target.value))}
                                className="form-input"
                            />
                        </div>
                        <div>
                            <label className="form-label">État</label>
                            <select
                                value={key.condition}
                                onChange={(e) => updateKey(index, 'condition', e.target.value)}
                                className="form-input"
                            >
                                {CONDITIONS.map(c => (
                                    <option key={c.value} value={c.value}>{c.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="form-label">Commentaire</label>
                        <input
                            type="text"
                            value={key.comment || ''}
                            onChange={(e) => updateKey(index, 'comment', e.target.value)}
                            className="form-input"
                            placeholder="Observations..."
                        />
                    </div>
                </div>
            ))}

            <button
                onClick={addKey}
                className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 mb-6"
            >
                + Ajouter un élément
            </button>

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
