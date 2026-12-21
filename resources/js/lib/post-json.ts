export class ApiError extends Error {
    errors: Record<string, string[]>;

    constructor(message: string, errors: Record<string, string[]> = {}) {
        super(message);
        this.errors = errors;
    }
}

/** POST JSON (or FormData) with the CSRF cookie and return the JSON answer. */
export async function postJson<T>(
    url: string,
    body: FormData | object,
): Promise<T> {
    const cookie = document.cookie
        .split('; ')
        .find((part) => part.startsWith('XSRF-TOKEN='));
    const form = body instanceof FormData;
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            ...(form ? {} : { 'Content-Type': 'application/json' }),
            'X-XSRF-TOKEN': decodeURIComponent(cookie?.slice(11) ?? ''),
        },
        body: form ? body : JSON.stringify(body),
    });
    if (!response.ok) {
        const result = (await response.json().catch(() => ({}))) as {
            errors?: Record<string, string[]>;
            message?: string;
        };
        throw new ApiError(
            result.message ?? 'Permintaan gagal. Silakan coba lagi.',
            result.errors,
        );
    }
    return (await response.json()) as T;
}

/** Turns row-keyed validation errors ("rows.3.url") into readable lines; offset is the row number of row 0. */
export function rowErrors(error: ApiError, offset: number): string {
    const lines = Object.entries(error.errors).map(([key, messages]) => {
        const index = key.match(/^rows\.(\d+)\./)?.[1];
        return `${index !== undefined ? `Baris ${Number(index) + offset}: ` : ''}${messages.join(', ')}`;
    });
    return lines.join('\n') || error.message;
}
