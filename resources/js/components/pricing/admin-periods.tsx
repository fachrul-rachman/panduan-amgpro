import { router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import type { Pricelist, Promotion } from '@/types/pricing';

function PeriodForm({
    period,
    pricelists,
    onDone,
}: {
    period: Promotion | null;
    pricelists: Pricelist[];
    onDone: () => void;
}) {
    const form = useForm({
        name: period?.name ?? '',
        pricelist_id: period?.pricelist_id ?? 0,
        starts_at: period?.starts_at ?? '',
        ends_at: period?.ends_at ?? '',
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (period) form.put(`/admin/periods/${period.id}`, options);
        else form.post('/admin/periods', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Nama periode
                <input
                    required
                    maxLength={100}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
                <small className="amg-hint">Contoh: Januari 2027</small>
            </label>
            <label>
                Pricelist
                <select
                    required
                    value={form.data.pricelist_id || ''}
                    onChange={(event) =>
                        form.setData('pricelist_id', Number(event.target.value))
                    }
                >
                    <option value="">Pilih pricelist</option>
                    {pricelists.map((list) => (
                        <option
                            key={list.id}
                            value={list.id}
                            disabled={!list.items.length}
                        >
                            {list.name} ({list.items.length} produk)
                        </option>
                    ))}
                </select>
            </label>
            <label>
                Tanggal mulai
                <input
                    type="date"
                    required
                    value={form.data.starts_at}
                    onChange={(event) =>
                        form.setData('starts_at', event.target.value)
                    }
                />
            </label>
            <label>
                Tanggal berakhir
                <input
                    type="date"
                    required
                    min={form.data.starts_at}
                    value={form.data.ends_at}
                    onChange={(event) =>
                        form.setData('ends_at', event.target.value)
                    }
                />
            </label>
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function AdminPeriods({
    periods,
    pricelists,
    today,
}: {
    periods: Promotion[];
    pricelists: Pricelist[];
    today: string;
}) {
    const [editing, setEditing] = useState<Promotion | 'new' | null>(null);
    const { ask, dialog } = useConfirm();
    return (
        <section className="amg-card">
            <div className="amg-toolbar">
                <p className="amg-muted">
                    Aktif otomatis berdasarkan tanggal. Periode tidak boleh
                    tumpang tindih.
                </p>
                <button
                    type="button"
                    className="amg-button amg-primary"
                    onClick={() => setEditing('new')}
                >
                    <Plus size={16} aria-hidden="true" />
                    Tambah periode
                </button>
            </div>
            <DataList
                items={periods}
                getKey={(period) => period.id}
                pageSize={12}
                empty="Belum ada periode promo."
                row={(period) => {
                    const upcoming = period.starts_at > today;
                    const over = period.ends_at < today;
                    return (
                        <>
                            <strong>
                                {period.name}{' '}
                                <span
                                    className={`amg-badge ${upcoming || over ? 'is-muted' : 'is-success'}`}
                                >
                                    {upcoming
                                        ? 'Akan datang'
                                        : over
                                          ? 'Berakhir'
                                          : 'Aktif'}
                                </span>
                            </strong>
                            <small>
                                {period.starts_at} — {period.ends_at} •{' '}
                                {
                                    pricelists.find(
                                        (list) =>
                                            list.id === period.pricelist_id,
                                    )?.name
                                }
                            </small>
                        </>
                    );
                }}
                actions={(period) => (
                    <>
                        <IconButton
                            icon={Pencil}
                            label={`Edit ${period.name}`}
                            onClick={() => setEditing(period)}
                        />
                        <IconButton
                            icon={Trash2}
                            label={`Hapus ${period.name}`}
                            danger
                            onClick={async () => {
                                if (
                                    await ask({
                                        title: 'Hapus periode promo',
                                        message: `Hapus periode ${period.name}?`,
                                    })
                                )
                                    router.delete(
                                        `/admin/periods/${period.id}`,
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
                title={
                    editing === 'new'
                        ? 'Tambah periode promo'
                        : 'Edit periode promo'
                }
                onClose={() => setEditing(null)}
            >
                {editing !== null && (
                    <PeriodForm
                        period={editing === 'new' ? null : editing}
                        pricelists={pricelists}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </section>
    );
}
