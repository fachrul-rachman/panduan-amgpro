import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Download,
    ExternalLink,
    ImagePlus,
    Pencil,
    Plus,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout, { galleryTabs } from '@/components/admin-layout';
import SectionTabs from '@/components/section-tabs';
import DriveImage from '@/components/drive-image';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import ImportModal from '@/components/ui/import-modal';
import Modal, { useConfirm } from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import SearchInput from '@/components/ui/search-input';
import { deleteMany } from '@/lib/bulk-delete';
import { driveView } from '@/lib/drive';
import {
    exportGallery,
    parseBulkLines,
    parseGalleryRows,
} from '@/lib/gallery-import';
import { ApiError, postJson, rowErrors } from '@/lib/post-json';
import { readTable } from '@/lib/table-file';
import type {
    AdminGalleryCategory,
    AdminGalleryItem,
    GalleryInputRow,
    GalleryPlanRow,
    ProductName,
} from '@/types/content';

const actionLabel = {
    new: 'Baru',
    update: 'Diperbarui',
    same: 'Tidak berubah',
};

type Props = { categories: AdminGalleryCategory[]; items: AdminGalleryItem[] };
type Pending = {
    input: GalleryInputRow[];
    replace: boolean;
    plan: GalleryPlanRow[];
};

/** Preview and apply for bulk entry and file import: the server checks and classifies every row first. */
function useReview(onApplied: () => void) {
    const [pending, setPending] = useState<Pending | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function review(
        input: () => Promise<GalleryInputRow[]>,
        replace: boolean,
        offset: number,
    ) {
        setError('');
        setPending(null);
        setBusy(true);
        try {
            const rows = await input();
            const result = await postJson<{ rows: GalleryPlanRow[] }>(
                '/admin/gallery/preview',
                { rows, replace },
            );
            setPending({ input: rows, replace, plan: result.rows });
        } catch (failure) {
            setError(
                failure instanceof ApiError
                    ? rowErrors(failure, offset)
                    : failure instanceof Error
                      ? failure.message
                      : 'Pratinjau gagal.',
            );
        } finally {
            setBusy(false);
        }
    }
    function apply() {
        if (!pending) return;
        setBusy(true);
        router.post(
            '/admin/gallery/import',
            { rows: pending.input, replace: pending.replace },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setPending(null);
                    onApplied();
                },
                onFinish: () => setBusy(false),
            },
        );
    }
    return { pending, setPending, error, setError, busy, review, apply };
}

