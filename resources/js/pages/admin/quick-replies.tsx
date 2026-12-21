import { Head, router, useForm } from '@inertiajs/react';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout from '@/components/admin-layout';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import SearchInput from '@/components/ui/search-input';
import { deleteMany } from '@/lib/bulk-delete';
import { ApiError, postJson } from '@/lib/post-json';
import type { AdminTopic, TemplateResult } from '@/types/content';

type Named = { code: string; name: string };
type Props = {
    topics: AdminTopic[];
    products: Named[];
    services: Named[];
    fields: { name: string; label: string }[];
    period: { name: string; expired: boolean } | null;
};

function Variables({
    products,
    services,
    fields,
}: Pick<Props, 'products' | 'services' | 'fields'>) {
    return (
        <details className="amg-variables">
            <summary>Variabel yang tersedia</summary>
            <p>
                Tulis variabel dalam kurung kurawal. Harga selalu diambil dari
                pricelist yang berlaku, sama seperti kalkulator.
            </p>
            <ul>
                <li>
                    <code>{'{kode-produk.field}'}</code>, misalnya{' '}
                    <code>{'{single.harga_promo}'}</code>
                </li>
                <li>
                    <code>{'{kode-produk.field*4}'}</code> untuk mengalikan
                    nominal rupiah (maksimal 99)
                </li>
                <li>
                    <code>{'{layanan.kode-layanan}'}</code>, misalnya{' '}
                    <code>{'{layanan.standard-funeral}'}</code>
                </li>
                <li>
                    <code>{'{periode.nama}'}</code>: nama periode promo
                </li>
                <li>
                    <code>[Nama Agen]</code>, <code>[Nama Customer]</code>,{' '}
                    <code>AZHR-XXXXXX</code> diisi oleh agen di browser
                </li>
            </ul>
            <h4>Field produk</h4>
            <ul>
                {fields.map((field) => (
                    <li key={field.name}>
                        <code>{field.name}</code>: {field.label}
                    </li>
                ))}
            </ul>
            <h4>Kode produk</h4>
            <p>{products.map((product) => product.code).join(', ')}</p>
            <h4>Kode layanan</h4>
            <p>{services.map((service) => service.code).join(', ')}</p>
        </details>
    );
}

function TopicForm({
    topic,
    help,
    onDone,
}: {
    topic: AdminTopic | null;
    help: Pick<Props, 'products' | 'services' | 'fields'>;
    onDone: () => void;
}) {
    const form = useForm({
        name: topic?.name ?? '',
        prompt: topic?.prompt ?? '',
        message_1: topic?.message_1 ?? '',
        message_2: topic?.message_2 ?? '',
        position: topic?.position ?? 0,
    });
    const [preview, setPreview] = useState<TemplateResult[]>([]);
    const [previewError, setPreviewError] = useState('');

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (topic) form.put(`/admin/replies/${topic.id}`, options);
        else form.post('/admin/replies', options);
    }
    async function showPreview() {
        setPreviewError('');
        try {
            const result = await postJson<{ messages: TemplateResult[] }>(
                '/admin/replies/preview',
                {
                    message_1: form.data.message_1,
                    message_2: form.data.message_2,
                },
            );
            setPreview(result.messages);
        } catch (error) {
            setPreview([]);
            setPreviewError(
                error instanceof ApiError
                    ? Object.values(error.errors).flat().join(' ') ||
                          error.message
                    : 'Pratinjau gagal.',
            );
        }
    }

    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Nama topik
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
                Contoh pertanyaan customer
                <input
                    required
                    maxLength={255}
                    value={form.data.prompt}
                    onChange={(event) =>
                        form.setData('prompt', event.target.value)
                    }
                />
            </label>
            {topic && (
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
            {(['message_1', 'message_2'] as const).map((field, index) => (
                <label key={field}>
                    Pesan alternatif {index + 1}
                    <textarea
                        required
                        className="amg-textarea amg-message"
                        maxLength={5000}
                        value={form.data[field]}
                        onChange={(event) =>
                            form.setData(field, event.target.value)
                        }
                    />
                </label>
            ))}
            <FormErrors errors={form.errors} />
            {previewError && (
                <p className="amg-error" role="alert">
                    {previewError}
                </p>
            )}
            {preview.map((result, index) => (
                <div className="amg-preview" key={index}>
                    <h3>Pratinjau alternatif {index + 1}</h3>
                    {result.errors.map((error) => (
                        <p className="amg-error" role="alert" key={error}>
                            {error}
                        </p>
                    ))}
                    <p className="amg-preline">{result.text}</p>
                </div>
            ))}
            <Variables {...help} />
            <FormActions
                processing={form.processing}
                onCancel={onDone}
                extra={
                    <button
                        type="button"
                        className="amg-button"
                        disabled={!form.data.message_1 || !form.data.message_2}
                        onClick={() => void showPreview()}
                    >
                        <Eye size={16} aria-hidden="true" />
                        Pratinjau
                    </button>
                }
            />
        </form>
    );
}

