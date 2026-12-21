import type { ReactNode } from 'react';

const marks =
    /(\*[^\s*][^\n*]*\*|~[^\s~][^\n~]*~|(?<![\p{L}\p{N}])_[^\s_][^\n_]*_(?![\p{L}\p{N}]))/gu;

function inline(line: string, key = ''): ReactNode[] {
    return line.split(marks).map((part, index) => {
        if (index % 2 === 0) return part;
        const id = `${key}${index}`;
        const content = inline(part.slice(1, -1), `${id}.`);
        if (part.startsWith('*')) return <strong key={id}>{content}</strong>;
        if (part.startsWith('~')) return <s key={id}>{content}</s>;
        return <em key={id}>{content}</em>;
    });
}

/** Chat-bubble view of how WhatsApp will render *bold*, _italic_ and ~strikethrough~. */
export default function WhatsappPreview({ text }: { text: string }) {
    const time = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
    return (
        <div className="amg-chat" aria-label="Tampilan WhatsApp">
            <div className="amg-whatsapp">
                {text.split('\n').map((line, index) => (
                    <p key={index}>{line ? inline(line) : '\u00a0'}</p>
                ))}
                <span className="amg-whatsapp-time">{time} ✓✓</span>
            </div>
        </div>
    );
}
