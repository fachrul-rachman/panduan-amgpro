import { router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import SearchInput from '@/components/ui/search-input';
import type { Product } from '@/types/pricing';

function ProductForm({
    product,
    onDone,
}: {
    product: Product | null;
    onDone: () => void;
}) {
    const form = useForm({
        code: product?.code ?? '',
        name: product?.name ?? '',
        capacity: product?.capacity ?? 1,
        dimensions: product?.dimensions ?? '',
        cash_only: product?.cash_only ?? false,
        area_service_type: product?.area_service_type ?? '',
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (product) form.put(`/admin/products/${product.id}`, options);
        else form.post('/admin/products', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Kode produk
                <input
                    required
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    title="Gunakan huruf kecil, angka, dan tanda hubung, misalnya double-varian-b"
                    readOnly={product !== null}
                    value={form.data.code}
                    onChange={(event) =>
                        form.setData('code', event.target.value)
                    }
                />
                <small className="amg-hint">
                    Huruf kecil, angka, dan tanda hubung. Contoh:
                    double-varian-b
                </small>
            </label>
            <label>
                Nama produk
                <input
                    required
                    maxLength={100}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
            </label>
            <label>
                Kapasitas
                <input
                    required
                    type="number"
                    min={1}
                    max={100}
                    value={form.data.capacity}
                    onChange={(event) =>
                        form.setData('capacity', Number(event.target.value))
                    }
                />
            </label>
            <label>
                Ukuran
                <input
                    required
                    maxLength={100}
                    value={form.data.dimensions}
                    onChange={(event) =>
                        form.setData('dimensions', event.target.value)
                    }
                />
                <small className="amg-hint">
                    Panjang x lebar (luas), contoh: 1,5 x 3 (4,5)
                </small>
            </label>
            <label>
                Skema pembayaran
                <select
                    value={form.data.cash_only ? 'pack' : 'regular'}
                    onChange={(event) =>
                        form.setData('cash_only', event.target.value === 'pack')
                    }
                >
                    <option value="regular">Reguler (Tunai dan Cicilan)</option>
                    <option value="pack">Paket tunai</option>
                </select>
            </label>
            <label>
                Jenis layanan area
                <select
                    value={form.data.area_service_type}
                    onChange={(event) =>
                        form.setData('area_service_type', event.target.value)
                    }
                >
                    <option value="">Tanpa layanan area</option>
                    <option>Landscape</option>
                    <option>Tomb & landscape</option>
                </select>
            </label>
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function AdminProducts({ products }: { products: Product[] }) {
    const [editing, setEditing] = useState<Product | 'new' | null>(null);
    const [term, setTerm] = useState('');
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const shown = products.filter((product) =>
        `${product.name} ${product.code}`.toLowerCase().includes(needle),
    );
    return (
        <section className="amg-card">
            <div className="amg-toolbar">
                <SearchInput
                    label="Cari produk"
                    placeholder="Cari nama atau kode produk…"
                    value={term}
                    onChange={setTerm}
                />
                <button
                    type="button"
                    className="amg-button amg-primary"
                    onClick={() => setEditing('new')}
                >
                    <Plus size={16} aria-hidden="true" />
                    Tambah produk
                </button>
            </div>
            <DataList
                items={shown}
                getKey={(product) => product.id}
                resetKey={term}
                empty="Produk tidak ditemukan."
                row={(product) => (
                    <>
                        <strong>{product.name}</strong>
                        <small>
                            {product.capacity} orang • {product.dimensions} •{' '}
                            {product.code}
                        </small>
                        <small>
                            {product.cash_only
                                ? 'Paket tunai'
                                : 'Tunai dan cicilan'}
                            {product.area_service_type &&
                                ` • ${product.area_service_type}`}
                        </small>
                    </>
                )}
                actions={(product) => (
                    <>
                        <IconButton
                            icon={Pencil}
                            label={`Edit ${product.name}`}
                            onClick={() => setEditing(product)}
                        />
                        <IconButton
                            icon={Trash2}
                            label={`Hapus ${product.name}`}
                            danger
                            onClick={async () => {
                                if (
                                    await ask({
                                        title: 'Hapus produk',
                                        message: `Hapus ${product.name}?`,
                                    })
                                )
                                    router.delete(
                                        `/admin/products/${product.id}`,
                                        {
                                            preserveScroll: true,
                                        },
                                    );
                            }}
                        />
                    </>
                )}
            />
            <Modal
                open={editing !== null}
                title={editing === 'new' ? 'Tambah produk' : 'Edit produk'}
                onClose={() => setEditing(null)}
            >
                {editing !== null && (
                    <ProductForm
                        product={editing === 'new' ? null : editing}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </section>
    );
}
