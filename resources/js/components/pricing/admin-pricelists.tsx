import { router, useForm } from '@inertiajs/react';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import ImportModal from '@/components/ui/import-modal';
import MoneyInput from '@/components/ui/money-input';
import Modal, { useConfirm } from '@/components/ui/modal';
import SearchInput from '@/components/ui/search-input';
import {
    emptyAmounts,
    exportPricelist,
    previewPricelist,
    readPricelist,
} from '@/lib/pricelist-import';
import { deleteMany } from '@/lib/bulk-delete';
import { rupiah } from '@/lib/pricing';
import {
    priceFields,
    type PriceField,
    type PriceItem,
    type PriceRow,
    type Pricelist,
    type Product,
} from '@/types/pricing';

const cashOnlyFields: PriceField[] = [
    'booking_fee',
    'cash_normal_price',
    'cash_promo_price',
    'area_service_price',
    'discount_rate',
];
const groups: [string, PriceField[]][] = [
    ['Umum', ['booking_fee']],
    [
        'Tunai',
        [
            'cash_normal_price',
            'cash_promo_price',
            'cash_early_price',
            'discount_rate',
            'early_discount_rate',
        ],
    ],
    [
        'Cicilan',
        [
            'installment_normal_price',
            'installment_promo_price',
            'down_payment',
            'monthly_installment',
        ],
    ],
    ['Layanan area', ['area_service_price']],
];
const label = (key: PriceField) =>
    priceFields.find(([field]) => field === key)?.[1] ?? key;
const show = (value: number | null, key: PriceField) =>
    value === null ? '—' : key.endsWith('_rate') ? `${value}%` : rupiah(value);