export default function AdminQuickReplies({
    topics,
    products,
    services,
    fields,
    period,
}: Props) {
    const [editing, setEditing] = useState<AdminTopic | 'new' | null>(null);
    const [term, setTerm] = useState('');
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const shown = topics.filter((topic) =>
        `${topic.name} ${topic.prompt}`.toLowerCase().includes(needle),
    );

    return (
        <AdminLayout section="balas-cepat">
            <Head title="Admin - Balas Cepat" />
            <PageHeader
                title="Balas Cepat WhatsApp"
                description="Kelola topik dan dua alternatif pesan. Perubahan langsung tampil untuk agen."
                actions={
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        onClick={() => setEditing('new')}
                    >
                        <Plus size={16} aria-hidden="true" />
                        Tambah topik
                    </button>
                }
            />
            {period?.expired && (
                <p className="amg-warning" role="status">
                    Periode promo {period.name} sudah berakhir. Pesan berisi
                    harga akan diberi peringatan otomatis.
                </p>
            )}
            <section className="amg-card">
                <div className="amg-toolbar">
                    <SearchInput
                        label="Cari topik"
                        placeholder="Cari topik atau pertanyaan…"
                        value={term}
                        onChange={setTerm}
                    />
                </div>
                <DataList
                    items={shown}
                    getKey={(topic) => topic.id}
                    rowLabel={(topic) => topic.name}
                    resetKey={term}
                    empty="Topik tidak ditemukan."
                    onBulkDelete={async (ids) =>
                        (await ask({
                            title: 'Hapus topik terpilih',
                            message: `Hapus ${ids.length} topik balas cepat?`,
                        })) && (await deleteMany('/admin/replies', ids))
                    }
                    row={(topic) => (
                        <>
                            <strong>{topic.name}</strong>
                            <small>
                                {topic.prompt} • Urutan {topic.position}
                            </small>
                            {topic.problems.length > 0 && (
                                <small className="amg-error">
                                    Perlu diperbaiki: {topic.problems[0]}
                                </small>
                            )}
                        </>
                    )}
                    actions={(topic) => (
                        <>
                            <IconButton
                                icon={Pencil}
                                label={`Edit ${topic.name}`}
                                onClick={() => setEditing(topic)}
                            />
                            <IconButton
                                icon={Trash2}
                                label={`Hapus ${topic.name}`}
                                danger
                                onClick={async () => {
                                    if (
                                        await ask({
                                            title: 'Hapus topik',
                                            message: `Hapus topik ${topic.name}?`,
                                        })
                                    )
                                        router.delete(
                                            `/admin/replies/${topic.id}`,
                                            {
                                                preserveScroll: true,
                                            },
                                        );
                                }}
                            />
                        </>
                    )}
                />
            </section>
            <Modal
                open={editing !== null}
                title={editing === 'new' ? 'Tambah topik' : 'Edit topik'}
                onClose={() => setEditing(null)}
                wide
            >
                {editing !== null && (
                    <TopicForm
                        topic={editing === 'new' ? null : editing}
                        help={{ products, services, fields }}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </AdminLayout>
    );
}
