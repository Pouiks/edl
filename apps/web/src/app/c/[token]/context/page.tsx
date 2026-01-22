'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useWizard } from '@/components/wizard/WizardProvider';

const partySchema = z.object({
    role: z.string(),
    civility: z.string().optional(),
    firstName: z.string().min(1, 'Prénom requis'),
    lastName: z.string().min(1, 'Nom requis'),
    email: z.string().email('Email invalide').optional().or(z.literal('')),
    phone: z.string().optional(),
    presence: z.enum(['PRESENT', 'ABSENT', 'REPRESENTED'])
});

const formSchema = z.object({
    scheduledDate: z.string().optional(),
    generalNotes: z.string().optional(),
    parties: z.array(partySchema).min(1, 'Il faut au moins une partie présente')
});

type FormData = z.infer<typeof formSchema>;

export default function ContextPage() {
    // Correctly get 'token' from context to build URL, or from URL params if preferred. 
    // WizardProvider exposes 'token'
    const { edlCase, updateEdlCase, saveProgress, token } = useWizard();
    const router = useRouter();
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

    const { register, control, handleSubmit, formState: { errors } } = useForm<FormData>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            scheduledDate: edlCase?.scheduledDate ? new Date(edlCase.scheduledDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            generalNotes: edlCase?.generalNotes || '',
            // Ensure parties is populated correctly. 
            // If edlCase.parties is empty, provide a default entry so inputs render.
            parties: (edlCase?.parties && edlCase.parties.length > 0) ? edlCase.parties : [
                {
                    role: 'TENANT',
                    firstName: 'Jean',
                    lastName: 'Dupont',
                    presence: 'PRESENT',
                    email: 'jean.dupont@email.com',
                    phone: '06 12 34 56 78'
                }
            ]
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "parties"
    });

    const onSubmit = async (data: FormData) => {
        setSaveStatus('saving');
        await updateEdlCase(data);
        await saveProgress();
        setSaveStatus('saved');
        setTimeout(() => {
            setSaveStatus('idle');
            router.push(`/c/${token}/meters`);
        }, 500);
    };

    return (
        <div className="step-card">
            <h2 className="step-title">Informations générales</h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Date */}
                <div className="field">
                    <label className="form-label">Date de l'état des lieux</label>
                    <input
                        type="date"
                        {...register('scheduledDate')}
                        className="form-input"
                    />
                </div>

                {/* Property info (read-only) */}
                {edlCase?.property && (
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                        <h3 className="font-medium text-gray-900 mb-2">Logement</h3>
                        <p className="text-gray-600 text-sm">
                            {(edlCase.property.address as any)?.line1}<br />
                            {(edlCase.property.address as any)?.postalCode} {(edlCase.property.address as any)?.city}
                        </p>
                        <p className="text-sm font-medium text-primary-600 mt-2">
                            {edlCase.property.type} - {edlCase.property.surfaceArea} m²
                        </p>
                    </div>
                )}

                {/* Parties */}
                <div>
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-medium text-gray-900">Parties présentes</h3>
                        <button
                            type="button"
                            onClick={() => append({ role: 'TENANT', firstName: '', lastName: '', presence: 'PRESENT' })}
                            className="text-sm text-primary-600 font-medium hover:underline"
                        >
                            + Ajouter une partie
                        </button>
                    </div>

                    {fields.map((field, index) => (
                        <div key={field.id} className="border border-gray-200 rounded-lg p-4 mb-4 bg-gray-50/50">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex flex-col">
                                    <select
                                        {...register(`parties.${index}.role`)}
                                        className="text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0 mb-1"
                                    >
                                        <option value="TENANT">Locataire</option>
                                        <option value="OWNER">Propriétaire</option>
                                        <option value="MANAGER">Gestionnaire</option>
                                        <option value="GUARANTOR">Garant</option>
                                        <option value="WITNESS">Témoin</option>
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <select
                                        {...register(`parties.${index}.presence`)}
                                        className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                                    >
                                        <option value="PRESENT">Présent</option>
                                        <option value="ABSENT">Absent</option>
                                        <option value="REPRESENTED">Représenté</option>
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => remove(index)}
                                        className="text-gray-400 hover:text-red-500 transition-colors"
                                        title="Supprimer"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div>
                                    <input
                                        {...register(`parties.${index}.firstName`)}
                                        placeholder="Prénom"
                                        className={`form-input ${errors.parties?.[index]?.firstName ? 'border-red-500' : ''}`}
                                    />
                                    {errors.parties?.[index]?.firstName && (
                                        <p className="text-xs text-red-500 mt-1">{errors.parties[index]?.firstName?.message}</p>
                                    )}
                                </div>
                                <div>
                                    <input
                                        {...register(`parties.${index}.lastName`)}
                                        placeholder="Nom"
                                        className={`form-input ${errors.parties?.[index]?.lastName ? 'border-red-500' : ''}`}
                                    />
                                    {errors.parties?.[index]?.lastName && (
                                        <p className="text-xs text-red-500 mt-1">{errors.parties[index]?.lastName?.message}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    {...register(`parties.${index}.email`)}
                                    type="email"
                                    placeholder="Email (optionnel)"
                                    className="form-input"
                                />
                                <input
                                    {...register(`parties.${index}.phone`)}
                                    type="tel"
                                    placeholder="Téléphone (optionnel)"
                                    className="form-input"
                                />
                            </div>
                        </div>
                    ))}

                    {fields.length === 0 && (
                        <div className="text-center py-6 bg-red-50 rounded-lg border border-red-100 text-red-600 text-sm mb-4">
                            Aucune partie ajoutée. Veuillez en ajouter au moins une.
                        </div>
                    )}

                    {errors.parties && !Array.isArray(errors.parties) && (
                        <p className="text-sm text-red-600 text-center mb-4">
                            {(errors.parties as any).message}
                        </p>
                    )}
                </div>

                {/* Notes */}
                <div className="field">
                    <label className="form-label">Notes générales</label>
                    <textarea
                        {...register('generalNotes')}
                        rows={3}
                        className="form-input"
                        placeholder="Observations générales..."
                    />
                </div>

                <div className="pt-2">
                    <button
                        type="submit"
                        className={`btn-primary w-full shadow-lg transition-all transform active:scale-95 ${saveStatus === 'saved'
                            ? 'bg-green-600 hover:bg-green-700 ring-2 ring-green-300'
                            : ''
                            }`}
                    >
                        {saveStatus === 'saving' ? 'Enregistrement...' :
                            saveStatus === 'saved' ? 'Enregistré avec succès ✓' :
                                'Enregistrer et continuer'}
                    </button>

                    {/* Debug validation errors */}
                    {Object.keys(errors).length > 0 && (
                        <p className="text-xs text-red-500 text-center mt-2 animate-pulse">
                            Veuillez remplir les champs obligatoires (ex: Prénom/Nom)
                        </p>
                    )}
                </div>
            </form>
        </div>
    );
}
