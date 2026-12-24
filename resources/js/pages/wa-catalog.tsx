import { Head } from '@inertiajs/react';
import { Copy, Download } from 'lucide-react';
import { useState } from 'react';
import AmgLayout, { sections } from '@/components/amg-layout';
import CopyToast from '@/components/copy-toast';
import DriveImage from '@/components/drive-image';
import SectionTabs from '@/components/section-tabs';
import SearchInput from '@/components/ui/search-input';
import { driveDownload } from '@/lib/drive';
import { keepInView } from '@/lib/keep-in-view';
import { useCopy } from '@/lib/use-copy';
import { waTabs } from '@/lib/wa-tabs';
import type { CatalogProduct } from '@/types/content';

const fieldRules = [
    ['Nama produk', 'Salin nama produk di bawah.'],
    ['Harga dan harga diskon', 'Kosongkan. Jangan isi Rp0 atau tanda strip.'],
    ['Deskripsi', 'Salin lengkap dengan tombol Salin deskripsi.'],
    ['Tautan dan kode item', 'Kosongkan.'],
    ['Negara asal', 'Pilih Indonesia.'],
];

function Guide() {
    return (
        <details className="amg-faq">
            <summary>Cara membuat dan mengisi katalog</summary>
            <ol className="amg-steps">
                <li>
                    <strong>Siapkan foto.</strong> Simpan foto produk di bawah
                    ke galeri HP.
                </li>
                <li>
                    <strong>Buka katalog.</strong> Di WhatsApp Business pilih
                    Fitur › Katalog, lalu Tambah item baru.
                </li>
                <li>
                    <strong>Unggah foto.</strong> Pilih cover sebagai foto
                    pertama, lalu foto produk. Maksimal 10 media, disarankan 4–5
                    foto asli per item.
                </li>
                <li>
                    <strong>Isi kolom.</strong> Ikuti aturan di bawah.
                </li>
                <li>
                    <strong>Simpan dan periksa.</strong> Tunggu peninjauan
                    WhatsApp, lalu cek katalog dari perangkat lain.
                </li>
                <li>
                    <strong>Ulangi</strong> untuk setiap produk yang tersedia.
                    Jika suatu tipe tidak tersedia, konfirmasi ke tim marketing
                    sebelum menampilkannya.
                </li>
            </ol>
            <dl className="amg-rules">
                {fieldRules.map(([name, rule]) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>{rule}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}

export default function WaCatalog({
    products,
}: {
    products: CatalogProduct[];
}) {
    const page = sections.find((entry) => entry.id === 'wa-business')!;
    const [term, setTerm] = useState('');
    const { toast, copy } = useCopy();
    const needle = term.trim().toLowerCase();
    const shown = products.filter((product) =>
        product.name.toLowerCase().includes(needle),
    );

    return (
        <AmgLayout section="wa-business">
            <Head title={`${page.title} - Katalog`} />
            <div className="amg-heading">
                <h1>{page.title}</h1>
                <p>{page.description}</p>
            </div>
            <SectionTabs
                tabs={waTabs}
                current="katalog"
                label="Menu WA Business"
                always
            />
            <CopyToast message={toast} />
            <section className="amg-card">
                <Guide />
                <div className="amg-toolbar">
                    <SearchInput
                        label="Cari produk"
                        placeholder="Cari produk…"
                        value={term}
                        onChange={setTerm}
                    />
                </div>
                <p className="amg-muted" role="status">
                    {shown.length
                        ? `${shown.length} produk`
                        : 'Produk tidak ditemukan.'}
                </p>
                {shown.map((product) => (
                    <details
                        className="amg-faq"
                        key={product.id}
                        name="produk"
                        onToggle={keepInView}
                    >
                        <summary>
                            {product.name}{' '}
                            {product.photos.length === 0 && (
                                <span className="amg-badge is-muted">
                                    Foto belum tersedia
                                </span>
                            )}
                        </summary>
                        <div className="amg-row-actions amg-wrap-actions">
                            <button
                                type="button"
                                className="amg-button"
                                onClick={() => void copy(product.name)}
                            >
                                <Copy size={16} aria-hidden="true" />
                                Salin nama
                            </button>
                            <button
                                type="button"
                                className="amg-button amg-primary"
                                onClick={() => void copy(product.description)}
                            >
                                <Copy size={16} aria-hidden="true" />
                                Salin deskripsi
                            </button>
                        </div>
                        <p className="amg-muted">
                            Kolom Harga dikosongkan.
                            {product.photos.length > 0 &&
                                ' Unggah cover sebagai foto pertama.'}
                        </p>
                        {product.photos.length > 0 && (
                            <div className="amg-tiles">
                                {product.photos.map((photo) => (
                                    <a
                                        key={photo.id}
                                        className="amg-tile"
                                        href={driveDownload(photo.drive_id)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <DriveImage
                                            id={photo.drive_id}
                                            alt={photo.name}
                                            size={520}
                                            lazy
                                        />
                                        <span>
                                            <Download
                                                size={14}
                                                aria-hidden="true"
                                            />{' '}
                                            Simpan
                                        </span>
                                    </a>
                                ))}
                            </div>
                        )}
                        <div className="amg-copy-text">
                            {product.description}
                        </div>
                    </details>
                ))}
            </section>
        </AmgLayout>
    );
}
