import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Video } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout from '@/components/admin-layout';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import SearchInput from '@/components/ui/search-input';
import { deleteMany } from '@/lib/bulk-delete';
import { youtubeId } from '@/lib/youtube';
import type { AdminLink } from '@/types/content';

function LinkForm({
    link,
    onDone,
}: {
    link: AdminLink | null;
    onDone: () => void;
}) {
    const form = useForm({
        label: link?.label ?? '',
        url: link?.url ?? '',
        position: link?.position ?? 0,
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (link) form.put(`/admin/links/${link.id}`, options);
        else form.post('/admin/links', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Judul
                <input
                    required
                    maxLength={150}
                    value={form.data.label}
                    onChange={(event) =>
                        form.setData('label', event.target.value)
                    }
                />
            </label>
            <label>
                URL (https)
                <input
                    required
                    type="url"
                    maxLength={2048}
                    pattern="https://.*"
                    value={form.data.url}
                    onChange={(event) =>
                        form.setData('url', event.target.value)
                    }
                />
            </label>
            {link && (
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

export default function AdminLinks({ links }: { links: AdminLink[] }) {
    const [editing, setEditing] = useState<AdminLink | 'new' | null>(null);
    const [term, setTerm] = useState('');
    const { ask, dialog } = useConfirm();
    const needle = term.trim().toLowerCase();
    const shown = links.filter((link) =>
        `${link.label} ${link.url}`.toLowerCase().includes(needle),
    );
    return (
        <AdminLayout section="link-penting">
            <Head title="Admin - Link Penting" />
            <PageHeader
                title="Link Penting"
                description="Link YouTube tampil sebagai video yang bisa diputar. Semua link harus memakai HTTPS."
                actions={
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        onClick={() => setEditing('new')}
                    >
                        <Plus size={16} aria-hidden="true" />
                        Tambah link
                    </button>
                }
            />
            <section className="amg-card">
                <div className="amg-toolbar">
                    <SearchInput
                        label="Cari link"
                        placeholder="Cari judul atau alamat…"
                        value={term}
                        onChange={setTerm}
                    />
                </div>
                <DataList
                    items={shown}
                    getKey={(link) => link.id}
                    rowLabel={(link) => link.label}
                    resetKey={term}
                    empty="Link tidak ditemukan."
                    onBulkDelete={async (ids) =>
                        (await ask({
                            title: 'Hapus link terpilih',
                            message: `Hapus ${ids.length} link?`,
                        })) && (await deleteMany('/admin/links', ids))
                    }
                    row={(link) => (
                        <>
                            <strong>
                                {link.label}{' '}
                                {youtubeId(link.url) && (
                                    <span className="amg-badge">
                                        <Video size={12} aria-hidden="true" />{' '}
                                        Video
                                    </span>
                                )}
                            </strong>
                            <small>
                                {link.url} • Urutan {link.position}
                            </small>
                        </>
                    )}
                    actions={(link) => (
                        <>
                            <IconButton
                                icon={Pencil}
                                label={`Edit ${link.label}`}
                                onClick={() => setEditing(link)}
                            />
                            <IconButton
                                icon={Trash2}
                                label={`Hapus ${link.label}`}
                                danger
                                onClick={async () => {
                                    if (
                                        await ask({
                                            title: 'Hapus link',
                                            message: `Hapus link ${link.label}?`,
                                        })
                                    )
                                        router.delete(
                                            `/admin/links/${link.id}`,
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
                title={editing === 'new' ? 'Tambah link' : 'Edit link'}
                onClose={() => setEditing(null)}
            >
                {editing !== null && (
                    <LinkForm
                        link={editing === 'new' ? null : editing}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </AdminLayout>
    );
}
