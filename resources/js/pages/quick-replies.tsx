import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AmgLayout, { sections } from '@/components/amg-layout';
import CopyToast from '@/components/copy-toast';
import WhatsappPreview from '@/components/whatsapp-preview';
import { loadSession, saveSession } from '@/lib/session';
import { useCopy } from '@/lib/use-copy';
import { personalize, plainText } from '@/lib/whatsapp';
import type { QuickReplyTopic } from '@/types/content';

const stored = (key: string) => {
    try {
        return localStorage.getItem(key) ?? '';
    } catch {
        return '';
    }
};
const store = (key: string, value: string) => {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Private browsing: keep working without remembering.
    }
};

export default function QuickReplies({
    topics,
}: {
    topics: QuickReplyTopic[];
}) {
    const item = sections.find((entry) => entry.id === 'balas-cepat')!;
    const [saved] = useState(() =>
        loadSession<{ topicId: number; alt: number; customer: string }>(
            'amg-replies',
        ),
    );
    const [topicId, setTopicId] = useState(
        topics.some((entry) => entry.id === saved?.topicId)
            ? saved!.topicId!
            : (topics[0]?.id ?? 0),
    );
    const [alt, setAlt] = useState<0 | 1>(saved?.alt === 1 ? 1 : 0);
    const [agent, setAgent] = useState(() => stored('agent'));
    const [code, setCode] = useState(() => stored('code'));
    const [customer, setCustomer] = useState(
        typeof saved?.customer === 'string' ? saved.customer : '',
    );

    useEffect(() => {
        saveSession('amg-replies', { topicId, alt, customer });
    }, [topicId, alt, customer]);
    const [edited, setEdited] = useState<string | null>(null);
    const { toast, copy } = useCopy();

    const topic = topics.find((entry) => entry.id === topicId) ?? topics[0];
    const template = topic?.messages[alt] ?? null;
    const message =
        edited ??
        (template === null
            ? ''
            : personalize(template, { agent, customer, code }));

    // Changing anything that feeds the message starts again from the template.
    function change(update: () => void) {
        update();
        setEdited(null);
    }

    return (
        <AmgLayout section="balas-cepat">
            <Head title={item.title} />
            <div className="amg-heading">
                <h1>{item.title}</h1>
                <p>{item.description}</p>
            </div>
            {!topic ? (
                <section className="amg-card amg-empty">
                    <span className="amg-icon">
                        <item.icon size={24} aria-hidden="true" />
                    </span>
                    <h2>Belum ada topik</h2>
                    <p>Topik balas cepat akan tampil setelah ditambahkan.</p>
                </section>
            ) : (
                <div className="amg-grid">
                    <section className="amg-card">
                        <h2>Data Percakapan</h2>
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
                                    onChange={(event) =>
                                        change(() => {
                                            setAgent(event.target.value);
                                            store('agent', event.target.value);
                                        })
                                    }
                                />
                            </label>
                            <label>
                                Nama customer
                                <input
                                    value={customer}
                                    maxLength={80}
                                    placeholder="Masukkan nama customer"
                                    onChange={(event) =>
                                        change(() =>
                                            setCustomer(event.target.value),
                                        )
                                    }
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
                                        const digits =
                                            event.target.value.replace(
                                                /\D/g,
                                                '',
                                            );
                                        change(() => {
                                            setCode(digits);
                                            store('code', digits);
                                        });
                                    }}
                                />
                            </label>
                            <label>
                                Topik
                                <select
                                    value={topic.id}
                                    onChange={(event) =>
                                        change(() => {
                                            setTopicId(
                                                Number(event.target.value),
                                            );
                                            setAlt(0);
                                        })
                                    }
                                >
                                    {topics.map((entry) => (
                                        <option key={entry.id} value={entry.id}>
                                            {entry.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <p className="amg-muted">{topic.prompt}</p>
                        </form>
                    </section>
                    <section className="amg-card">
                        <div className="amg-switch">
                            {([0, 1] as const).map((index) => (
                                <button
                                    type="button"
                                    key={index}
                                    className={alt === index ? 'is-active' : ''}
                                    aria-pressed={alt === index}
                                    onClick={() => change(() => setAlt(index))}
                                >
                                    Alternatif {index + 1}
                                </button>
                            ))}
                        </div>
                        {template === null ? (
                            <p className="amg-warning" role="alert">
                                Pesan ini belum bisa ditampilkan karena data
                                harganya berubah. Hubungi admin.
                            </p>
                        ) : (
                            <>
                                <label
                                    className="amg-field-label"
                                    htmlFor="msg"
                                >
                                    Pesan yang bisa diedit
                                </label>
                                <textarea
                                    id="msg"
                                    className="amg-textarea amg-message"
                                    value={message}
                                    onChange={(event) =>
                                        setEdited(event.target.value)
                                    }
                                />
                                <span className="amg-field-label">
                                    Tampilan WhatsApp
                                </span>
                                <WhatsappPreview text={message} />
                                <div className="amg-copy-actions">
                                    <button
                                        type="button"
                                        className="amg-button amg-primary"
                                        onClick={() => void copy(message)}
                                    >
                                        Copy WhatsApp
                                    </button>
                                    <button
                                        type="button"
                                        className="amg-button"
                                        onClick={() =>
                                            void copy(plainText(message))
                                        }
                                    >
                                        Copy Biasa
                                    </button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}
            <CopyToast message={toast} />
        </AmgLayout>
    );
}
