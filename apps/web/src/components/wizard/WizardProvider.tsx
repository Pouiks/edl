'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { db } from '@/lib/offline';

interface EdlCase {
    id: string;
    accessToken: string;
    caseNumber: string;
    type: 'ENTRY' | 'EXIT';
    status: string;
    property?: any;
    parties?: any[];
    meters?: any[];
    keysAccess?: any[];
    rooms?: any[];
}

interface WizardContextType {
    edlCase: EdlCase | null;
    loading: boolean;
    error: string | null;
    currentStep: number;
    totalSteps: number;
    isOnline: boolean;
    isDirty: boolean;
    setCurrentStep: (step: number) => void;
    updateEdlCase: (data: Partial<EdlCase>) => Promise<void>;
    saveProgress: () => Promise<void>;
    token: string;
    syncWithServer: () => Promise<void>;
}

const WizardContext = createContext<WizardContextType | null>(null);

interface WizardProviderProps {
    children: ReactNode;
    edlCaseId: string;
    token: string;
    jwt?: string;
    edlType: 'ENTRY' | 'EXIT';
}

export function WizardProvider({ children, edlCaseId, token, jwt, edlType }: WizardProviderProps) {
    const [edlCase, setEdlCase] = useState<EdlCase | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentStep, setCurrentStep] = useState(0);
    const [isOnline, setIsOnline] = useState(true);
    const [isDirty, setIsDirty] = useState(false);
    // Prefer JWT from prompt, or load from localStorage. Fallback to basic token if needed.
    const [authToken, setAuthToken] = useState<string>('');

    const totalSteps = edlType === 'EXIT' ? 8 : 7;

    // Initialize Auth Token
    useEffect(() => {
        if (jwt) {
            localStorage.setItem('wizardToken', jwt);
            setAuthToken(jwt);
        } else {
            const stored = localStorage.getItem('wizardToken');
            if (stored) setAuthToken(stored);
            else setAuthToken(token); // Fallback to path token if no JWT found
        }
    }, [jwt, token]);

    // Monitor online status
    useEffect(() => {
        // ... (keep existing implementation or re-paste if preferred, cutting for brevity if not changing)
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        setIsOnline(navigator.onLine);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Load data from IndexedDB first, then sync
    useEffect(() => {
        if (!authToken) return; // Wait for auth token

        async function loadData() {
            try {
                // Try to load from local DB first
                const localData = await db.getEdlCase(edlCaseId);
                if (localData) {
                    setEdlCase(localData);
                    setLoading(false);
                }

                // Sync with server if online
                if (navigator.onLine) {
                    await syncWithServer();
                }
            } catch (err) {
                console.error(err);
                // Don't show error immediately to UI if specific load fails, just loading state
                setLoading(false);
            }
        }

        loadData();
    }, [edlCaseId, authToken]); // Depend on authToken

    // ... (updateEdlCase and saveProgress remain similar)
    const updateEdlCase = async (data: Partial<EdlCase>) => {
        if (!edlCase) return;

        const updated = { ...edlCase, ...data };
        setEdlCase(updated);
        setIsDirty(true);

        await db.saveEdlCase(updated);
    };

    const saveProgress = async () => {
        if (!edlCase || !isDirty) return;

        await db.saveEdlCase(edlCase);

        if (isOnline) {
            await syncWithServer();
        } else {
            await db.queueSync({
                type: 'UPDATE',
                edlCaseId: edlCase.id,
                data: edlCase,
                timestamp: Date.now()
            });
        }

        setIsDirty(false);
    };

    const syncWithServer = async () => {
        if (!isOnline || !authToken) return;

        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/v1/edl-cases/${edlCaseId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${authToken}`
                    }
                }
            );

            if (res.ok) {
                const serverData = await res.json();
                setEdlCase(serverData);
                await db.saveEdlCase(serverData);
            } else if (res.status === 401) {
                console.error('Unauthorized sync');
                // Optionally redirect to login or expiry page
            }
        } catch (err) {
            console.error('Sync error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <WizardContext.Provider value={{
            edlCase,
            loading,
            error,
            currentStep,
            totalSteps,
            isOnline,
            isDirty,
            setCurrentStep,
            updateEdlCase,
            saveProgress,
            syncWithServer,
            token: authToken // Expose the working auth token
        }}>
            {children}
            {!isOnline && (
                <div className="offline-banner">
                    Mode hors-ligne - Vos données seront synchronisées dès le retour de la connexion
                </div>
            )}
        </WizardContext.Provider>
    );
}

export function useWizard() {
    const context = useContext(WizardContext);
    if (!context) {
        throw new Error('useWizard must be used within WizardProvider');
    }
    return context;
}
