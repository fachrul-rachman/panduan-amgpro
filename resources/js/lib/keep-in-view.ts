import type { SyntheticEvent } from 'react';

/** For `<details name>`, where one closes the others: a long one closing above must not push the opened one off screen. */
export function keepInView(event: SyntheticEvent<HTMLDetailsElement>) {
    const item = event.currentTarget;
    if (item.open && item.getBoundingClientRect().top < 0) {
        item.scrollIntoView();
    }
}
