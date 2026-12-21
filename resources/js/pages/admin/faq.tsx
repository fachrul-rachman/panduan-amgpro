import { Head, router, useForm } from '@inertiajs/react';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout, { faqTabs } from '@/components/admin-layout';
import SectionTabs from '@/components/section-tabs';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import ImportModal from '@/components/ui/import-modal';
import Modal, { useConfirm } from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import SearchInput from '@/components/ui/search-input';
import { deleteMany } from '@/lib/bulk-delete';
import { ApiError, postJson, rowErrors } from '@/lib/post-json';
import type { AdminFaq, FaqCategory, ImportRow } from '@/types/content';

type Category = FaqCategory & { position: number; faqs_count: number };
const actionLabel = {
    new: 'Baru',
    update: 'Diperbarui',
    same: 'Tidak berubah',
};

function FaqForm({
    faq,
    categories,
    onDone,
}: {
    faq: AdminFaq | null;
    categories: Category[];
    onDone: () => void;
}) {
    const form = useForm({
        faq_category_id: faq?.faq_category_id ?? categories[0]?.id ?? 0,
        question: faq?.question ?? '',
        answer: faq?.answer ?? '',
        position: faq?.position ?? 0,
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (faq) form.put(`/admin/faqs/${faq.id}`, options);
        else form.post('/admin/faqs', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Kategori
                <select
                    required
                    value={form.data.faq_category_id}
                    onChange={(event) =>
                        form.setData(
                            'faq_category_id',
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
                Pertanyaan
                <input
                    required
                    maxLength={500}
                    value={form.data.question}
                    onChange={(event) =>
                        form.setData('question', event.target.value)
                    }
                />
            </label>
            <label>
                Jawaban
                <textarea
                    required
                    className="amg-textarea amg-message"
                    maxLength={20000}
                    value={form.data.answer}
                    onChange={(event) =>
                        form.setData('answer', event.target.value)
                    }
                />
            </label>
            <p className="amg-muted">
                Format yang didukung: **tebal** dan [teks](https://alamat-link).
            </p>
            {faq && (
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

function CategoryForm({
    category,
    onDone,
}: {
    category: Category | null;
    onDone: () => void;
}) {
    const form = useForm({
        name: category?.name ?? '',
        position: category?.position ?? 0,
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (category) form.put(`/admin/faq-categories/${category.id}`, options);
        else form.post('/admin/faq-categories', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Nama kategori
                <input
                    required
                    maxLength={120}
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

function ImportFaq({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [rows, setRows] = useState<ImportRow[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const close = () => {
        setRows([]);
        setError('');
        onClose();
    };
    async function choose(file: File) {
        setRows([]);
        setError('');
        setBusy(true);
        try {
            const body = new FormData();
            body.append('file', file);
            setRows(
                (
                    await postJson<{ rows: ImportRow[] }>(
                        '/admin/faqs/import/preview',
                        body,
                    )
                ).rows,
            );
        } catch (failure) {
            setError(
                failure instanceof ApiError
                    ? rowErrors(failure, 2)
                    : 'File gagal dibaca.',
            );
        } finally {
            setBusy(false);
        }
    }
    function apply() {
        setBusy(true);
        router.post(
            '/admin/faqs/import',
            { rows },
            {
                preserveScroll: true,
                onSuccess: close,
                onFinish: () => setBusy(false),
            },
        );
    }
    return (
        <ImportModal
            open={open}
            title="Unggah template FAQ"
            description="Gunakan template Word dengan kolom Kategori, Pertanyaan, dan Jawaban. Kategori boleh ditulis lengkap, tanpa huruf, atau hanya hurufnya (misalnya A). Pertanyaan yang sama diperbarui, pertanyaan baru ditambahkan."
            accept=".docx"
            busy={busy}
            error={error}
            onFile={(file) => void choose(file)}
            onClose={close}
            applyLabel={
                rows.length ? `Terapkan ${rows.length} baris` : undefined
            }
            onApply={apply}
        >
            {rows.length > 0 && (
                <div className="amg-preview">
                    <h3>Pratinjau {rows.length} baris</h3>
                    <div className="amg-table-scroll">
                        <table className="amg-table">
                            <thead>
                                <tr>
                                    <th>Status</th>
                                    <th>Kategori</th>
                                    <th>Pertanyaan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, index) => (
                                    <tr key={index}>
                                        <td>{actionLabel[row.action]}</td>
                                        <td>{row.category}</td>
                                        <td>{row.question}</td>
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

export default function AdminFaq({
    categories,
    faqs,
    tab,
}: {
    categories: Category[];
    faqs: AdminFaq[];
    tab: 'faq' | 'kategori';
}) {
    const [faqEdit, setFaqEdit] = useState<AdminFaq | 'new' | null>(null);
    const [categoryEdit, setCategoryEdit] = useState<Category | 'new' | null>(
        null,
    );
    const [importing, setImporting] = useState(false);
    const [filter, setFilter] = useState(0);
    const [term, setTerm] = useState('');
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const shown = faqs.filter(
        (faq) =>
            (!filter || faq.faq_category_id === filter) &&
            `${faq.question} ${faq.answer}`.toLowerCase().includes(needle),
    );

    return (
        <AdminLayout section="faq" sub={tab}>
            <Head title="Admin - FAQ" />
            <PageHeader
                title="Pertanyaan Umum"
                description="Kelola kategori dan FAQ. Perubahan langsung tampil untuk agen."
                actions={
                    tab === 'faq' ? (
                        <>
                            <a
                                className="amg-button amg-primary"
                                href="/FAQ-AMG.docx"
                                download
                            >
                                <Download size={16} aria-hidden="true" />
                                Unduh template
                            </a>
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
                                disabled={categories.length === 0}
                                onClick={() => setFaqEdit('new')}
                            >
                                <Plus size={16} aria-hidden="true" />
                                Tambah FAQ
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
            <SectionTabs tabs={faqTabs} current={tab} label="Menu FAQ" />
            <section className="amg-card">
                {tab === 'faq' ? (
                    <>
                        <div className="amg-toolbar">
                            <SearchInput
                                label="Cari FAQ"
                                placeholder="Cari pertanyaan atau jawaban…"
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
                            getKey={(faq) => faq.id}
                            rowLabel={(faq) => faq.question}
                            resetKey={`${term}|${filter}`}
                            empty="FAQ tidak ditemukan."
                            onBulkDelete={async (ids) =>
                                (await ask({
                                    title: 'Hapus FAQ terpilih',
                                    message: `Hapus ${ids.length} FAQ?`,
                                })) && (await deleteMany('/admin/faqs', ids))
                            }
                            row={(faq) => (
                                <>
                                    <strong>{faq.question}</strong>
                                    <small>Urutan {faq.position}</small>
                                    <small>
                                        {
                                            categories.find(
                                                (category) =>
                                                    category.id ===
                                                    faq.faq_category_id,
                                            )?.name
                                        }
                                    </small>
                                </>
                            )}
                            actions={(faq) => (
                                <>
                                    <IconButton
                                        icon={Pencil}
                                        label="Edit FAQ"
                                        onClick={() => setFaqEdit(faq)}
                                    />
                                    <IconButton
                                        icon={Trash2}
                                        label="Hapus FAQ"
                                        danger
                                        onClick={async () => {
                                            if (
                                                await ask({
                                                    title: 'Hapus FAQ',
                                                    message: `Hapus FAQ "${faq.question}"?`,
                                                })
                                            )
                                                router.delete(
                                                    `/admin/faqs/${faq.id}`,
                                                    {
                                                        preserveScroll: true,
                                                    },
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
                                <strong>{category.name}</strong>
                                <small>
                                    {category.faqs_count} FAQ • Urutan{' '}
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
                                                `/admin/faq-categories/${category.id}`,
                                                { preserveScroll: true },
                                            );
                                    }}
                                />
                            </>
                        )}
                    />
                )}
            </section>
            <Modal
                open={faqEdit !== null}
                title={faqEdit === 'new' ? 'Tambah FAQ' : 'Edit FAQ'}
                onClose={() => setFaqEdit(null)}
                wide
            >
                {faqEdit !== null && (
                    <FaqForm
                        faq={faqEdit === 'new' ? null : faqEdit}
                        categories={categories}
                        onDone={() => setFaqEdit(null)}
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
            <ImportFaq open={importing} onClose={() => setImporting(false)} />
            {dialog}
        </AdminLayout>
    );
}
