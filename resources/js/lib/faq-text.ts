const link = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;

/** Copy text of an FAQ answer: markdown bold markers removed, links written out. */
export const faqCopyText = (answer: string) =>
    answer
        .replace(/\*\*/g, '')
        .replace(link, (_, label: string, url: string) =>
            label === url ? url : `${label} ${url}`,
        );
