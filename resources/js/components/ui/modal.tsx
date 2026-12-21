import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import IconButton from './icon-button';

/** A dialog built on the native <dialog>; its content is mounted only while it is open, so forms start fresh. */
export default function Modal({
    open,
    title,
    onClose,
    children,
    wide = false,
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const element = dialog.current;
        if (!element) return;
        if (open && !element.open) element.showModal();
        if (!open && element.open) element.close();
    }, [open]);

    return (
        <dialog
            ref={dialog}
            className={`amg-modal${wide ? ' is-wide' : ''}`}
            aria-labelledby={titleId}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            {open && (
                <div className="amg-modal-box">
                    <header>
                        <h2 id={titleId}>{title}</h2>
                        <IconButton icon={X} label="Tutup" onClick={onClose} />
                    </header>
                    <div className="amg-modal-body">{children}</div>
                </div>
            )}
        </dialog>
    );
}

type Ask = {
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
};

/** Replaces window.confirm: `if (await ask({...})) …`, and render `dialog` once in the page. */
export function useConfirm() {
    const [state, setState] = useState<
        (Ask & { resolve: (answer: boolean) => void }) | null
    >(null);

    const ask = (options: Ask) =>
        new Promise<boolean>((resolve) => setState({ ...options, resolve }));
    const answer = (value: boolean) => {
        state?.resolve(value);
        setState(null);
    };

    const dialog = (
        <Modal
            open={state !== null}
            title={state?.title ?? ''}
            onClose={() => answer(false)}
        >
            <p className="amg-preline">{state?.message}</p>
            <div className="amg-modal-actions">
                <button
                    type="button"
                    className="amg-button"
                    onClick={() => answer(false)}
                >
                    Batal
                </button>
                <button
                    type="button"
                    className={`amg-button ${state?.danger === false ? 'amg-primary' : 'amg-primary amg-danger-fill'}`}
                    onClick={() => answer(true)}
                >
                    {state?.confirmLabel ?? 'Hapus'}
                </button>
            </div>
        </Modal>
    );

    return { ask, dialog };
}
