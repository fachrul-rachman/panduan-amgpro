import { Link } from '@inertiajs/react';
import {
    Calculator,
    CircleHelp,
    Images,
    Link2,
    MessageCircleMore,
    Store,
    type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

export const sections: {
    id: string;
    label: string;
    title: string;
    description: string;
    icon: LucideIcon;
}[] = [
    {
        id: 'kalkulator',
        label: 'Kalkulator',
        title: 'Kalkulator Harga',
        description: 'Hitung estimasi biaya kavling dan layanan tambahan.',
        icon: Calculator,
    },
    {
        id: 'balas-cepat',
        label: 'Balas Cepat',
        title: 'Balas Cepat WhatsApp',
        description: 'Sesuaikan pesan sebelum disalin.',
        icon: MessageCircleMore,
    },
    {
        id: 'faq',
        label: 'FAQ',
        title: 'Pertanyaan Umum',
        description:
            'Pilih kategori atau cari kata kunci dalam pertanyaan dan jawaban.',
        icon: CircleHelp,
    },
    {
        id: 'link-penting',
        label: 'Link Penting',
        title: 'Link Penting',
        description: 'Kumpulan tautan untuk agen Al Azhar Memorial Garden.',
        icon: Link2,
    },
    {
        id: 'gallery',
        label: 'Gallery',
        title: 'Gallery',
        description: 'Foto dan album Al Azhar Memorial Garden.',
        icon: Images,
    },
    {
        id: 'wa-business',
        label: 'WA Business',
        title: 'WhatsApp Business',
        description: 'Panduan menyiapkan profil dan katalog produk.',
        icon: Store,
    },
];

export function Brand({ admin = false }: { admin?: boolean }) {
    return (
        <Link href={admin ? '/admin' : '/'} className="amg-brand">
            <img src="/logo-amg.webp" alt="Al Azhar Memorial Garden" />
            <span>
                <strong>{admin ? 'Admin Konten' : 'Panduan Penjualan'}</strong>
                <small>
                    {admin
                        ? 'Al Azhar Memorial Garden'
                        : 'Agen Al Azhar Memorial Garden'}
                </small>
            </span>
        </Link>
    );
}

/** The agent-facing page: a header with the six modules (bottom bar on phones). The login page uses it without a section. */
export default function AmgLayout({
    children,
    section,
    admin = false,
}: {
    children: ReactNode;
    section?: string;
    admin?: boolean;
}) {
    return (
        <div className="amg-page">
            <header className="amg-header">
                <div className="amg-wrap amg-header-inner">
                    <Brand admin={admin} />
                    {section && (
                        <nav className="amg-nav" aria-label="Menu panduan">
                            {sections.map((item) => (
                                <Link
                                    key={item.id}
                                    href={
                                        item.id === 'kalkulator'
                                            ? '/'
                                            : `/${item.id}`
                                    }
                                    className={
                                        section === item.id ? 'is-active' : ''
                                    }
                                    aria-current={
                                        section === item.id ? 'page' : undefined
                                    }
                                >
                                    <item.icon size={20} aria-hidden="true" />
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    )}
                </div>
            </header>
            <main className="amg-wrap amg-main">{children}</main>
        </div>
    );
}
