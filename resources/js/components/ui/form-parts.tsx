import type { ReactNode } from 'react';

/** All validation messages of a form, one line each. */
export function FormErrors({ errors }: { errors: Record<string, string> }) {
    return (
        <>
            {Object.values(errors).map((error, index) => (
                <p className="amg-error" role="alert" key={index}>
                    {error}
                </p>
            ))}
        </>
    );
}

/** Cancel and save buttons at the foot of a modal form. */
export function FormActions({
    processing,
    onCancel,
    saveLabel = 'Simpan',
    extra,
}: {
    processing: boolean;
    onCancel: () => void;
    saveLabel?: string;
    extra?: ReactNode;
}) {
    return (
        <div className="amg-modal-actions">
            {extra}
            <button type="button" className="amg-button" onClick={onCancel}>
                Batal
            </button>
            <button
                type="submit"
                className="amg-button amg-primary"
                disabled={processing}
            >
                {saveLabel}
            </button>
        </div>
    );
}
