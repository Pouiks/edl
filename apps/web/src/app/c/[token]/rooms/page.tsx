'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWizard } from '@/components/wizard/WizardProvider';
import { PhotoUpload } from '@/components/PhotoUpload';
import { ROOM_LABELS, DEFECT_TYPE_LABELS, DEFECT_SEVERITY_LABELS } from '@edl/shared/constants';

// We need to map constants because sometimes they might be undefined if imports fail or circular dep issues
// Safe fallbacks
const SAFE_ROOM_LABELS = ROOM_LABELS || {};
const SAFE_DEFECT_TYPES = DEFECT_TYPE_LABELS || {};
const SAFE_SEVERITIES = DEFECT_SEVERITY_LABELS || {};

export default function RoomsPage() {
    const { edlCase, updateEdlCase, saveProgress, token } = useWizard();
    const router = useRouter();
    const [rooms, setRooms] = useState<any[]>(edlCase?.rooms || []);
    const [activeRoom, setActiveRoom] = useState<number | null>(null);
    const [showAddRoom, setShowAddRoom] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

    const addRoom = (type: string) => {
        const count = rooms.filter((r: any) => r.type === type).length;
        const label = SAFE_ROOM_LABELS[type as keyof typeof SAFE_ROOM_LABELS] || type;
        const name = count > 0 ? `${label} ${count + 1}` : label;

        const newRoom = {
            type,
            name,
            overallCondition: 'GOOD',
            generalNotes: '',
            elements: [],
            defects: []
        };

        const updatedRooms = [...rooms, newRoom];
        setRooms(updatedRooms);
        setActiveRoom(updatedRooms.length - 1);
        setShowAddRoom(false);
    };

    const updateRoom = (index: number, field: string, value: any) => {
        const updated = [...rooms];
        updated[index] = { ...updated[index], [field]: value };
        setRooms(updated);
    };

    const addDefect = (roomIndex: number) => {
        const updated = [...rooms];
        updated[roomIndex].defects = [...(updated[roomIndex].defects || []), {
            type: 'WEAR',
            severity: 'MINOR',
            description: '',
            preciseLocation: ''
        }];
        setRooms(updated);
    };

    const removeDefect = (roomIndex: number, defectIndex: number) => {
        const updated = [...rooms];
        updated[roomIndex].defects = updated[roomIndex].defects.filter((_: any, i: number) => i !== defectIndex);
        setRooms(updated);
    };

    const updateDefect = (roomIndex: number, defectIndex: number, field: string, value: any) => {
        const updated = [...rooms];
        updated[roomIndex].defects[defectIndex] = { ...updated[roomIndex].defects[defectIndex], [field]: value };
        setRooms(updated);
    };

    const handleSave = async () => {
        setSaveStatus('saving');
        await updateEdlCase({ rooms });
        await saveProgress();
        setSaveStatus('saved');
        setTimeout(() => {
            setSaveStatus('idle');
            router.push(`/c/${token}/summary`);
        }, 500);
    };

    return (
        <div className="step-card">
            <div className="flex justify-between items-center mb-4">
                <h2 className="step-title mb-0">État des pièces</h2>
                <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">{rooms.length} pièce(s)</span>
            </div>

            {/* Room Tabs */}
            <div className="flex overflow-x-auto gap-2 mb-6 pb-2 no-scrollbar">
                {rooms.map((room: any, index: number) => (
                    <button
                        key={index}
                        onClick={() => { setActiveRoom(index); setShowAddRoom(false); }}
                        className={`px-4 py-2 rounded-lg whitespace-nowrap text-sm font-medium transition-all shadow-sm flex-shrink-0 ${activeRoom === index
                            ? 'bg-primary-600 text-white ring-2 ring-primary-200'
                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
                            }`}
                    >
                        {room.name}
                    </button>
                ))}
                <button
                    onClick={() => { setActiveRoom(null); setShowAddRoom(true); }}
                    className={`px-3 py-2 rounded-lg whitespace-nowrap text-sm font-medium border-2 border-dashed flex-shrink-0 transition-all ${showAddRoom
                        ? 'border-primary-500 text-primary-600 bg-primary-50'
                        : 'border-gray-300 text-gray-500 hover:border-primary-500 hover:text-primary-600 hover:bg-white'
                        }`}
                >
                    + Ajouter
                </button>
            </div>

            {/* Add Room Selection */}
            {(showAddRoom || rooms.length === 0) && activeRoom === null && (
                <div className="border border-gray-200 rounded-xl p-6 bg-gray-50 shadow-inner">
                    <p className="text-gray-700 font-medium mb-4 text-center">Sélectionnez le type de pièce à ajouter :</p>
                    <div className="flex flex-wrap justify-center gap-3">
                        {Object.entries(SAFE_ROOM_LABELS).map(([type, label]) => (
                            <button
                                key={type}
                                onClick={() => addRoom(type)}
                                className="px-4 py-3 bg-white shadow-sm border border-gray-200 hover:border-primary-500 hover:text-primary-600 rounded-xl text-sm font-medium transition-all"
                            >
                                + {label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Active Room Form */}
            {activeRoom !== null && rooms[activeRoom] && (
                <div className="space-y-6 animate-fadeIn">
                    {/* Header */}
                    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la pièce</label>
                            <input
                                type="text"
                                value={rooms[activeRoom].name}
                                onChange={(e) => updateRoom(activeRoom, 'name', e.target.value)}
                                className="input-field"
                            />
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">État général</label>
                            <div className="flex flex-wrap gap-2">
                                {['VERY_GOOD', 'GOOD', 'FAIR', 'POOR', 'VERY_POOR'].map((rating) => (
                                    <button
                                        key={rating}
                                        onClick={() => updateRoom(activeRoom, 'overallCondition', rating)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${rooms[activeRoom].overallCondition === rating
                                            ? 'bg-primary-600 text-white shadow-sm'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                    >
                                        {rating === 'VERY_GOOD' ? 'Très bon' :
                                            rating === 'GOOD' ? 'Bon' :
                                                rating === 'FAIR' ? 'Moyen' :
                                                    rating === 'POOR' ? 'Mauvais' : 'Très mauvais'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Photos de la pièce</label>
                            <PhotoUpload
                                edlCaseId={edlCase?.id || ''}
                                category="ROOM_PHOTO"
                                roomId={rooms[activeRoom].id}
                                onUpload={() => { }}
                                maxPhotos={5}
                                initialPhotos={rooms[activeRoom].photos?.map((p: any) => ({
                                    id: p.id,
                                    url: p.storagePath || ''
                                }))}
                            />
                        </div>
                    </div>

                    {/* Defects Section */}
                    <div className="bg-red-50/50 border border-red-100 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-medium text-red-900 flex items-center gap-2">
                                <span>⚠️</span> Anomalies / Dégradations
                            </h3>
                            <button
                                onClick={() => addDefect(activeRoom)}
                                className="text-sm bg-white border border-red-200 text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg shadow-sm transition-colors"
                            >
                                + Ajouter une anomalie
                            </button>
                        </div>

                        <div className="space-y-4">
                            {rooms[activeRoom].defects?.map((defect: any, i: number) => (
                                <div key={i} className="bg-white border border-red-100 rounded-lg p-4 shadow-sm relative group">
                                    <button
                                        onClick={() => removeDefect(activeRoom, i)}
                                        className="absolute top-2 right-2 text-gray-400 hover:text-red-500 transition-colors p-1"
                                        title="Supprimer"
                                    >
                                        ✕
                                    </button>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                                        <div>
                                            <label className="label text-xs">Type</label>
                                            <select
                                                value={defect.type}
                                                onChange={(e) => updateDefect(activeRoom, i, 'type', e.target.value)}
                                                className="input-field text-sm py-1.5"
                                            >
                                                {Object.entries(SAFE_DEFECT_TYPES).map(([k, v]) => (
                                                    <option key={k} value={k}>{v as string}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="label text-xs">Gravité</label>
                                            <div className="flex gap-2">
                                                {Object.entries(SAFE_SEVERITIES).map(([sev, label]) => (
                                                    <button
                                                        key={sev}
                                                        onClick={() => updateDefect(activeRoom, i, 'severity', sev)}
                                                        className={`flex-1 py-1.5 text-xs rounded border transition-colors ${defect.severity === sev
                                                            ? 'bg-gray-800 text-white border-gray-800'
                                                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        {label as string}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="label text-xs">Description</label>
                                        <input
                                            type="text"
                                            value={defect.description}
                                            onChange={(e) => updateDefect(activeRoom, i, 'description', e.target.value)}
                                            className="input-field text-sm"
                                            placeholder="Ex: Rayure profonde sur le parquet"
                                        />
                                    </div>

                                    <div>
                                        <label className="label text-xs mb-1">Photo du défaut</label>
                                        <PhotoUpload
                                            edlCaseId={edlCase?.id || ''}
                                            category="DEFECT_PHOTO"
                                            defectId={defect.id || `temp-${activeRoom}-${i}`}
                                            onUpload={() => { }}
                                            maxPhotos={2}
                                            initialPhotos={defect.photos?.map((p: any) => ({ id: p.id, url: p.storagePath || '' }))}
                                        />
                                    </div>
                                </div>
                            ))}
                            {(!rooms[activeRoom].defects || rooms[activeRoom].defects.length === 0) && (
                                <p className="text-sm text-gray-500 italic text-center py-2">
                                    Aucune anomalie signalée pour le moment.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="pt-4">
                        <button
                            onClick={handleSave}
                            className={`btn-primary w-full shadow-lg transition-all transform active:scale-95 ${saveStatus === 'saved'
                                ? 'bg-green-600 hover:bg-green-700 ring-2 ring-green-300'
                                : ''
                                }`}
                        >
                            {saveStatus === 'saving' ? 'Enregistrement...' :
                                saveStatus === 'saved' ? 'Enregistré avec succès ✓' :
                                    'Enregistrer les modifications'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
