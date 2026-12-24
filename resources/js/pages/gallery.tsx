import { Head } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import AmgLayout, { sections } from '@/components/amg-layout';
import SearchInput from '@/components/ui/search-input';
import DriveImage from '@/components/drive-image';
import { driveDownload, driveView } from '@/lib/drive';
import type {
    GalleryCategory,
    GalleryItem,
    ProductName,
    TaggedGalleryItem,
} from '@/types/content';

function Lightbox({
    items,
    at,
    onMove,
    onClose,
}: {
    items: GalleryItem[];
    at: number;
    onMove: (index: number) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [zoom, setZoom] = useState(false);
    const item = items[at];
    const move = (step: number) => {
        setZoom(false);
        onMove((at + step + items.length) % items.length);
    };

    useEffect(() => {
        if (dialog.current && !dialog.current.open) dialog.current.showModal();
    }, []);

    return (
        <dialog
            ref={dialog}
            className="amg-lightbox"
            aria-label={item.name}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') move(-1);
                if (event.key === 'ArrowRight') move(1);
            }}
        >
            <div className="amg-lightbox-head">
                <strong>{item.name}</strong>
                <span>
                    {at + 1} / {items.length}
                </span>
                <button
                    type="button"
                    className="amg-button"
                    aria-label="Tutup"
                    onClick={onClose}
                >
                    Tutup
                </button>
            </div>
            <div className="amg-lightbox-stage">
                <button
                    type="button"
                    className="amg-lightbox-nav"
                    aria-label="Sebelumnya"
                    onClick={() => move(-1)}
                >
                    ‹
                </button>
                <div className={zoom ? 'amg-stage is-zoomed' : 'amg-stage'}>
                    <DriveImage
                        key={item.id}
                        id={item.drive_id}
                        alt={item.name}
                        size={2400}
                        onClick={() => setZoom(!zoom)}
                    />
                </div>
                <button
                    type="button"
                    className="amg-lightbox-nav"
                    aria-label="Berikutnya"
                    onClick={() => move(1)}
                >
                    ›
                </button>
            </div>
            <div className="amg-lightbox-actions">
                <span className="amg-muted">
                    Klik gambar untuk memperbesar.
                </span>
                <a
                    className="amg-button"
                    href={driveView(item.drive_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Buka asli
                </a>
                <a
                    className="amg-button amg-primary"
                    href={driveDownload(item.drive_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Simpan
                </a>
            </div>
        </dialog>
    );
}

export default function Gallery({
    categories,
    items,
    products,
}: {
    categories: GalleryCategory[];
    items: TaggedGalleryItem[];
    products: ProductName[];
}) {
    const page = sections.find((entry) => entry.id === 'gallery')!;
    const [category, setCategory] = useState(0);
    const [term, setTerm] = useState('');
    const [product, setProduct] = useState(0);
    const [open, setOpen] = useState<number | null>(null);
    const names = new Map(categories.map((entry) => [entry.id, entry.name]));
    const needle = term.trim().toLowerCase();
    const inCategory = items.filter(
        (item) => !category || item.gallery_category_id === category,
    );
    // Only products that have a photo here; the dropdown stays hidden without any.
    const choices = category
        ? products.filter((entry) =>
              inCategory.some((item) => item.product_ids.includes(entry.id)),
          )
        : [];
    const shown = inCategory.filter(
        (item) =>
            (!product || item.product_ids.includes(product)) &&
            `${names.get(item.gallery_category_id)} ${item.name}`
                .toLowerCase()
                .includes(needle),
    );

    return (
        <AmgLayout section="gallery">
            <Head title={page.title} />
            <div className="amg-heading">
                <h1>{page.title}</h1>
                <p>{page.description}</p>
            </div>
            <section className="amg-card">
                <SearchInput
                    label="Cari foto"
                    placeholder="Cari foto atau produk…"
                    value={term}
                    onChange={(value) => {
                        setTerm(value);
                        setOpen(null);
                    }}
                />
                <div className="amg-chips" role="group" aria-label="Kategori">
                    {[{ id: 0, name: 'Semua' }, ...categories].map((entry) => (
                        <button
                            type="button"
                            key={entry.id}
                            aria-pressed={category === entry.id}
                            className={category === entry.id ? 'is-active' : ''}
                            onClick={() => {
                                setCategory(entry.id);
                                setProduct(0);
                            }}
                        >
                            {entry.name}
                        </button>
                    ))}
                </div>
                {choices.length > 0 && (
                    <div className="amg-toolbar">
                        <select
                            aria-label="Filter produk"
                            value={product}
                            onChange={(event) =>
                                setProduct(Number(event.target.value))
                            }
                        >
                            <option value={0}>Semua produk</option>
                            {choices.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                    {entry.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <p className="amg-muted" role="status">
                    {shown.length
                        ? `${shown.length} gambar`
                        : 'Tidak ada foto yang cocok. Coba kata lain.'}
                </p>
                {items.length === 0 && (
                    <div className="amg-empty">
                        <span className="amg-icon">
                            <page.icon size={24} aria-hidden="true" />
                        </span>
                        <p>Belum ada foto.</p>
                    </div>
                )}
                <div className="amg-tiles">
                    {shown.map((item, index) => (
                        <button
                            type="button"
                            className="amg-tile"
                            key={item.id}
                            onClick={() => setOpen(index)}
                        >
                            <DriveImage
                                id={item.drive_id}
                                alt={item.name}
                                size={520}
                                lazy
                            />
                            <span>{item.name}</span>
                        </button>
                    ))}
                </div>
            </section>
            {open !== null && shown[open] && (
                <Lightbox
                    items={shown}
                    at={open}
                    onMove={setOpen}
                    onClose={() => setOpen(null)}
                />
            )}
        </AmgLayout>
    );
}
