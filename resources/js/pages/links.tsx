import { Head } from '@inertiajs/react';
import AmgLayout, { sections } from '@/components/amg-layout';
import CopyToast from '@/components/copy-toast';
import { useCopy } from '@/lib/use-copy';
import { youtubeId } from '@/lib/youtube';
import type { Link } from '@/types/content';

export default function Links({ links }: { links: Link[] }) {
    const item = sections.find((entry) => entry.id === 'link-penting')!;
    const { toast, copy } = useCopy();
    const videos = links.filter((link) => youtubeId(link.url));
    const others = links.filter((link) => !youtubeId(link.url));

    const row = (link: Link) => (
        <div className="amg-link-row" key={link.id}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
                {link.label} ↗<small>{new URL(link.url).hostname}</small>
            </a>
            <button
                type="button"
                className="amg-button"
                aria-label={`Salin link ${link.label}`}
                onClick={() => void copy(link.url)}
            >
                Salin
            </button>
        </div>
    );

    return (
        <AmgLayout section="link-penting">
            <Head title={item.title} />
            <div className="amg-heading">
                <h1>{item.title}</h1>
                <p>{item.description}</p>
            </div>
            <CopyToast message={toast} />
            {links.length === 0 && (
                <section className="amg-card amg-empty">
                    <span className="amg-icon">
                        <item.icon size={24} aria-hidden="true" />
                    </span>
                    <p>Belum ada link.</p>
                </section>
            )}
            {videos.length > 0 && (
                <>
                    <h2>Video YouTube</h2>
                    <div className="amg-videos">
                        {videos.map((link) => (
                            <article
                                className="amg-card amg-video"
                                key={link.id}
                            >
                                <iframe
                                    loading="lazy"
                                    src={`https://www.youtube-nocookie.com/embed/${youtubeId(link.url)}`}
                                    title={link.label}
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    allow="encrypted-media; picture-in-picture; fullscreen"
                                    allowFullScreen
                                />
                                {row(link)}
                            </article>
                        ))}
                    </div>
                </>
            )}
            {others.length > 0 && (
                <section className="amg-card">
                    <h2>Link Lainnya</h2>
                    {others.map(row)}
                </section>
            )}
        </AmgLayout>
    );
}
