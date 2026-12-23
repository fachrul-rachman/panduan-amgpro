/** Choices kept for the browser session (until the tab closes), so leaving a page and coming back loses nothing. */
export function loadSession<T>(key: string): Partial<T> | null {
    try {
        const raw = sessionStorage.getItem(key);
        const value: unknown = raw ? JSON.parse(raw) : null;
        return value && typeof value === 'object'
            ? (value as Partial<T>)
            : null;
    } catch {
        return null;
    }
}

export function saveSession(key: string, value: unknown) {
    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Storage unavailable: keep working without remembering.
    }
}

export function clearSession(key: string) {
    try {
        sessionStorage.removeItem(key);
    } catch {
        // Storage unavailable.
    }
}

/** Values kept on this device, shared by the pages: the agent's name and AZHR code. */
export const stored = (key: string) => {
    try {
        return localStorage.getItem(key) ?? '';
    } catch {
        return '';
    }
};
export const store = (key: string, value: string) => {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Private browsing: keep working without remembering.
    }
};
