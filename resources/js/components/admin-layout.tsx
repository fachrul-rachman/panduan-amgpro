import { Link, usePage } from '@inertiajs/react';
import {
    Calculator,
    CircleHelp,
    Images,
    Link2,
    LogOut,
    MessageCircleMore,
    PanelLeftClose,
    PanelLeftOpen,
    Store,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Brand } from './amg-layout';
import IconButton from './ui/icon-button';

export const pricingTabs = [
    { id: 'produk', label: 'Produk', href: '/admin' },
    { id: 'pricelist', label: 'Pricelist', href: '/admin/harga/pricelist' },
    { id: 'periode', label: 'Periode Promo', href: '/admin/harga/periode' },
    { id: 'layanan', label: 'Layanan Tambahan', href: '/admin/harga/layanan' },
] as const;

export const faqTabs = [
    { id: 'faq', label: 'FAQ', href: '/admin/konten/faq' },
    { id: 'kategori', label: 'Kategori', href: '/admin/konten/faq/kategori' },
] as const;

export const galleryTabs = [
    { id: 'foto', label: 'Foto', href: '/admin/konten/gallery' },
    {
        id: 'kategori',
        label: 'Kategori',
        href: '/admin/konten/gallery/kategori',
    },
] as const;

const items: {
    id: string;
    label: string;
    href: string;
    icon: LucideIcon;
    children?: readonly { id: string; label: string; href: string }[];
}[] = [
    {
        id: 'kalkulator',
        label: 'Harga',
        href: '/admin',
        icon: Calculator,
        children: pricingTabs,
    },
    {
        id: 'balas-cepat',
        label: 'Balas Cepat',
        href: '/admin/konten/balas-cepat',
        icon: MessageCircleMore,
    },
    {
        id: 'faq',
        label: 'FAQ',
        href: '/admin/konten/faq',
        icon: CircleHelp,
        children: faqTabs,
    },
    {
        id: 'link-penting',
        label: 'Link Penting',
        href: '/admin/konten/link-penting',
        icon: Link2,
    },
    {
        id: 'gallery',
        label: 'Gallery',
        href: '/admin/konten/gallery',
        icon: Images,
        children: galleryTabs,
    },
    {
        id: 'wa-business',
        label: 'WA Business',
        href: '/admin/konten/wa-business',
        icon: Store,
    },
];

/** Success and delete-error messages as a toast, so they are seen wherever the page is scrolled. */
function Toasts() {
    const { flash, errors } = usePage().props;
    const [hidden, setHidden] = useState<unknown>(null);
    const message = flash.success || errors.delete || '';

    useEffect(() => {
        if (!message) return;
        const timer = window.setTimeout(() => setHidden(flash), 6000);
        return () => window.clearTimeout(timer);
    }, [message, flash]);

    if (!message || hidden === flash) return null;
    return (
        <div
            className={`amg-flash ${flash.success ? 'is-success' : 'is-error'}`}
            role={flash.success ? 'status' : 'alert'}
        >
            {message}
            <button
                type="button"
                aria-label="Tutup pesan"
                onClick={() => setHidden(flash)}
            >
                ×
            </button>
        </div>
    );
}

/** The administration shell: a collapsible sidebar on desktop, a top bar and bottom bar on phones. */
export default function AdminLayout({
    children,
    section,
    sub,
}: {
    children: ReactNode;
    section: string;
    sub?: string;
}) {
    const { auth } = usePage().props;
    const [collapsed, setCollapsed] = useState(
        () => localStorage.getItem('amg-sidebar') === '1',
    );
    const isSuper = auth.user?.role === 'super_admin';

    function toggle() {
        localStorage.setItem('amg-sidebar', collapsed ? '0' : '1');
        setCollapsed(!collapsed);
    }

    const link = (
        id: string,
        label: string,
        href: string,
        Icon: LucideIcon,
        className = 'amg-side-link',
    ) => (
        <Link
            key={id}
            href={href}
            className={`${className}${section === id ? ' is-active' : ''}`}
            aria-current={section === id ? 'page' : undefined}
            title={label}
        >
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
        </Link>
    );

    return (
        <div
            className={`amg-page amg-admin${collapsed ? ' is-collapsed' : ''}`}
        >
            <aside className="amg-sidebar" aria-label="Menu admin">
                <div className="amg-sidebar-top">
                    <Brand admin />
                    <IconButton
                        icon={collapsed ? PanelLeftOpen : PanelLeftClose}
                        label={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
                        onClick={toggle}
                    />
                </div>
                <nav>
                    {items.map((item) => (
                        <div key={item.id}>
                            {link(item.id, item.label, item.href, item.icon)}
                            {item.children && section === item.id && (
                                <div className="amg-side-sub">
                                    {item.children.map((child) => (
                                        <Link
                                            key={child.id}
                                            href={child.href}
                                            className={
                                                sub === child.id
                                                    ? 'is-active'
                                                    : ''
                                            }
                                        >
                                            {child.label}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                    {isSuper &&
                        link('users', 'Pengguna', '/admin/users', Users)}
                </nav>
                <div className="amg-sidebar-foot">
                    <div className="amg-side-user">
                        <strong>{auth.user?.name}</strong>
                        <small>{isSuper ? 'Super Admin' : 'Admin'}</small>
                    </div>
                    <Link
                        href="/admin/logout"
                        method="post"
                        as="button"
                        className="amg-side-link"
                        title="Keluar"
                    >
                        <LogOut size={20} aria-hidden="true" />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>
            <div className="amg-admin-body">
                <header className="amg-admin-top">
                    <Brand admin />
                    <div className="amg-row-actions">
                        {isSuper && (
                            <Link
                                href="/admin/users"
                                className="amg-icon-button"
                                aria-label="Pengguna"
                            >
                                <Users size={18} aria-hidden="true" />
                            </Link>
                        )}
                        <Link
                            href="/admin/logout"
                            method="post"
                            as="button"
                            className="amg-icon-button"
                            aria-label="Keluar"
                        >
                            <LogOut size={18} aria-hidden="true" />
                        </Link>
                    </div>
                </header>
                <main className="amg-admin-main">{children}</main>
            </div>
            <nav className="amg-bottom-nav" aria-label="Menu admin">
                {items.map((item) =>
                    link(
                        item.id,
                        item.label,
                        item.href,
                        item.icon,
                        'amg-bottom-link',
                    ),
                )}
            </nav>
            <Toasts />
        </div>
    );
}
