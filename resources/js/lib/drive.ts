/** Picture sources to try in order; Google serves a Drive file through different hosts. */
export const driveSources = (id: string, size: number) => [
    `https://lh3.googleusercontent.com/d/${id}=w${size}`,
    `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`,
    `https://drive.google.com/u/0/drive-usercontent/${id}=w${size}-rw-v1-nu-iv1?auditContext=thumbnail`,
];

export const driveDownload = (id: string) =>
    `https://drive.usercontent.google.com/download?export=download&id=${id}`;

export const driveView = (id: string) =>
    `https://drive.google.com/file/d/${id}/view`;
