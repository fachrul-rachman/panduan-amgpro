import { Head } from '@inertiajs/react';
import { Copy, Download } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import AmgLayout, { sections } from '@/components/amg-layout';
import CopyToast from '@/components/copy-toast';
import DriveImage from '@/components/drive-image';
import SectionTabs from '@/components/section-tabs';
import Modal from '@/components/ui/modal';
import { driveDownload } from '@/lib/drive';
import { store, stored } from '@/lib/session';
import { useCopy } from '@/lib/use-copy';
import { waTabs } from '@/lib/wa-tabs';
import { personalize } from '@/lib/whatsapp';
import type { GalleryItem } from '@/types/content';

/** Only the fields worth pasting; the picture explains all the others. */
const texts = [
    { name: 'Nama bisnis', text: '[Nama Agen] | Al Azhar Memorial Garden' },
    {
        name: 'Deskripsi',
        text: 'Agen Resmi Al Azhar Memorial Garden\nAZHR-XXXXXX\nPemakaman Muslim No. 1 di Indonesia.\n✅ Bebas biaya perawatan rumput selamanya\n✅ Pelayanan ziarah dan pemakaman 24 jam\n✅ Arah kiblat bersertifikat Kemenag\n✅ Konsultasi kavling dan relokasi makam',
    },
    { name: 'Tentang', text: 'Agen Resmi AMG – AZHR-XXXXXX' },
    { name: 'Website', text: 'https://alazharmemorialgarden.com' },
];

const guide = {
    src: '/wa-profil-contoh.jpeg',
    alt: 'Panduan pengisian profil WhatsApp Business: foto sampul, foto profil, nama bisnis, kategori Bisnis Lain, jam kerja 24 jam, deskripsi, alamat, katalog, tautan, dan kontak',
    width: 1086,
    height: 1448,
};

/** The guide picture in a popup; a tap switches to full size, around the tapped spot, and back. */
function GuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [zoomed, setZoomed] = useState(false);

    function toggle(event: MouseEvent<HTMLButtonElement>) {
        const image = event.currentTarget;
        const view = image.parentElement!;
        const box = image.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        flushSync(() => setZoomed(!zoomed));
        view.scrollTo(
            x * image.offsetWidth - view.clientWidth / 2,
            y * image.offsetHeight - view.clientHeight / 2,
        );
    }

    return (
        <Modal
            open={open}
            title="Panduan pengisian profil"
            onClose={() => {
                setZoomed(false);
                onClose();
            }}
            wide
        >
            <button
                type="button"
                className={`amg-zoom${zoomed ? ' is-zoomed' : ''}`}
                aria-pressed={zoomed}
                aria-label="Perbesar gambar"
                onClick={toggle}
            >
                <img {...guide} alt={guide.alt} />
            </button>
        </Modal>
    );
}

export default function WaProfile({ covers }: { covers: GalleryItem[] }) {
    const page = sections.find((entry) => entry.id === 'wa-business')!;
    const { toast, copy } = useCopy();
    const [agent, setAgent] = useState(() => stored('agent'));
    const [code, setCode] = useState(() => stored('code'));
    const [guideOpen, setGuideOpen] = useState(false);

    return (
        <AmgLayout section="wa-business">
            <Head title={`${page.title} - Profil`} />
            <div className="amg-heading">
                <h1>{page.title}</h1>
                <p>{page.description}</p>
            </div>
            <SectionTabs
                tabs={waTabs}
                current="profil"
                label="Menu WA Business"
                always
            />
            <CopyToast message={toast} />
            <div className="amg-stack">
                <section className="amg-card">
                    <h2>Panduan pengisian profil</h2>
                    <p className="amg-muted">
                        Di WhatsApp Business buka Fitur (Tools) › Profil, lalu
                        isi seperti gambar. Ketuk gambar untuk memperbesar.
                    </p>
                    <button
                        type="button"
                        className="amg-zoom"
                        onClick={() => setGuideOpen(true)}
                    >
                        <img
                            {...guide}
                            alt={guide.alt}
                            className="amg-example"
                        />
                    </button>
                    <GuideModal
                        open={guideOpen}
                        onClose={() => setGuideOpen(false)}
                    />
                </section>
                <section className="amg-card">
                    <h2>Foto sampul</h2>
                    {covers.length === 0 ? (
                        <p className="amg-muted">Foto belum tersedia.</p>
                    ) : (
                        <div className="amg-tiles">
                            {covers.map((photo) => (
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
                                        Simpan {photo.name}
                                    </span>
                                </a>
                            ))}
                        </div>
                    )}
                </section>
                <section className="amg-card">
                    <h2>Teks siap salin</h2>
                    <form
                        className="amg-form"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <label>
                            Nama agen
                            <input
                                value={agent}
                                maxLength={80}
                                placeholder="Masukkan nama agen"
                                onChange={(event) => {
                                    setAgent(event.target.value);
                                    store('agent', event.target.value);
                                }}
                            />
                        </label>
                        <label>
                            Kode AZHR
                            <input
                                value={code}
                                inputMode="numeric"
                                maxLength={12}
                                placeholder="Contoh 123456"
                                onChange={(event) => {
                                    const digits = event.target.value.replace(
                                        /\D/g,
                                        '',
                                    );
                                    setCode(digits);
                                    store('code', digits);
                                }}
                            />
                        </label>
                    </form>
                    {texts.map((entry) => {
                        const text = personalize(entry.text, {
                            agent,
                            code,
                            customer: '',
                        });
                        return (
                            <div key={entry.name}>
                                <h3 className="amg-faq-group">{entry.name}</h3>
                                <div className="amg-copy-text">{text}</div>
                                <button
                                    type="button"
                                    className="amg-button"
                                    onClick={() => void copy(text)}
                                >
                                    <Copy size={16} aria-hidden="true" />
                                    Salin {entry.name.toLowerCase()}
                                </button>
                            </div>
                        );
                    })}
                </section>
            </div>
        </AmgLayout>
    );
}
