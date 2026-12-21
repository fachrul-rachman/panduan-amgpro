import { Link } from '@inertiajs/react';

type Tab = { id: string; label: string; href: string };

/** Route-based sub-pages of an administration section; the sidebar lists the same tabs when it is expanded. */
export default function SectionTabs({
    tabs,
    current,
    label,
}: {
    tabs: readonly Tab[];
    current: string;
    label: string;
}) {
    return (
        <nav className="amg-section-tabs" aria-label={label}>
            {tabs.map((tab) => (
                <Link
                    key={tab.id}
                    href={tab.href}
                    className={current === tab.id ? 'is-active' : ''}
                    aria-current={current === tab.id ? 'page' : undefined}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}
