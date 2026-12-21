import type { ReactNode } from 'react';

const tokens = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g;

/** Renders **bold** and [label](https://…) only; everything else stays plain text. */
export default function FaqAnswer({ text }: { text: string }) {
    const nodes: ReactNode[] = text.split(tokens).map((part, index) => {
        if (index % 2 === 0) return part;
        if (part.startsWith('**'))
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
        return link ? (
            <a
                key={index}
                href={link[2]}
                target="_blank"
                rel="noopener noreferrer"
            >
                {link[1]}
            </a>
        ) : (
            part
        );
    });
    return <p className="amg-answer">{nodes}</p>;
}
