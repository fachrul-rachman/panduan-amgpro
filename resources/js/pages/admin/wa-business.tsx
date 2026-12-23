import { Head, Link, useForm } from '@inertiajs/react';
import { Images, Pencil } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout from '@/components/admin-layout';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import SearchInput from '@/components/ui/search-input';
import type { AdminCatalogProduct } from '@/types/content';

function SettingsForm({
    template,
    variables,
}: {
    template: string;
    variables: Record<string, string>;
}) {
    const form = useForm({ template });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put('/admin/wa-business', { preserveScroll: true });
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Template deskripsi (dipakai semua produk)
                <textarea
                    className="amg-textarea amg-message"
                    required
                    maxLength={5000}
                    value={form.data.template}
                    onChange={(event) =>
                        form.setData('template', event.target.value)
                    }
                />
            </label>
            <ul className="amg-muted">
                {Object.entries(variables).map(([name, meaning]) => (
                    <li key={name}>
                        <code>{`{${name}}`}</code> {meaning}
                    </li>
                ))}
            </ul>
            <p className="amg-muted">
                Foto sampul diatur lewat Gallery, kategori Foto Sampul.
            </p>
            <FormErrors errors={form.errors} />
            <button
                type="submit"
                className="amg-button amg-primary"
                disabled={form.processing}
            >
                Simpan pengaturan
            </button>
        </form>
    );
}

function EntryForm({
    product,
    onDone,
}: {
    product: AdminCatalogProduct;
    onDone: () => void;
}) {
    const form = useForm({
        intro: product.intro,
        walkway: product.walkway,
        specification: product.specification,
        extra_info: product.extra_info,
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(`/admin/wa-business/products/${product.id}`, {
            preserveScroll: true,
            onSuccess: onDone,
        });
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Kalimat pembuka
                <textarea
                    className="amg-textarea"
                    maxLength={1000}
                    value={form.data.intro}
                    onChange={(event) =>
                        form.setData('intro', event.target.value)
                    }
                />
            </label>
            <label>
                Lebar walkway (meter)
                <input
                    maxLength={20}
                    placeholder="1,2"
                    value={form.data.walkway}
                    onChange={(event) =>
                        form.setData('walkway', event.target.value)
                    }
                />
            </label>
            <label>
                Spesifikasi khusus (kosongkan agar otomatis)
                <textarea
                    className="amg-textarea"
                    maxLength={1000}
                    value={form.data.specification}
                    onChange={(event) =>
                        form.setData('specification', event.target.value)
                    }
                />
            </label>
            <label>
                Informasi tambahan
                <textarea
                    className="amg-textarea"
                    maxLength={1000}
                    value={form.data.extra_info}
                    onChange={(event) =>
                        form.setData('extra_info', event.target.value)
                    }
                />
            </label>
            <details>
                <summary>Deskripsi tersimpan saat ini</summary>
                <div className="amg-copy-text">{product.preview}</div>
            </details>
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function AdminWaBusiness({
    template,
    variables,
    products,
}: {
    template: string;
    variables: Record<string, string>;
    products: AdminCatalogProduct[];
}) {
    const [edit, setEdit] = useState<AdminCatalogProduct | null>(null);
    const [term, setTerm] = useState('');
    const needle = term.trim().toLowerCase();
    const shown = products.filter((product) =>
        product.name.toLowerCase().includes(needle),
    );

    return (
        <AdminLayout section="wa-business">
            <Head title="Admin - WA Business" />
            <PageHeader
                title="WA Business"
                description="Teks katalog WhatsApp Business. Foto diambil dari Gallery sesuai tag produk."
            />
            <div className="amg-stack">
                <section className="amg-card">
                    <SettingsForm template={template} variables={variables} />
                </section>
                <section className="amg-card">
                    <h2>Deskripsi per produk</h2>
                    <div className="amg-toolbar">
                        <SearchInput
                            label="Cari produk"
                            placeholder="Cari produk…"
                            value={term}
                            onChange={setTerm}
                        />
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
                                    {product.photo_count > 0 ? (
                                        `${product.photo_count} foto`
                                    ) : (
                                        <span className="amg-badge is-muted">
                                            Belum ada foto
                                        </span>
                                    )}
                                </small>
                                <small>{product.intro || 'Belum diisi'}</small>
                            </>
                        )}
                        actions={(product) => (
                            <>
                                <Link
                                    href={`/admin/konten/gallery?produk=${product.id}`}
                                    className="amg-icon-button"
                                    aria-label={`Foto ${product.name} di Gallery`}
                                    title="Lihat foto di Gallery"
                                >
                                    <Images size={18} aria-hidden="true" />
                                </Link>
                                <IconButton
                                    icon={Pencil}
                                    label={`Edit ${product.name}`}
                                    onClick={() => setEdit(product)}
                                />
                            </>
                        )}
                    />
                </section>
            </div>
            <Modal
                open={edit !== null}
                title={`Deskripsi ${edit?.name ?? ''}`}
                onClose={() => setEdit(null)}
                wide
            >
                {edit && (
                    <EntryForm product={edit} onDone={() => setEdit(null)} />
                )}
            </Modal>
        </AdminLayout>
    );
}
