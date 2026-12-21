import { Upload } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import Modal from './modal';

/** A modal with a drop zone for a file, an error line, a preview slot, and an apply button. */
export default function ImportModal({
    open,
    title,
    description,
    accept,
    busy,
    error,
    onFile,
    onClose,
    applyLabel,
    onApply,
    children,
}: {
    open: boolean;
    title: string;
    description: ReactNode;
    accept: string;
    busy: boolean;
    error: string;
    onFile: (file: File) => void;
    onClose: () => void;
    applyLabel?: string;
    onApply?: () => void;
    children?: ReactNode;
}) {
    const [dragging, setDragging] = useState(false);
    return (
        <Modal open={open} title={title} onClose={onClose} wide>
            <p className="amg-muted">{description}</p>
            <label
                className={`amg-dropzone${dragging ? ' is-dragging' : ''}`}
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    const file = event.dataTransfer.files[0];
                    if (file && !busy) onFile(file);
                }}
            >
                <Upload size={28} aria-hidden="true" />
                <strong>{busy ? 'Memeriksa…' : 'Pilih file atau seret ke sini'}</strong>
                <span>{accept.replaceAll(',', ' / ')}</span>
                <input
                    type="file"
                    accept={accept}
                    disabled={busy}
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) onFile(file);
                    }}
                />
            </label>
            {error && (
                <p className="amg-error amg-preline" role="alert">
                    {error}
                </p>
            )}
            {children}
            <div className="amg-modal-actions">
                <button type="button" className="amg-button" onClick={onClose}>
                    Tutup
                </button>
                {applyLabel && onApply && (
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        disabled={busy}
                        onClick={onApply}
                    >
                        {applyLabel}
                    </button>
                )}
            </div>
        </Modal>
    );
}
