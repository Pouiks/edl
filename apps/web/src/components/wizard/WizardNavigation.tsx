'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useWizard } from './WizardProvider';

const STEPS = [
    { id: 'context', label: 'Contexte' },
    { id: 'meters', label: 'Compteurs' },
    { id: 'keys', label: 'Clés' },
    { id: 'rooms', label: 'Pièces' },
    { id: 'summary', label: 'Récap' },
    { id: 'signature', label: 'Signature' },
    { id: 'finalize', label: 'Finaliser' }
];

export function WizardNavigation() {
    const router = useRouter();
    const pathname = usePathname();
    const { edlCase, saveProgress, currentStep, setCurrentStep, token } = useWizard();

    // const token = edlCase?.accessToken || ''; // Removed, using token from context
    // Sync current step with URL
    const currentStepId = pathname.split('/').pop();
    const urlStepIndex = STEPS.findIndex(s => s.id === currentStepId);

    // Use URL step if valid, otherwise fallback to context
    const activeStep = urlStepIndex !== -1 ? urlStepIndex : currentStep;

    // Update context if URL mismatch (useful for progress bars etc)
    if (urlStepIndex !== -1 && urlStepIndex !== currentStep) {
        // We wrap in timeout to avoid bad setState during render
        setTimeout(() => setCurrentStep(urlStepIndex), 0);
    }

    const handlePrevious = async () => {
        await saveProgress();
        const prevStep = Math.max(0, activeStep - 1);
        setCurrentStep(prevStep);
        router.push(`/c/${token}/${STEPS[prevStep]?.id || ''}`);
    };

    const handleNext = async () => {
        await saveProgress();
        const nextStep = Math.min(STEPS.length - 1, activeStep + 1);
        setCurrentStep(nextStep);
        router.push(`/c/${token}/${STEPS[nextStep]?.id || ''}`);
    };

    const isFirstStep = activeStep === 0;
    const isLastStep = activeStep === STEPS.length - 1;

    return (
        <nav className="bg-white border-t border-gray-200 sticky bottom-0 z-40">
            <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between">
                <button
                    onClick={handlePrevious}
                    disabled={isFirstStep}
                    className="btn-secondary"
                >
                    ← Précédent
                </button>

                <button
                    onClick={handleNext}
                    disabled={isLastStep}
                    className="btn-primary"
                >
                    {isLastStep ? 'Terminer' : 'Suivant →'}
                </button>
            </div>
        </nav>
    );
}
