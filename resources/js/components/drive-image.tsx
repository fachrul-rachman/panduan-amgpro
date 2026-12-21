import { useState, type MouseEventHandler } from 'react';
import { driveSources } from '@/lib/drive';

/** A Google Drive picture that tries each known source and then reports it as unavailable. */
export default function DriveImage({
    id,
    alt,
    size,
    lazy = false,
    className,
    onClick,
}: {
    id: string;
    alt: string;
    size: number;
    lazy?: boolean;
    className?: string;
    onClick?: MouseEventHandler<HTMLImageElement>;
}) {
    const sources = driveSources(id, size);
    const [index, setIndex] = useState(0);
    if (index >= sources.length)
        return (
            <span className="amg-photo-missing">Pratinjau tidak tersedia</span>
        );
    return (
        <img
            src={sources[index]}
            alt={alt}
            className={className}
            referrerPolicy="no-referrer"
            loading={lazy ? 'lazy' : undefined}
            onClick={onClick}
            onError={() => setIndex(index + 1)}
        />
    );
}
