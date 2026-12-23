export type QuickReplyTopic = {
    id: number;
    name: string;
    prompt: string;
    messages: [string | null, string | null];
};
export type AdminTopic = {
    id: number;
    name: string;
    prompt: string;
    message_1: string;
    message_2: string;
    position: number;
    problems: string[];
};
export type FaqCategory = { id: number; name: string };
export type Faq = {
    id: number;
    faq_category_id: number;
    question: string;
    answer: string;
};
export type AdminFaq = Faq & { position: number };
export type Link = { id: number; label: string; url: string };
export type AdminLink = Link & { position: number };
export type ImportRow = {
    category_id: number;
    category: string;
    question: string;
    answer: string;
    action: 'new' | 'update' | 'same';
};
export type TemplateResult = { text: string; errors: string[] };

export type GalleryCategory = { id: number; name: string };
export type GalleryItem = {
    id: number;
    gallery_category_id: number;
    name: string;
    drive_id: string;
};
export type ProductName = { id: number; name: string };
export type TaggedGalleryItem = GalleryItem & { product_ids: number[] };
export type AdminGalleryCategory = GalleryCategory & {
    is_monthly_promo: boolean;
    position: number;
    items_count: number;
    role: 'cover' | 'photo' | 'sampul' | null;
};
export type AdminGalleryItem = TaggedGalleryItem & { position: number };
export type GalleryInputRow = { category: string; name: string; url: string };
export type GalleryPlanRow = {
    category: string;
    name: string;
    drive_id: string;
    action: 'new' | 'update' | 'same';
    new_category: boolean;
};
export type CatalogProduct = {
    id: number;
    name: string;
    description: string;
    photos: GalleryItem[];
};
export type AdminCatalogProduct = {
    id: number;
    name: string;
    photo_count: number;
    intro: string;
    walkway: string;
    specification: string;
    extra_info: string;
    preview: string;
};
