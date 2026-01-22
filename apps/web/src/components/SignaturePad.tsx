'use client';

import { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';

interface SignaturePadProps {
    onSave: (data: { signatureData: string; hash: string }) => void;
    onClear?: () => void;
}

export function SignaturePad({ onSave, onClear }: SignaturePadProps) {
    const sigRef = useRef<SignatureCanvas>(null);
    const [isEmpty, setIsEmpty] = useState(true);

    const handleClear = () => {
        sigRef.current?.clear();
        setIsEmpty(true);
        onClear?.();
    };

    const handleSave = async () => {
        if (!sigRef.current || sigRef.current.isEmpty()) return;

        const dataUrl = sigRef.current.toDataURL('image/png');

        // Generate hash
        const encoder = new TextEncoder();
        const data = encoder.encode(dataUrl);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        onSave({ signatureData: dataUrl, hash });
    };

    return (
        <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white">
                <SignatureCanvas
                    ref={sigRef}
                    canvasProps={{
                        className: 'signature-canvas w-full h-48',
                        style: { touchAction: 'none' }
                    }}
                    onBegin={() => setIsEmpty(false)}
                />
            </div>

            <div className="flex gap-3">
                <button
                    type="button"
                    onClick={handleClear}
                    className="btn-secondary flex-1"
                >
                    Effacer
                </button>
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={isEmpty}
                    className="btn-primary flex-1"
                >
                    Valider la signature
                </button>
            </div>

            <p className="text-xs text-gray-500 text-center">
                En signant, vous acceptez les conditions d'utilisation et confirmez
                l'exactitude des informations fournies.
            </p>
        </div>
    );
}
