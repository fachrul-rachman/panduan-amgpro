/** A rupiah field: shows "Rp" and thousands separators (10.000.000) while the value stays a whole number. */
export default function MoneyInput({
    value,
    onChange,
    required = false,
    disabled = false,
    max = 1_000_000_000_000,
}: {
    value: number | null;
    onChange: (value: number | null) => void;
    required?: boolean;
    disabled?: boolean;
    max?: number;
}) {
    return (
        <span className="amg-money">
            <span aria-hidden="true">Rp</span>
            <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                required={required}
                disabled={disabled}
                value={value === null ? '' : value.toLocaleString('id-ID')}
                onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '');
                    onChange(digits === '' ? null : Math.min(Number(digits), max));
                }}
            />
        </span>
    );
}
