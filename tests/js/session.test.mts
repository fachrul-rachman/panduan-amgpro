import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
    clearSession,
    loadSession,
    saveSession,
} from '../../resources/js/lib/session.ts';

void test('session helpers never throw when browser storage is unavailable', () => {
    assert.equal(loadSession('amg-test'), null);
    assert.doesNotThrow(() => saveSession('amg-test', { a: 1 }));
    assert.doesNotThrow(() => clearSession('amg-test'));
});

void test('session helpers keep an object for the session and ignore anything else', () => {
    const store = new Map<string, string>();
    Object.assign(globalThis, {
        sessionStorage: {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => void store.set(key, value),
            removeItem: (key: string) => void store.delete(key),
        },
    });
    saveSession('amg-test', { productId: 3, quantity: 2 });
    assert.deepEqual(loadSession('amg-test'), { productId: 3, quantity: 2 });
    store.set('amg-test', '"text"');
    assert.equal(loadSession('amg-test'), null);
    store.set('amg-test', '{broken');
    assert.equal(loadSession('amg-test'), null);
    clearSession('amg-test');
    assert.equal(loadSession('amg-test'), null);
    Reflect.deleteProperty(globalThis, 'sessionStorage');
});
