import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AmgLayout from '@/components/amg-layout';
import PasswordInput from '@/components/ui/password-input';

export default function Login() {
    const form = useForm({ email: '', password: '' });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/login', { onFinish: () => form.reset('password') });
    }

    return (
        <AmgLayout admin>
            <Head title="Masuk Admin" />
            <section className="amg-card amg-login">
                <h1>Masuk ke dashboard</h1>
                <form onSubmit={submit} className="amg-form">
                    <label>
                        Email
                        <input
                            type="email"
                            autoComplete="username"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                            required
                        />
                    </label>
                    {form.errors.email && (
                        <p className="amg-error" role="alert">
                            {form.errors.email}
                        </p>
                    )}
                    <label>
                        Kata sandi
                        <PasswordInput
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                            required
                        />
                    </label>
                    {form.errors.password && (
                        <p className="amg-error" role="alert">
                            {form.errors.password}
                        </p>
                    )}
                    <button
                        type="submit"
                        className="amg-button amg-primary"
                        disabled={form.processing}
                    >
                        {form.processing ? 'Memproses…' : 'Masuk'}
                    </button>
                </form>
                <Link href="/" className="amg-text-link">
                    Kembali ke portal agen
                </Link>
            </section>
        </AmgLayout>
    );
}