function PlanTable({ pending }: { pending: Pending }) {
    return (
        <div className="amg-preview">
            <h3>
                Pratinjau {pending.plan.length} foto
                {pending.replace && ' (mengganti seluruh koleksi promo)'}
            </h3>
            <div className="amg-table-scroll">
                <table className="amg-table">
                    <thead>
                        <tr>
                            <th>Status</th>
                            <th>Kategori</th>
                            <th>Nama</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pending.plan.map((row, index) => (
                            <tr key={index}>
                                <td>{actionLabel[row.action]}</td>
                                <td>
                                    {row.category}
                                    {row.new_category && ' (baru)'}
                                </td>
                                <td>{row.name}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function BulkAdd({
    categories,
    items,
    onDone,
}: Props & { onDone: () => void }) {
    const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 0);
    const [lines, setLines] = useState('');
    const [replace, setReplace] = useState(false);
    const { pending, setPending, error, busy, review, apply } =
        useReview(onDone);
    const category = categories.find((entry) => entry.id === categoryId);

    return (
        <div className="amg-form">
            <p className="amg-muted">
                Satu foto per baris: <code>Nama | link</code>. Nama boleh
                dikosongkan. Gunakan link file Google Drive (bukan folder) yang
                dibagikan untuk siapa saja.
            </p>
            <label>
                Kategori
                <select
                    value={categoryId}
                    onChange={(event) => {
                        setCategoryId(Number(event.target.value));
                        setReplace(false);
                        setPending(null);
                    }}
                >
                    {categories.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                            {entry.name}
                        </option>
                    ))}
                </select>
            </label>
            <textarea
                className="amg-textarea amg-message"
                aria-label="Daftar foto"
                placeholder={
                    'Single | https://drive.google.com/file/d/…/view\nDouble | https://drive.google.com/file/d/…/view'
                }
                value={lines}
                onChange={(event) => {
                    setLines(event.target.value);
                    setPending(null);
                }}
            />
            {category?.is_monthly_promo && (
                <label className="amg-check">
                    <input
                        type="checkbox"
                        checked={replace}
                        onChange={(event) => {
                            setReplace(event.target.checked);
                            setPending(null);
                        }}
                    />
                    Ganti seluruh koleksi promo bulanan dengan daftar ini
                </label>
            )}
            {error && (
                <p className="amg-error amg-preline" role="alert">
                    {error}
                </p>
            )}
            {pending && <PlanTable pending={pending} />}
            <div className="amg-modal-actions">
                <button type="button" className="amg-button" onClick={onDone}>
                    Batal
                </button>
                <button
                    type="button"
                    className="amg-button"
                    disabled={busy || !lines.trim() || !category}
                    onClick={() =>
                        void review(
                            () =>
                                Promise.resolve(
                                    parseBulkLines(
                                        lines,
                                        category!.name,
                                        items
                                            .filter(
                                                (item) =>
                                                    item.gallery_category_id ===
                                                    category!.id,
                                            )
                                            .map((item) => item.name),
                                    ),
                                ),
                            replace,
                            1,
                        )
                    }
                >
                    Pratinjau
                </button>
                {pending && (
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        disabled={busy}
                        onClick={apply}
                    >
                        Terapkan {pending.plan.length} foto
                    </button>
                )}
            </div>
        </div>
    );
}

function ImportGallery({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const close = () => {
        setPending(null);
        setError('');
        onClose();
    };
    const { pending, setPending, error, setError, busy, review, apply } =
        useReview(close);
    return (
        <ImportModal
            open={open}
            title="Unggah template gallery"
            description="Kolom: Kategori, Nama, Link. Foto dengan kategori dan nama yang sama diperbarui, yang lain ditambahkan. Kategori yang belum ada dibuat otomatis. Unduh template sebagai contoh."
            accept=".xlsx,.csv"
            busy={busy}
            error={error}
            onFile={(file) =>
                void review(
                    async () => parseGalleryRows(await readTable(file)),
                    false,
                    2,
                )
            }
            onClose={close}
            applyLabel={
                pending ? `Terapkan ${pending.plan.length} foto` : undefined
            }
            onApply={apply}
        >
            {pending && <PlanTable pending={pending} />}
        </ImportModal>
    );
}

function PhotoForm({
    item,
    categories,
    products,
    onDone,
}: {
    item: AdminGalleryItem;
    categories: AdminGalleryCategory[];
    products: ProductName[];
    onDone: () => void;
}) {
    const form = useForm({
        gallery_category_id: item.gallery_category_id,
        name: item.name,
        url: driveView(item.drive_id),
        position: item.position,
        product_ids: item.product_ids,
    });
    const role = categories.find(
        (category) => category.id === form.data.gallery_category_id,
    )?.role;
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(`/admin/gallery-items/${item.id}`, {
            preserveScroll: true,
            onSuccess: onDone,
        });
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Kategori
                <select
                    value={form.data.gallery_category_id}
                    onChange={(event) =>
                        form.setData(
                            'gallery_category_id',
                            Number(event.target.value),
                        )
                    }
                >
                    {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>
            </label>
            <label>
                Nama
                <input
                    required
                    maxLength={120}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
            </label>
            <label>
                Link file Google Drive
                <input
                    required
                    type="url"
                    maxLength={2048}
                    value={form.data.url}
                    onChange={(event) =>
                        form.setData('url', event.target.value)
                    }
                />
            </label>
            <label>
                Urutan
                <input
                    type="number"
                    required
                    min={1}
                    max={100000}
                    value={form.data.position}
                    onChange={(event) =>
                        form.setData('position', Number(event.target.value))
                    }
                />
            </label>
            {(role === 'cover' || role === 'photo') && (
                <fieldset className="amg-checklist">
                    <legend>Produk (dipakai di katalog WA Business)</legend>
                    {products.map((product) => (
                        <label className="amg-checkbox" key={product.id}>
                            <input
                                type="checkbox"
                                checked={form.data.product_ids.includes(
                                    product.id,
                                )}
                                onChange={(event) =>
                                    form.setData(
                                        'product_ids',
                                        event.target.checked
                                            ? [
                                                  ...form.data.product_ids,
                                                  product.id,
                                              ]
                                            : form.data.product_ids.filter(
                                                  (id) => id !== product.id,
                                              ),
                                    )
                                }
                            />
                            {product.name}
                        </label>
                    ))}
                </fieldset>
            )}
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

function CategoryForm({
    category,
    onDone,
}: {
    category: AdminGalleryCategory | null;
    onDone: () => void;
}) {
    const form = useForm({
        name: category?.name ?? '',
        position: category?.position ?? 0,
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (category)
            form.put(`/admin/gallery-categories/${category.id}`, options);
        else form.post('/admin/gallery-categories', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Nama kategori
                <input
                    required
                    maxLength={60}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
            </label>
            {category && (
                <label>
                    Urutan
                    <input
                        type="number"
                        required
                        min={1}
                        max={100000}
                        value={form.data.position}
                        onChange={(event) =>
                            form.setData('position', Number(event.target.value))
                        }
                    />
                </label>
            )}
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function AdminGallery({
    categories,
    items,
    products,
    tab,
}: Props & { products: ProductName[]; tab: 'foto' | 'kategori' }) {
    const [photoEdit, setPhotoEdit] = useState<AdminGalleryItem | null>(null);
    const [categoryEdit, setCategoryEdit] = useState<
        AdminGalleryCategory | 'new' | null
    >(null);
    const [adding, setAdding] = useState(false);
    const [importing, setImporting] = useState(false);
    const [filter, setFilter] = useState(0);
    const [term, setTerm] = useState('');
    // 0: all photos, -1: photos without a product tag, otherwise a product id.
    // A link from WA Business opens the list filtered by its product.
    const { url } = usePage();
    const [productFilter, setProductFilter] = useState(
        () => Number(new URLSearchParams(url.split('?')[1]).get('produk')) || 0,
    );
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const shown = items.filter(
        (item) =>
            (!filter || item.gallery_category_id === filter) &&
            (!productFilter ||
                (productFilter === -1
                    ? item.product_ids.length === 0
                    : item.product_ids.includes(productFilter))) &&
            item.name.toLowerCase().includes(needle),
    );
    const productNames = (ids: number[]) =>
        products
            .filter((product) => ids.includes(product.id))
            .map((product) => product.name)
            .join(', ');
    const categoryName = (id: number) =>
        categories.find((category) => category.id === id)?.name;

    return (
        <AdminLayout section="gallery" sub={tab}>
            <Head title="Admin - Gallery" />
            <PageHeader
                title="Gallery"
                description="Foto tetap disimpan di Google Drive. Perubahan langsung tampil untuk agen."
                actions={
                    tab === 'foto' ? (
                        <>
                            <button
                                type="button"
                                className="amg-button amg-primary"
                                onClick={() => exportGallery(categories, items)}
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
                            <button
                                type="button"
                                className="amg-button"
                                onClick={() => setAdding(true)}
                            >
                                <ImagePlus size={16} aria-hidden="true" />
                                Tambah foto
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            className="amg-button amg-primary"
                            onClick={() => setCategoryEdit('new')}
                        >
                            <Plus size={16} aria-hidden="true" />
                            Tambah kategori
                        </button>
                    )
                }
            />
            <SectionTabs
                tabs={galleryTabs}
                current={tab}
                label="Menu gallery"
            />
            <section className="amg-card">
                {tab === 'foto' ? (
                    <>
                        <div className="amg-toolbar">
                            <select
                                aria-label="Filter produk"
                                value={productFilter}
                                onChange={(event) =>
                                    setProductFilter(Number(event.target.value))
                                }
                            >
                                <option value={0}>Semua produk</option>
                                <option value={-1}>Tanpa produk</option>
                                {products.map((product) => (
                                    <option key={product.id} value={product.id}>
                                        {product.name}
                                    </option>
                                ))}
                            </select>
                            <SearchInput
                                label="Cari foto"
                                placeholder="Cari nama foto…"
                                value={term}
                                onChange={setTerm}
                            />
                            <select
                                aria-label="Filter kategori"
                                value={filter}
                                onChange={(event) =>
                                    setFilter(Number(event.target.value))
                                }
                            >
                                <option value={0}>Semua kategori</option>
                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <DataList
                            items={shown}
                            getKey={(item) => item.id}
                            rowLabel={(item) => item.name}
                            resetKey={`${term}|${filter}|${productFilter}`}
                            empty={
                                productFilter > 0 && !needle && !filter
                                    ? 'Belum ada foto untuk produk ini. Tambah foto, atau centang produknya pada foto yang sudah ada.'
                                    : 'Foto tidak ditemukan.'
                            }
                            onBulkDelete={async (ids) =>
                                (await ask({
                                    title: 'Hapus foto terpilih',
                                    message: `Hapus ${ids.length} foto dari gallery? Foto di Google Drive tidak ikut terhapus.`,
                                })) &&
                                (await deleteMany('/admin/gallery-items', ids))
                            }
                            row={(item) => (
                                <div className="amg-row-media">
                                    <DriveImage
                                        id={item.drive_id}
                                        alt=""
                                        size={160}
                                        lazy
                                        className="amg-thumb"
                                    />
                                    <div>
                                        <strong>{item.name}</strong>
                                        <small>
                                            {categoryName(
                                                item.gallery_category_id,
                                            )}{' '}
                                            • Urutan {item.position}
                                            {item.product_ids.length > 0 &&
                                                ` • ${productNames(item.product_ids)}`}
                                        </small>
                                    </div>
                                </div>
                            )}
                            actions={(item) => (
                                <>
                                    <a
                                        className="amg-icon-button"
                                        href={driveView(item.drive_id)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`Buka ${item.name} di Drive`}
                                        title="Buka di Drive"
                                    >
                                        <ExternalLink
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    </a>
                                    <IconButton
                                        icon={Pencil}
                                        label={`Edit ${item.name}`}
                                        onClick={() => setPhotoEdit(item)}
                                    />
                                    <IconButton
                                        icon={Trash2}
                                        label={`Hapus ${item.name}`}
                                        danger
                                        onClick={async () => {
                                            if (
                                                await ask({
                                                    title: 'Hapus foto',
                                                    message: `Hapus ${item.name} dari gallery?`,
                                                })
                                            )
                                                router.delete(
                                                    `/admin/gallery-items/${item.id}`,
                                                    { preserveScroll: true },
                                                );
                                        }}
                                    />
                                </>
                            )}
                        />
                    </>
                ) : (
                    <DataList
                        items={categories}
                        getKey={(category) => category.id}
                        row={(category) => (
                            <>
                                <strong>
                                    {category.name}{' '}
                                    {category.is_monthly_promo && (
                                        <span className="amg-badge">
                                            Promo bulanan
                                        </span>
                                    )}
                                    {category.role && (
                                        <span className="amg-badge">
                                            WA Business
                                        </span>
                                    )}
                                </strong>
                                <small>
                                    {category.items_count} foto • Urutan{' '}
                                    {category.position}
                                </small>
                            </>
                        )}
                        actions={(category) => (
                            <>
                                <IconButton
                                    icon={Pencil}
                                    label={`Edit ${category.name}`}
                                    onClick={() => setCategoryEdit(category)}
                                />
                                {!category.is_monthly_promo &&
                                    !category.role && (
                                        <IconButton
                                            icon={Trash2}
                                            label={`Hapus ${category.name}`}
                                            danger
                                            onClick={async () => {
                                                if (
                                                    await ask({
                                                        title: 'Hapus kategori',
                                                        message: `Hapus kategori ${category.name}?`,
                                                    })
                                                )
                                                    router.delete(
                                                        `/admin/gallery-categories/${category.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                            }}
                                        />
                                    )}
                            </>
                        )}
                    />
                )}
            </section>
            <Modal
                open={photoEdit !== null}
                title="Edit foto"
                onClose={() => setPhotoEdit(null)}
            >
                {photoEdit && (
                    <PhotoForm
                        item={photoEdit}
                        categories={categories}
                        products={products}
                        onDone={() => setPhotoEdit(null)}
                    />
                )}
            </Modal>
            <Modal
                open={categoryEdit !== null}
                title={
                    categoryEdit === 'new' ? 'Tambah kategori' : 'Edit kategori'
                }
                onClose={() => setCategoryEdit(null)}
            >
                {categoryEdit !== null && (
                    <CategoryForm
                        category={categoryEdit === 'new' ? null : categoryEdit}
                        onDone={() => setCategoryEdit(null)}
                    />
                )}
            </Modal>
            <Modal
                open={adding}
                title="Tambah banyak foto"
                onClose={() => setAdding(false)}
                wide
            >
                {adding && (
                    <BulkAdd
                        categories={categories}
                        items={items}
                        onDone={() => setAdding(false)}
                    />
                )}
            </Modal>
            <ImportGallery
                open={importing}
                onClose={() => setImporting(false)}
            />
            {dialog}
        </AdminLayout>
    );
}
