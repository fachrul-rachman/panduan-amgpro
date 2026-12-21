import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { faqCopyText } from '../../resources/js/lib/faq-text.ts';
import { personalize, plainText } from '../../resources/js/lib/whatsapp.ts';
import { youtubeId } from '../../resources/js/lib/youtube.ts';

void test('plain text removes WhatsApp markers but keeps underscores inside words', () => {
    assert.equal(
        plainText('*Tebal* ~coret~ _miring_ (_kurung_) snake_case Rp 1.000'),
        'Tebal coret miring (kurung) snake_case Rp 1.000',
    );
});

void test('personalization fills known values and keeps placeholders otherwise', () => {
    const text = 'Halo [Nama Customer], saya [Nama Agen] (AZHR-XXXXXX).';
    assert.equal(
        personalize(text, {
            agent: 'Budi',
            customer: 'Ibu Ani',
            code: '123456',
        }),
        'Halo Ibu Ani, saya Budi (AZHR-123456).',
    );
    assert.equal(
        personalize(text, { agent: '', customer: '', code: '' }),
        text,
    );
});

void test('FAQ copy text drops bold markers and writes links out', () => {
    assert.equal(
        faqCopyText(
            '**Tebal** lihat [peta](https://example.com/peta) atau [https://example.com](https://example.com)',
        ),
        'Tebal lihat peta https://example.com/peta atau https://example.com',
    );
});

void test('YouTube ids are read from the supported URL shapes only', () => {
    const id = 'aqz-KE-bpKQ';
    for (const url of [
        `https://www.youtube.com/watch?v=${id}`,
        `https://youtu.be/${id}?si=abc`,
        `https://m.youtube.com/shorts/${id}`,
        `https://www.youtube-nocookie.com/embed/${id}`,
    ])
        assert.equal(youtubeId(url), id, url);
    for (const url of [
        'https://example.com/watch?v=aqz-KE-bpKQ',
        'https://www.youtube.com/watch?v=pendek',
        'https://www.youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxxx',
        'bukan url',
    ])
        assert.equal(youtubeId(url), '', url);
});
