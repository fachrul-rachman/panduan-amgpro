/** Returns the 11-character video id of a YouTube URL, or '' for any other URL. */
export function youtubeId(url: string): string {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return '';
    }
    const host = parsed.hostname.replace(/^(www|m|music)\./, '');
    const path = parsed.pathname.split('/');
    let id: string | null = '';
    if (host === 'youtu.be') id = path[1];
    else if (['youtube.com', 'youtube-nocookie.com'].includes(host)) {
        if (path[1] === 'watch') id = parsed.searchParams.get('v');
        else if (['shorts', 'live', 'embed'].includes(path[1])) id = path[2];
    }
    return /^[\w-]{11}$/.test(id ?? '') ? (id ?? '') : '';
}
