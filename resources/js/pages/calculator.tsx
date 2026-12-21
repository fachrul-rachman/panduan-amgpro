import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { CalendarDays, CreditCard, Layers, RotateCcw } from 'lucide-react';
import AmgLayout from '@/components/amg-layout';
import CopyToast from '@/components/copy-toast';
import { clearSession, loadSession, saveSession } from '@/lib/session';
import { useCopy } from '@/lib/use-copy';
import {
    calculateEstimate,
    estimateText,
    rupiah,
    type Payment,
} from '@/lib/pricing';
import type { Catalog } from '@/types/pricing';

type Selection = {
    productId: number;
    quantity: number;
    payment: Payment;
    area: boolean;
    funeralId: number;
    otherId: number;
    recipients: number;
};
const storageKey = 'amg-calculator';

const defaults = (catalog: Catalog): Selection => ({
    productId: catalog.items[0]?.product.id ?? 0,
    quantity: 1,
    payment: 'early',
    area: false,
    funeralId: 0,
    otherId: 0,
    recipients: 1,
});

/** The selection of this session, checked against the current catalog so stale choices are ignored. */
function initialSelection(catalog: Catalog): Selection {
    const base = defaults(catalog);
    const saved = loadSession<Selection>(storageKey);
    const item = catalog.items.find(
        (entry) => entry.product.id === saved?.productId,
    );
    if (!saved || !item) return base;
    const serviceIds = new Set(catalog.services.map((service) => service.id));
    const quantity =
        Number.isInteger(saved.quantity) &&
        saved.quantity! >= 1 &&
        saved.quantity! <= 100
            ? saved.quantity!
            : 1;
    const known = (id: number | undefined) =>
        id !== undefined && serviceIds.has(id) ? id : 0;
    return {
        productId: item.product.id,
        quantity,
        payment:
            saved.payment === 'cash' ||
            saved.payment === 'early' ||
            saved.payment === 'installment'
                ? saved.payment
                : 'early',
        area: saved.area === true,
        funeralId: known(saved.funeralId),
        otherId: known(saved.otherId),
        recipients:
            Number.isInteger(saved.recipients) && saved.recipients! >= 1
                ? Math.min(saved.recipients!, item.product.capacity * quantity)
                : 1,
    };
}

