import { router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import MoneyInput from '@/components/ui/money-input';
import { rupiah } from '@/lib/pricing';
import type { Service } from '@/types/pricing';

function ServiceForm({
    service,
    onDone,
}: {
    service: Service | null;
    onDone: () => void;
}) {
    const form = useForm({
        code: service?.code ?? '',
        name: service?.name ?? '',
        price: service?.price ?? 0,
        kind: service?.kind ?? ('other' as Service['kind']),
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };
        if (service) form.put(`/admin/services/${service.id}`, options);
        else form.post('/admin/services', options);
    }
    return (
        <form className="amg-form" onSubmit={submit}>
            <label>
                Kode layanan
                <input
                    required
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    title="Gunakan huruf kecil, angka, dan tanda hubung, misalnya standard-funeral"
                    readOnly={service !== null}
                    value={form.data.code}
                    onChange={(event) =>
                        form.setData('code', event.target.value)
                    }
                />
                <small className="amg-hint">
                    Huruf kecil, angka, dan tanda hubung. Contoh:
                    standard-funeral
                </small>
            </label>
            <label>
                Nama layanan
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
                Jenis layanan
                <select
                    value={form.data.kind}
                    onChange={(event) =>
                        form.setData(
                            'kind',
                            event.target.value as Service['kind'],
                        )
                    }
                >
                    <option value="funeral">Prosesi</option>
                    <option value="other">Layanan lain</option>
                </select>
            </label>
            <label>
                Harga per penerima
                <MoneyInput
                    required
                    value={form.data.price}
                    onChange={(value) => form.setData('price', value ?? 0)}
                />
                {service && form.data.price !== service.price && (
                    <small className="amg-hint">
                        Sebelumnya {rupiah(service.price)}
                    </small>
                )}
            </label>
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function AdminServices({ services }: { services: Service[] }) {
    const [editing, setEditing] = useState<Service | 'new' | null>(null);
    const { ask, dialog } = useConfirm();
    return (
        <section className="amg-card">
            <div className="amg-toolbar">
                <p className="amg-muted">
                    Harga layanan berlaku terpisah dari pricelist kavling.
                </p>
                <button
                    type="button"
                    className="amg-button amg-primary"
                    onClick={() => setEditing('new')}
                >
                    <Plus size={16} aria-hidden="true" />
                    Tambah layanan
                </button>
            </div>
            <DataList
                items={services}
                getKey={(service) => service.id}
                row={(service) => (
                    <>
                        <strong>{service.name}</strong>
                        <small>
                            {service.kind === 'funeral'
                                ? 'Prosesi'
                                : 'Layanan lain'}{' '}
                            • {rupiah(service.price)} • {service.code}
                        </small>
                    </>
                )}
                actions={(service) => (
                    <>
                        <IconButton
                            icon={Pencil}
                            label={`Edit ${service.name}`}
                            onClick={() => setEditing(service)}
                        />
                        <IconButton
                            icon={Trash2}
                            label={`Hapus ${service.name}`}
                            danger
                            onClick={async () => {
                                if (
                                    await ask({
                                        title: 'Hapus layanan',
                                        message: `Hapus layanan ${service.name}?`,
                                    })
                                )
                                    router.delete(
                                        `/admin/services/${service.id}`,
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
                title={editing === 'new' ? 'Tambah layanan' : 'Edit layanan'}
                onClose={() => setEditing(null)}
            >
                {editing !== null && (
                    <ServiceForm
                        service={editing === 'new' ? null : editing}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </section>
    );
}
