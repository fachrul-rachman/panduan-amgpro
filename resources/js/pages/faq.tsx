import { Head } from '@inertiajs/react';
import { useState } from 'react';
import AmgLayout, { sections } from '@/components/amg-layout';
import SearchInput from '@/components/ui/search-input';
import CopyToast from '@/components/copy-toast';
import FaqAnswer from '@/components/faq-answer';
import { faqCopyText } from '@/lib/faq-text';
import { keepInView } from '@/lib/keep-in-view';
import { useCopy } from '@/lib/use-copy';
import type { Faq, FaqCategory } from '@/types/content';

export default function FaqPage({
    categories,
    faqs,
}: {
    categories: FaqCategory[];
    faqs: Faq[];
}) {
    const item = sections.find((entry) => entry.id === 'faq')!;
    const [category, setCategory] = useState(0);
    const [term, setTerm] = useState('');
    const { toast, copy } = useCopy();
    const needle = term.trim().toLowerCase();
    const hits = faqs.filter(
        (faq) =>
            (!category || faq.faq_category_id === category) &&
            `${faq.question} ${faq.answer}`.toLowerCase().includes(needle),
    );

    return (
        <AmgLayout section="faq">
            <Head title={item.title} />
            <div className="amg-heading">
                <h1>{item.title}</h1>
                <p>{item.description}</p>
            </div>
            <section className="amg-card">
                <div className="amg-toolbar">
                    <select
                        aria-label="Kategori FAQ"
                        value={category}
                        onChange={(event) => {
                            setCategory(Number(event.target.value));
                            setTerm('');
                        }}
                    >
                        <option value={0}>Semua kategori</option>
                        {categories.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.name}
                            </option>
                        ))}
                    </select>
                    <SearchInput
                        label="Cari FAQ"
                        placeholder="Cari pertanyaan atau jawaban…"
                        value={term}
                        onChange={setTerm}
                    />
                </div>
                <p className="amg-muted" role="status">
                    {hits.length
                        ? `${hits.length} pertanyaan`
                        : 'Pertanyaan tidak ditemukan.'}
                </p>
                <CopyToast message={toast} />
                {categories.map((entry) => {
                    const rows = hits.filter(
                        (faq) => faq.faq_category_id === entry.id,
                    );
                    return rows.length === 0 ? null : (
                        <div key={entry.id}>
                            <h3 className="amg-faq-group">{entry.name}</h3>
                            {rows.map((faq) => (
                                <details
                                    className="amg-faq amg-faq-card"
                                    key={faq.id}
                                    name="faq"
                                    onToggle={keepInView}
                                >
                                    <summary>{faq.question}</summary>
                                    <FaqAnswer text={faq.answer} />
                                    <button
                                        type="button"
                                        className="amg-button amg-primary"
                                        onClick={() =>
                                            void copy(faqCopyText(faq.answer))
                                        }
                                    >
                                        Salin Jawaban
                                    </button>
                                </details>
                            ))}
                        </div>
                    );
                })}
                {faqs.length === 0 && (
                    <div className="amg-empty">
                        <span className="amg-icon">
                            <item.icon size={24} aria-hidden="true" />
                        </span>
                        <p>Belum ada FAQ.</p>
                    </div>
                )}
            </section>
        </AmgLayout>
    );
}
