import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminLayout from '@/components/admin-layout';
import DataList from '@/components/ui/data-list';
import { FormActions, FormErrors } from '@/components/ui/form-parts';
import IconButton from '@/components/ui/icon-button';
import Modal, { useConfirm } from '@/components/ui/modal';
import PageHeader from '@/components/ui/page-header';
import PasswordInput from '@/components/ui/password-input';
import type { User } from '@/types/auth';

function UserForm({
    user,
    currentUserId,
    onDone,
}: {
    user: User | null;
    currentUserId: number;
    onDone: () => void;
}) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? ('admin' as User['role']),
        password: '',
        password_confirmation: '',
    });
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: onDone,
            onFinish: () => form.reset('password', 'password_confirmation'),
        };
        if (user) form.put(`/admin/users/${user.id}`, options);
        else form.post('/admin/users', options);
    }
    return (
        <form onSubmit={submit} className="amg-form">
            <label>
                Nama
                <input
                    required
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
            </label>
            <label>
                Email
                <input
                    type="email"
                    required
                    value={form.data.email}
                    onChange={(event) =>
                        form.setData('email', event.target.value)
                    }
                />
            </label>
            <label>
                Peran
                <select
                    disabled={user?.id === currentUserId}
                    value={form.data.role}
                    onChange={(event) =>
                        form.setData('role', event.target.value as User['role'])
                    }
                >
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                </select>
            </label>
            <label>
                Kata sandi {user && '(opsional)'}
                <PasswordInput
                    autoComplete="new-password"
                    minLength={12}
                    required={!user}
                    value={form.data.password}
                    onChange={(event) =>
                        form.setData('password', event.target.value)
                    }
                />
            </label>
            <label>
                Konfirmasi kata sandi
                <PasswordInput
                    autoComplete="new-password"
                    required={!user || !!form.data.password}
                    value={form.data.password_confirmation}
                    onChange={(event) =>
                        form.setData(
                            'password_confirmation',
                            event.target.value,
                        )
                    }
                />
            </label>
            <FormErrors errors={form.errors} />
            <FormActions processing={form.processing} onCancel={onDone} />
        </form>
    );
}

export default function Users({
    users,
    currentUserId,
}: {
    users: User[];
    currentUserId: number;
}) {
    const [editing, setEditing] = useState<User | 'new' | null>(null);
    const { ask, dialog } = useConfirm();
    return (
        <AdminLayout section="users">
            <Head title="Manajemen Pengguna" />
            <PageHeader
                title="Manajemen Pengguna"
                description="Kelola akun Super Admin dan Admin."
                actions={
                    <button
                        type="button"
                        className="amg-button amg-primary"
                        onClick={() => setEditing('new')}
                    >
                        <Plus size={16} aria-hidden="true" />
                        Tambah pengguna
                    </button>
                }
            />
            <section className="amg-card">
                <DataList
                    items={users}
                    getKey={(user) => user.id}
                    row={(user) => (
                        <>
                            <strong>
                                {user.name}{' '}
                                <span className="amg-badge">
                                    {user.role === 'super_admin'
                                        ? 'Super Admin'
                                        : 'Admin'}
                                </span>
                            </strong>
                            <small>{user.email}</small>
                        </>
                    )}
                    actions={(user) => (
                        <>
                            <IconButton
                                icon={Pencil}
                                label={`Edit ${user.name}`}
                                onClick={() => setEditing(user)}
                            />
                            {user.id !== currentUserId && (
                                <IconButton
                                    icon={Trash2}
                                    label={`Hapus ${user.name}`}
                                    danger
                                    onClick={async () => {
                                        if (
                                            await ask({
                                                title: 'Hapus akun',
                                                message: `Hapus akun ${user.name}?`,
                                            })
                                        )
                                            router.delete(
                                                `/admin/users/${user.id}`,
                                                { preserveScroll: true },
                                            );
                                    }}
                                />
                            )}
                        </>
                    )}
                />
            </section>
            <Modal
                open={editing !== null}
                title={editing === 'new' ? 'Tambah pengguna' : 'Edit pengguna'}
                onClose={() => setEditing(null)}
            >
                {editing !== null && (
                    <UserForm
                        user={editing === 'new' ? null : editing}
                        currentUserId={currentUserId}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
            {dialog}
        </AdminLayout>
    );
}