function PriceForm({
    list,
    products,
    item,
    onDone,
}: {
    list: Pricelist;
    products: Product[];
    item: PriceItem | null;
    onDone: () => void;
}) {
    const available = products.filter(
        (product) =>
            !list.items.some((entry) => entry.product_id === product.id),
    );
    const amounts = emptyAmounts();
    if (item) for (const [key] of priceFields) amounts[key] = item[key];
    const form = useForm({
        rows: [{ product_id: item?.product_id ?? 0, ...amounts }],
    });
    const row = form.data.rows[0];
    const product = products.find((entry) => entry.id === row.product_id);
    const setField = (key: PriceField, value: number | null) =>
        form.setData('rows', [{ ...row, [key]: value }]);
    const changes = item
        ? priceFields.filter(([key]) => row[key] !== item[key])
        : [];
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(`/admin/pricelists/${list.id}/items`, {
            preserveScroll: true,
            onSuccess: onDone,
        });
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Produk
                <select
                    required
                    disabled={item !== null}
                    value={row.product_id || ''}
                    onChange={(event) =>
                        form.setData('rows', [
                            { ...row, product_id: Number(event.target.value) },
                        ])
                    }
                >
                    <option value="">Pilih produk</option>
                    {(item ? products : available).map((entry) => (
                        <option value={entry.id} key={entry.id}>
                            {entry.name}
                        </option>
                    ))}
                </select>
            </label>
            {product &&
                groups.map(([title, keys]) => {
                    const fields = keys.filter(
                        (key) =>
                            !product.cash_only || cashOnlyFields.includes(key),
                    );
                    return fields.length === 0 ? null : (
                        <fieldset className="amg-fieldset" key={title}>
                            <legend>{title}</legend>
                            <div className="amg-fields-grid">
                                {fields.map((key) => {
                                    const rate = key.endsWith('_rate');
                                    return (
                                        <label key={key}>
                                            {label(key)}
                                            {rate ? (
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    step={0.01}
                                                    value={row[key] ?? ''}
                                                    onChange={(event) =>
                                                        setField(
                                                            key,
                                                            event.target
                                                                .value === ''
                                                                ? null
                                                                : Number(
                                                                      event
                                                                          .target
                                                                          .value,
                                                                  ),
                                                        )
                                                    }
                                                />
                                            ) : (
                                                <MoneyInput
                                                    required={
                                                        key !==
                                                        'area_service_price'
                                                    }
                                                    disabled={
                                                        key ===
                                                            'area_service_price' &&
                                                        !product.area_service_type
                                                    }
                                                    value={row[key]}
                                                    onChange={(value) =>
                                                        setField(key, value)
                                                    }
                                                />
                                            )}
                                            {item && row[key] !== item[key] && (
                                                <small className="amg-hint">
                                                    Sebelumnya{' '}
                                                    {show(item[key], key)}
                                                </small>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                    );
                })}
            {item && (
                <div className="amg-preview">
                    <h3>Perubahan yang akan disimpan</h3>
                    {changes.length === 0 ? (
                        <p className="amg-muted">Belum ada perubahan.</p>
                    ) : (
                        <ul className="amg-changes">
                            {changes.map(([key]) => (
                                <li key={key}>
                                    {label(key)}: <s>{show(item[key], key)}</s>{' '}
                                    → <b>{show(row[key], key)}</b>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
            <FormErrors errors={form.errors} />
            <FormActions
                processing={form.processing || !row.product_id}
                onCancel={onDone}
                saveLabel="Simpan harga"
            />
        </form>
    );
}

function ListForm({
    pricelists,
    list,
    onDone,
}: {
    pricelists: Pricelist[];
    list: Pricelist | null;
    onDone: (created: boolean) => void;
}) {
    const form = useForm({ name: list?.name ?? '', copy_from: '' });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => onDone(list === null),
        };
        if (list) form.put(`/admin/pricelists/${list.id}`, options);
        else form.post('/admin/pricelists', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Nama pricelist
                <input
                    required
                    maxLength={100}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
            </label>
            {!list && (
                <label>
                    Salin dari pricelist (opsional)
                    <select
                        value={form.data.copy_from}
                        onChange={(event) =>
                            form.setData('copy_from', event.target.value)
                        }
                    >
                        <option value="">Mulai dari kosong</option>
                        {pricelists.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.name}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            <FormErrors errors={form.errors} />
            <FormActions
                processing={form.processing}
                onCancel={() => onDone(false)}
            />
        </form>
    );
}

function ImportPrices({
    list,
    products,
    open,
    onClose,
}: {
    list: Pricelist;
    products: Product[];
    open: boolean;
    onClose: () => void;
}) {
    const [preview, setPreview] = useState<PriceRow[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const close = () => {
        setPreview([]);
        setError('');
        onClose();
    };
    async function choose(file: File) {
        setBusy(true);
        setError('');
        setPreview([]);
        try {
            const rows = await readPricelist(file, products);
            setPreview(await previewPricelist(list.id, rows));
        } catch (failure) {
            setError(
                failure instanceof Error
                    ? failure.message
                    : 'File gagal dibaca.',
            );
        } finally {
            setBusy(false);
        }
    }
    function apply() {
        setBusy(true);
        router.post(
            `/admin/pricelists/${list.id}/items`,
            { rows: preview },
            {
                preserveScroll: true,
                onSuccess: close,
                onError: (errors) => setError(Object.values(errors).join('\n')),
                onFinish: () => setBusy(false),
            },
        );
    }
    return (
        <ImportModal
            open={open}
            title={`Unggah template — ${list.name}`}
            description="Gunakan template CSV dengan kode produk yang sudah terdaftar. Isi nominal rupiah tanpa pemisah ribuan, kosongkan kolom yang tidak berlaku, dan hapus baris produk yang tidak ingin diimpor."
            accept=".xlsx,.csv"
            busy={busy}
            error={error}
            onFile={(file) => void choose(file)}
            onClose={close}
            applyLabel={
                preview.length > 0
                    ? `Simpan ${preview.length} harga`
                    : undefined
            }
            onApply={apply}
        >
            {preview.length > 0 && (
                <div className="amg-preview">
                    <h3>Pratinjau {preview.length} harga</h3>
                    <div className="amg-table-scroll">
                        <table className="amg-table">
                            <thead>
                                <tr>
                                    <th>Produk</th>
                                    {priceFields.map(([key, text]) => (
                                        <th key={key}>{text}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((price) => (
                                    <tr key={price.product_id}>
                                        <th>
                                            {
                                                products.find(
                                                    (product) =>
                                                        product.id ===
                                                        price.product_id,
                                                )?.name
                                            }
                                        </th>
                                        {priceFields.map(([key]) => (
                                            <td key={key}>
                                                {show(price[key], key)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </ImportModal>
    );
}

function PriceListPanel({
    list,
    products,
    onRemoved,
}: {
    list: Pricelist;
    products: Product[];
    onRemoved: () => void;
}) {
    const [term, setTerm] = useState('');
    const [price, setPrice] = useState<PriceItem | 'new' | null>(null);
    const [renaming, setRenaming] = useState(false);
    const [importing, setImporting] = useState(false);
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const name = (id: number) =>
        products.find((product) => product.id === id)?.name ?? '';
    const shown = list.items.filter((item) =>
        name(item.product_id).toLowerCase().includes(needle),
    );
    const missing = products.some(
        (product) =>
            !list.items.some((entry) => entry.product_id === product.id),
    );

    return (
        <section className="amg-card">
            <div className="amg-heading-row">
                <div>
                    <h2>{list.name}</h2>
                    <p className="amg-muted">
                        {list.items.length} produk • dipakai{' '}
                        {list.periods_count} periode promo
                    </p>
                </div>
                <div className="amg-heading-actions">
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        onClick={() => exportPricelist(list, products)}
                    >
                        <Download size={16} aria-hidden="true" />
                        Unduh template
                    </button>
                    <button
                        type="button"
                        className="amg-button"
                        onClick={() => setImporting(true)}
                    >
                        <Upload size={16} aria-hidden="true" />
                        Unggah template
                    </button>
                    <IconButton
                        icon={Pencil}
                        label="Ubah nama pricelist"
                        onClick={() => setRenaming(true)}
                    />
                    <IconButton
                        icon={Trash2}
                        label={
                            list.periods_count > 0
                                ? 'Pricelist masih dipakai periode promo'
                                : 'Hapus pricelist'
                        }
                        danger
                        disabled={list.periods_count > 0}
                        onClick={async () => {
                            if (
                                await ask({
                                    title: 'Hapus pricelist',
                                    message: `Hapus pricelist ${list.name} beserta semua harganya?`,
                                })
                            )
                                router.delete(`/admin/pricelists/${list.id}`, {
                                    onSuccess: onRemoved,
                                });
                        }}
                    />
                </div>
            </div>
            <div className="amg-toolbar">
                <SearchInput
                    label="Cari produk"
                    placeholder="Cari produk…"
                    value={term}
                    onChange={setTerm}
                />
                <button
                    type="button"
                    className="amg-button"
                    disabled={!missing}
                    onClick={() => setPrice('new')}
                >
                    <Plus size={16} aria-hidden="true" />
                    Tambah harga produk
                </button>
            </div>
            <DataList
                items={shown}
                compact
                getKey={(item) => item.id}
                rowLabel={(item) => name(item.product_id)}
                resetKey={term + list.id}
                empty={
                    list.items.length
                        ? 'Produk tidak ditemukan.'
                        : 'Belum ada harga. Tambahkan harga produk atau unggah template.'
                }
                onBulkDelete={async (ids) => {
                    if (
                        !(await ask({
                            title: 'Hapus harga terpilih',
                            message: `Hapus ${ids.length} harga produk dari pricelist ini?`,
                        }))
                    )
                        return false;
                    return deleteMany(
                        `/admin/pricelists/${list.id}/items`,
                        ids,
                    );
                }}
                row={(item) => (
                    <>
                        <strong>{name(item.product_id)}</strong>
                        <div className="amg-facts">
                            <span>
                                Normal{' '}
                                <b>
                                    {show(
                                        item.cash_normal_price,
                                        'cash_normal_price',
                                    )}
                                </b>
                            </span>
                            <span>
                                Promo 14 hari{' '}
                                <b>
                                    {show(
                                        item.cash_promo_price,
                                        'cash_promo_price',
                                    )}
                                </b>
                            </span>
                            {item.cash_early_price !== null && (
                                <span>
                                    7 hari{' '}
                                    <b>
                                        {show(
                                            item.cash_early_price,
                                            'cash_early_price',
                                        )}
                                    </b>
                                </span>
                            )}
                            <span>
                                Booking fee{' '}
                                <b>{show(item.booking_fee, 'booking_fee')}</b>
                            </span>
                            {item.monthly_installment !== null && (
                                <span>
                                    Cicilan/bln{' '}
                                    <b>
                                        {show(
                                            item.monthly_installment,
                                            'monthly_installment',
                                        )}
                                    </b>
                                </span>
                            )}
                        </div>
                    </>
                )}
                actions={(item) => (
                    <IconButton
                        icon={Pencil}
                        label={`Edit harga ${name(item.product_id)}`}
                        onClick={() => setPrice(item)}
                    />
                )}
            />
            <Modal
                open={price !== null}
                title={
                    price === 'new'
                        ? 'Tambah harga produk'
                        : `Edit harga ${price ? name(price.product_id) : ''}`
                }
                onClose={() => setPrice(null)}
                wide
            >
                {price !== null && (
                    <PriceForm
                        list={list}
                        products={products}
                        item={price === 'new' ? null : price}
                        onDone={() => setPrice(null)}
                    />
                )}
            </Modal>
            <Modal
                open={renaming}
                title="Ubah nama pricelist"
                onClose={() => setRenaming(false)}
            >
                {renaming && (
                    <ListForm
                        pricelists={[]}
                        list={list}
                        onDone={() => setRenaming(false)}
                    />
                )}
            </Modal>
            <ImportPrices
                list={list}
                products={products}
                open={importing}
                onClose={() => setImporting(false)}
            />
            {dialog}
        </section>
    );
}

export default function AdminPricelists({
    pricelists,
    products,
}: {
    pricelists: Pricelist[];
    products: Product[];
}) {
    const [selected, setSelected] = useState(pricelists[0]?.id ?? 0);
    const [adding, setAdding] = useState(false);
    const list =
        pricelists.find((entry) => entry.id === selected) ?? pricelists[0];
    return (
        <div className="amg-stack">
            <div className="amg-toolbar">
                <select
                    aria-label="Pilih pricelist"
                    value={list?.id ?? ''}
                    onChange={(event) =>
                        setSelected(Number(event.target.value))
                    }
                >
                    {pricelists.length === 0 && (
                        <option value="">Belum ada pricelist</option>
                    )}
                    {pricelists.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                            {entry.name}
                        </option>
                    ))}
                </select>
                <button
                    type="button"
                    className="amg-button"
                    onClick={() => setAdding(true)}
                >
                    <Plus size={16} aria-hidden="true" />
                    Pricelist baru
                </button>
                <p className="amg-muted">
                    Satu pricelist dapat dipakai beberapa periode promo;
                    mengubah harga memengaruhi semuanya.
                </p>
            </div>
            {list && (
                <PriceListPanel
                    key={list.id}
                    list={list}
                    products={products}
                    onRemoved={() => setSelected(0)}
                />
            )}
            <Modal
                open={adding}
                title="Pricelist baru"
                onClose={() => setAdding(false)}
            >
                {adding && (
                    <ListForm
                        pricelists={pricelists}
                        list={null}
                        onDone={(created) => {
                            setAdding(false);
                            if (created) setSelected(0);
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
