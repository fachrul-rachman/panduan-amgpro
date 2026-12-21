import type { ReactNode } from 'react';

export default function PageHeader({
    title,
    description,
    actions,
}: {
    title: string;
    description: string;
    actions?: ReactNode;
}) {
    return (
        <div className="amg-heading amg-heading-row">
            <div>
                <h1>{title}</h1>
                <p>{description}</p>
            </div>
            {actions && <div className="amg-heading-actions">{actions}</div>}
        </div>
    );
}
