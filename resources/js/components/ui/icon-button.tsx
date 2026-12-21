import type { LucideIcon } from 'lucide-react';

/** A square icon-only button; the label is spoken by screen readers and shown as a tooltip. */
export default function IconButton({
    icon: Icon,
    label,
    danger = false,
    onClick,
    disabled,
}: {
    icon: LucideIcon;
    label: string;
    danger?: boolean;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            className={`amg-icon-button${danger ? ' amg-danger' : ''}`}
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
        >
            <Icon size={18} aria-hidden="true" />
        </button>
    );
}
