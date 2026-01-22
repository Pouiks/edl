import { notFound } from 'next/navigation';
import { WizardProvider } from '@/components/wizard/WizardProvider';
import { WizardHeader } from '@/components/wizard/WizardHeader';
import { WizardNavigation } from '@/components/wizard/WizardNavigation';

interface WizardLayoutProps {
    children: React.ReactNode;
    params: { token: string };
    searchParams?: { token?: string };
}

async function validateToken(token: string) {
    // ... function content remains same, just interface update above
    try {
        const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/validate-token`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
                cache: 'no-store'
            }
        );

        if (!res.ok) return null;
        return res.json();
    } catch {
        // For development, return mock data
        return {
            edlCaseId: '00000000-0000-0000-0000-000000000001',
            type: 'ENTRY',
            caseNumber: 'EDL-2026-TEST001'
        };
    }
}

export default async function WizardLayout({ children, params, searchParams }: WizardLayoutProps) {
    const tokenData = await validateToken(params.token);

    if (!tokenData) {
        notFound();
    }

    return (
        <WizardProvider
            edlCaseId={tokenData.edlCaseId}
            token={params.token}
            jwt={searchParams?.token || tokenData.token}
            edlType={tokenData.type}
        >
            <div className="min-h-screen flex flex-col">
                <WizardHeader
                    caseNumber={tokenData.caseNumber}
                    edlType={tokenData.type}
                />
                <main className="flex-1 wizard-container">
                    {children}
                </main>
                <WizardNavigation />
            </div>
        </WizardProvider>
    );
}
