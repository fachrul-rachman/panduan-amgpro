export type User = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'super_admin';
};

export type Auth = {
    user: User | null;
};
