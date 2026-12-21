export type Person = { agent: string; customer: string; code: string };

/** Plain-text copy: drop WhatsApp's *bold*, ~strike~ and _italic_ markers. */
export const plainText = (text: string) =>
    text.replace(/[*~]/g, '').replace(/(^|[\s(])_|_(?=$|[\s.,)])/gm, '$1');

/** Fill the agent, customer and AZHR placeholders; unknown values stay as the placeholder. */
export const personalize = (text: string, person: Person) =>
    text.replace(
        /AZHR-XXXXXX|\[Nama Agen\]|\[Nama Customer\]/g,
        (token) =>
            ({
                'AZHR-XXXXXX': person.code ? `AZHR-${person.code}` : token,
                '[Nama Agen]': person.agent || token,
                '[Nama Customer]': person.customer || token,
            })[token] ?? token,
    );
