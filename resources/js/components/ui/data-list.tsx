import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

/**
 * A paginated list of rows with optional checkboxes and a bulk-delete bar.
 * `resetKey` goes back to page 1 and clears the selection when filters change.
 * `onBulkDelete` returns true when the rows were deleted.
 */
export default function DataList<T>({
    items,
    getKey,
    row,
    rowLabel,
    compact = false,
    actions,
    pageSize = 15,
    resetKey = '',
    empty = 'Belum ada data.',
    onBulkDelete,
}: {
    items: T[];
    getKey: (item: T) => number;
    row: (item: T) => ReactNode;
    rowLabel?: (item: T) => string;
    compact?: boolean;
    actions?: (item: T) => ReactNode;
    pageSize?: number;
    resetKey?: string;
    empty?: string;
    onBulkDelete?: (ids: number[]) => Promise<boolean>;
}) {
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Set<number>>(new Set());

    useEffect(() => {
        setPage(1);
        setSelected(new Set());
    }, [resetKey]);

    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    const current = Math.min(page, pages);
    const visible = items.slice((current - 1) * pageSize, current * pageSize);
    const keys = new Set(items.map(getKey));
    const chosen = [...selected].filter((key) => keys.has(key));
    const allChosen = items.length > 0 && chosen.length === items.length;

    function toggle(key: number) {
        const next = new Set(chosen);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        setSelected(next);
    }

    return (
        <div className="amg-list">
            {onBulkDelete && items.length > 0 && (
                <div className="amg-list-bar">
                    <label className="amg-check">
                        <input
                            type="checkbox"
                            checked={allChosen}
                            onChange={() =>
                                setSelected(
                                    allChosen ? new Set() : new Set(keys),
                                )
                            }
                        />
                        {chosen.length > 0
                            ? `${chosen.length} dipilih`
                            : `Pilih semua (${items.length})`}
                    </label>
                    {chosen.length > 0 && (
                        <div className="amg-row-actions">
                            <button
                                type="button"
                                className="amg-button amg-danger"
                                onClick={async () => {
                                    if (await onBulkDelete(chosen))
                                        setSelected(new Set());
                                }}
                            >
                                <Trash2 size={16} aria-hidden="true" />
                                Hapus terpilih
                            </button>
                            <button
                                type="button"
                                className="amg-button"
                                onClick={() => setSelected(new Set())}
                            >
                                Batal pilih
                            </button>
                        </div>
                    )}
                </div>
            )}
            {items.length === 0 && <p className="amg-muted amg-list-empty">{empty}</p>}
            {visible.map((item) => {
                const key = getKey(item);
                return (
                    <div
                        className={`amg-row${compact ? ' is-compact' : ''}${chosen.includes(key) ? ' is-selected' : ''}`}
                        key={key}
                    >
                        {onBulkDelete && (
                            <input
                                type="checkbox"
                                aria-label={rowLabel ? `Pilih ${rowLabel(item)}` : 'Pilih baris'}
                                checked={chosen.includes(key)}
                                onChange={() => toggle(key)}
                            />
                        )}
                        <div className="amg-row-main">{row(item)}</div>
                        {actions && (
                            <div className="amg-row-actions">{actions(item)}</div>
                        )}
                    </div>
                );
            })}
            {pages > 1 && (
                <nav className="amg-pager" aria-label="Halaman">
                    <span>
                        {(current - 1) * pageSize + 1}–
                        {Math.min(current * pageSize, items.length)} dari{' '}
                        {items.length}
                    </span>
                    <div className="amg-row-actions">
                        <button
                            type="button"
                            className="amg-icon-button"
                            aria-label="Halaman sebelumnya"
                            disabled={current === 1}
                            onClick={() => setPage(current - 1)}
                        >
                            <ChevronLeft size={18} aria-hidden="true" />
                        </button>
                        <strong>
                            {current} / {pages}
                        </strong>
                        <button
                            type="button"
                            className="amg-icon-button"
                            aria-label="Halaman berikutnya"
                            disabled={current === pages}
                            onClick={() => setPage(current + 1)}
                        >
                            <ChevronRight size={18} aria-hidden="true" />
                        </button>
                    </div>
                </nav>
            )}
        </div>
    );
}