export default function Calculator({ catalog }: { catalog: Catalog }) {
    const [initial] = useState(() => initialSelection(catalog));
    const [productId, setProductId] = useState(initial.productId);
    const [quantity, setQuantity] = useState(initial.quantity);
    const [payment, setPayment] = useState<Payment>(initial.payment);
    const [area, setArea] = useState(initial.area);
    const [funeralId, setFuneralId] = useState(initial.funeralId);
    const [otherId, setOtherId] = useState(initial.otherId);
    const [recipients, setRecipients] = useState(initial.recipients);
    const [summaryInView, setSummaryInView] = useState(false);
    const { toast, copy: copyText } = useCopy();
    const ready = catalog.items.length > 0 && catalog.period !== null;

    useEffect(() => {
        saveSession(storageKey, {
            productId,
            quantity,
            payment,
            area,
            funeralId,
            otherId,
            recipients,
        });
    }, [productId, quantity, payment, area, funeralId, otherId, recipients]);

    // On phones a compact total stays above the bottom bar until the full breakdown is on screen.
    useEffect(() => {
        const target = document.getElementById('rincian');
        if (!target) return;
        const observer = new IntersectionObserver(([entry]) =>
            setSummaryInView(entry.isIntersecting),
        );
        observer.observe(target);
        return () => observer.disconnect();
    }, [ready]);

    const item =
        catalog.items.find((entry) => entry.product.id === productId) ??
        catalog.items[0];
    const period = catalog.period;
    const funeral = catalog.services.filter(
        (service) => service.kind === 'funeral',
    );
    const other = catalog.services.filter(
        (service) => service.kind === 'other',
    );

    if (!item || !period) {
        return (
            <AmgLayout section="kalkulator">
                <Head title="Kalkulator Harga" />
                <div className="amg-heading">
                    <h1>Kalkulator Harga</h1>
                </div>
                <section className="amg-card amg-empty">
                    <h2>Harga belum tersedia</h2>
                    <p>Belum ada periode promo yang berlaku.</p>
                </section>
            </AmgLayout>
        );
    }

    const mode = item.product.cash_only ? 'cash' : payment;
    const capacity = item.product.capacity * quantity;
    const count = Math.min(recipients, capacity);
    const estimate = calculateEstimate(
        item,
        quantity,
        mode,
        area,
        count,
        funeral.find((service) => service.id === funeralId),
        other.find((service) => service.id === otherId),
    );

    function changeProduct(id: number) {
        setProductId(id);
        setPayment('early');
        setArea(false);
        setRecipients(1);
    }

    function reset() {
        const base = defaults(catalog);
        clearSession(storageKey);
        setProductId(base.productId);
        setQuantity(base.quantity);
        setPayment(base.payment);
        setArea(base.area);
        setFuneralId(base.funeralId);
        setOtherId(base.otherId);
        setRecipients(base.recipients);
    }

    function copy(formatted: boolean) {
        if (!item || !period) return;
        void copyText(
            estimateText(item, quantity, period, estimate, formatted),
        );
    }

    return (
        <AmgLayout section="kalkulator">
            <Head title="Kalkulator Harga" />
            <div className="amg-heading amg-heading-row">
                <div>
                    <h1>Kalkulator Harga</h1>
                    <p>Hitung estimasi biaya kavling dan layanan tambahan.</p>
                </div>
                <div className="amg-heading-actions">
                    <span className="amg-period">
                        <CalendarDays size={19} aria-hidden="true" />
                        {period.name}
                    </span>
                    <button
                        type="button"
                        className="amg-button"
                        onClick={reset}
                    >
                        <RotateCcw size={16} aria-hidden="true" />
                        Atur ulang
                    </button>
                </div>
            </div>
            {period.expired && (
                <p className="amg-warning" role="status">
                    Periode promo telah berakhir. Harga di bawah ini adalah
                    referensi terakhir dan perlu dikonfirmasi kembali.
                </p>
            )}
            <div className="amg-grid">
                <section className="amg-card">
                    <h2 className="amg-card-title">
                        <span className="amg-icon">
                            <Layers size={20} aria-hidden="true" />
                        </span>
                        Detail Kavling
                    </h2>
                    <div className="amg-form">
                        <label>
                            Tipe kavling
                            <select
                                value={item.product.id}
                                onChange={(event) =>
                                    changeProduct(Number(event.target.value))
                                }
                            >
                                {catalog.items.map(({ product }) => (
                                    <option key={product.id} value={product.id}>
                                        {product.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="amg-calculator-row">
                            <div>
                                <strong>
                                    {capacity} orang
                                    {quantity > 1 && ' (total)'}
                                </strong>
                                <small>
                                    {quantity > 1 &&
                                        `${item.product.capacity} orang per kavling × ${quantity} • `}
                                    {item.product.dimensions
                                        .replace(' (', ' m (')
                                        .replace(/\)$/, ' m²)')}
                                </small>
                            </div>
                            <div className="amg-counter">
                                <button
                                    type="button"
                                    aria-label="Kurangi jumlah"
                                    onClick={() => {
                                        const next = Math.max(1, quantity - 1);
                                        setQuantity(next);
                                        setRecipients(
                                            Math.min(
                                                count,
                                                next * item.product.capacity,
                                            ),
                                        );
                                    }}
                                    disabled={quantity === 1}
                                >
                                    −
                                </button>
                                <b>{quantity}</b>
                                <button
                                    type="button"
                                    aria-label="Tambah jumlah"
                                    onClick={() => setQuantity(quantity + 1)}
                                    disabled={quantity >= 100}
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    </div>
                    <hr className="amg-line" />
                    <h2 className="amg-card-title">
                        <span className="amg-icon">
                            <CreditCard size={20} aria-hidden="true" />
                        </span>
                        Pembayaran
                    </h2>
                    <div className="amg-form">
                        <span className="amg-field-label">
                            Metode pembayaran
                        </span>
                        <div className="amg-switch">
                            <button
                                type="button"
                                className={
                                    mode !== 'installment' ? 'is-active' : ''
                                }
                                aria-pressed={mode !== 'installment'}
                                onClick={() =>
                                    setPayment(
                                        item.product.cash_only
                                            ? 'cash'
                                            : 'early',
                                    )
                                }
                            >
                                Tunai
                            </button>
                            {!item.product.cash_only && (
                                <button
                                    type="button"
                                    className={
                                        mode === 'installment'
                                            ? 'is-active'
                                            : ''
                                    }
                                    aria-pressed={mode === 'installment'}
                                    onClick={() => setPayment('installment')}
                                >
                                    Cicilan 12×
                                </button>
                            )}
                        </div>
                        {mode === 'installment' && (
                            <p className="amg-muted">
                                DP 20%, sisanya diangsur 12 bulan.
                            </p>
                        )}
                        {item.product.cash_only && (
                            <p className="amg-muted">
                                Pembayaran khusus paket tunai
                                {item.discount_rate !== null
                                    ? ` • Diskon ${item.discount_rate}%`
                                    : ''}
                                .
                            </p>
                        )}
                        {!item.product.cash_only && mode !== 'installment' && (
                            <label>
                                Promo tunai
                                <select
                                    value={mode}
                                    onChange={(event) =>
                                        setPayment(
                                            event.target.value as Payment,
                                        )
                                    }
                                >
                                    <option value="cash">
                                        {item.discount_rate !== null
                                            ? `Diskon ${item.discount_rate}% • `
                                            : ''}
                                        Pelunasan 14 hari
                                    </option>
                                    <option value="early">
                                        {item.discount_rate !== null &&
                                        item.early_discount_rate !== null
                                            ? `Diskon ${item.discount_rate}% + ${item.early_discount_rate}% • `
                                            : ''}
                                        Pelunasan 7 hari
                                    </option>
                                </select>
                            </label>
                        )}
                    </div>
                    <details className="amg-additional">
                        <summary>
                            Layanan tambahan{' '}
                            {estimate.extras > 0n && (
                                <span> • {rupiah(estimate.extras)}</span>
                            )}
                        </summary>
                        <div className="amg-form">
                            {!!item.area_service_price && (
                                <label className="amg-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={area}
                                        onChange={(event) =>
                                            setArea(event.target.checked)
                                        }
                                    />
                                    {item.product.area_service_type} •{' '}
                                    {rupiah(item.area_service_price)} / unit
                                </label>
                            )}
                            <label>
                                Prosesi per lubang
                                <select
                                    value={funeralId}
                                    onChange={(event) =>
                                        setFuneralId(Number(event.target.value))
                                    }
                                >
                                    <option value={0}>Tanpa prosesi</option>
                                    {funeral.map((service) => (
                                        <option
                                            key={service.id}
                                            value={service.id}
                                        >
                                            {service.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Layanan per orang
                                <select
                                    value={otherId}
                                    onChange={(event) =>
                                        setOtherId(Number(event.target.value))
                                    }
                                >
                                    <option value={0}>
                                        Tanpa layanan lain
                                    </option>
                                    {other.map((service) => (
                                        <option
                                            key={service.id}
                                            value={service.id}
                                        >
                                            {service.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Jumlah penerima layanan
                                <input
                                    type="number"
                                    min={1}
                                    max={capacity}
                                    value={count}
                                    onChange={(event) =>
                                        setRecipients(
                                            Math.max(
                                                1,
                                                Math.min(
                                                    capacity,
                                                    Math.trunc(
                                                        Number(
                                                            event.target.value,
                                                        ),
                                                    ) || 1,
                                                ),
                                            ),
                                        )
                                    }
                                />
                            </label>
                        </div>
                    </details>
                </section>
                <section className="amg-card amg-estimate" id="rincian">
                    <div className="amg-estimate-hero">
                        <img
                            src="/calculator-hero.svg"
                            alt=""
                            aria-hidden="true"
                        />
                        <div>
                            Total estimasi<h2>{rupiah(estimate.total)}</h2>
                            <span>
                                {quantity} × {item.product.name}
                            </span>
                        </div>
                    </div>
                    <div className="amg-calculator-row">
                        <h2>Rincian Biaya</h2>
                        <small>{estimate.scheme}</small>
                    </div>
                    <dl className="amg-costs">
                        {estimate.details.map((row, index) => (
                            <div
                                key={row.label}
                                className={
                                    index === 3 ? 'amg-cost-divider' : ''
                                }
                            >
                                <dt>{row.label}</dt>
                                <dd
                                    className={
                                        row.discount ? 'amg-discount' : ''
                                    }
                                >
                                    {row.discount && '− '}
                                    {rupiah(row.amount)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    {estimate.extraRows.length > 0 && (
                        <>
                            {estimate.separate && (
                                <dl className="amg-costs amg-cost-summary">
                                    <div>
                                        <dt>Dibayar dengan cicilan</dt>
                                        <dd>{rupiah(estimate.plotTotal)}</dd>
                                    </div>
                                </dl>
                            )}
                            <h3 className="amg-cost-heading">
                                {estimate.separate
                                    ? 'Dibayar terpisah (tidak dapat dicicil)'
                                    : 'Layanan tambahan'}
                            </h3>
                            <dl className="amg-costs">
                                {estimate.extraRows.map((row) => (
                                    <div key={row.label}>
                                        <dt>{row.label}</dt>
                                        <dd>{rupiah(row.amount)}</dd>
                                    </div>
                                ))}
                            </dl>
                            {estimate.separate && (
                                <p className="amg-muted">
                                    Hanya harga kavling yang dapat dicicil.
                                    Biaya area dan layanan tambahan dibayar
                                    terpisah dari DP dan angsuran.
                                </p>
                            )}
                        </>
                    )}
                    <hr className="amg-line" />
                    <span className="amg-field-label">Salin Rincian</span>
                    <div className="amg-copy-actions">
                        <button
                            type="button"
                            className="amg-button amg-primary"
                            onClick={() => copy(true)}
                        >
                            WhatsApp
                        </button>
                        <button
                            type="button"
                            className="amg-button"
                            onClick={() => copy(false)}
                        >
                            Teks Biasa
                        </button>
                    </div>
                    <p className="amg-muted amg-calculator-note">
                        Harga kavling termasuk PPN 11%, perawatan rumput dan
                        walkway. Biaya tambahan hanya dihitung jika dipilih.
                    </p>
                </section>
            </div>
            <div className="amg-sticky-spacer" />
            <div
                className={`amg-sticky-total${summaryInView ? ' is-hidden' : ''}`}
            >
                <div>
                    <small>Total estimasi</small>
                    <strong>{rupiah(estimate.total)}</strong>
                </div>
                <button
                    type="button"
                    className="amg-button amg-primary"
                    onClick={() =>
                        document
                            .getElementById('rincian')
                            ?.scrollIntoView({ behavior: 'smooth' })
                    }
                >
                    Rincian
                </button>
            </div>
            <CopyToast message={toast} />
        </AmgLayout>
    );
}
