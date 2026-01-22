'use client';

import { useWizard } from './WizardProvider';

interface WizardHeaderProps {
    caseNumber: string;
    edlType: 'ENTRY' | 'EXIT';
}

export function WizardHeader({ caseNumber, edlType }: WizardHeaderProps) {
    const { currentStep, totalSteps, isDirty, isOnline } = useWizard();

    const progress = Math.round((currentStep / totalSteps) * 100);
    const typeLabel = edlType === 'ENTRY' ? "État des lieux d'entrée" : "État des lieux de sortie";

    return (
        <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-4xl mx-auto px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                    <div>
                        <h1 className="text-lg font-semibold text-gray-900">{typeLabel}</h1>
                        <p className="text-sm text-gray-500">{caseNumber}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {isDirty && (
                            <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
                                Non sauvegardé
                            </span>
                        )}
                        {!isOnline && (
                            <span className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                                Hors-ligne
                            </span>
                        )}
                    </div>
                </div>

                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-gray-500 mt-1 text-right">
                    Étape {currentStep + 1} sur {totalSteps}
                </p>
            </div>
        </header>
    );
}
