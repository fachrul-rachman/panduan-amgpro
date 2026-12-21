import { router } from '@inertiajs/react';

/** Deletes the rows with these ids at `url`; resolves true when the server accepted it. */
export function deleteMany(url: string, ids: number[]): Promise<boolean> {
    return new Promise((resolve) =>
        router.delete(url, {
            data: { ids },
            preserveScroll: true,
            onSuccess: () => resolve(true),
            onError: () => resolve(false),
        }),
    );
}
