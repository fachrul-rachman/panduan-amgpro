import { useEffect, useState } from 'react';

function copyWithSelection(text: string): boolean {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        field.remove();
    }
}

/** Copies text to the clipboard (also on plain-HTTP pages) and reports it in a short-lived toast. */
export function useCopy() {
    const [toast, setToast] = useState('');

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(''), 2500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    async function copy(text: string) {
        let done = false;
        try {
            await navigator.clipboard.writeText(text);
            done = true;
        } catch {
            done = copyWithSelection(text);
        }
        setToast(
            done
                ? 'Berhasil disalin.'
                : 'Gagal menyalin. Salin teks secara manual.',
        );
    }

    return { toast, copy };
}
