// Gallery Types - 图片画廊数据模型

export interface GalleryImage {
    id: string;
    path: string;
    filename: string;
    extension: string;
    size: number;
    width?: number;
    height?: number;
    createdAt: string;
    modifiedAt: string;
    thumbnail?: string;
    metadata?: ImageMetadata;
    tags: string[];
    notePath?: string;
}

export interface ImageMetadata {
    camera?: string;
    takenAt?: string;
    location?: {
        lat: number;
        lng: number;
    };
    aperture?: string;
    shutterSpeed?: string;
    iso?: number;
}

export interface GallerySettings {
    folders: string[];
    excludeFolders: string[];
    thumbnailSize: number;
    autoIndex: boolean;
    indexInterval: number;
    columns: number;
    gap: number;
    showDate: boolean;
    showFilename: boolean;
}

export interface GalleryState {
    images: GalleryImage[];
    folders: Record<string, string[]>;
    tags: Record<string, string[]>;
    lastIndexed: string;
}

export const DEFAULT_GALLERY_SETTINGS: GallerySettings = {
    folders: ['attachments', 'images'],
    excludeFolders: [],
    thumbnailSize: 200,
    autoIndex: true,
    indexInterval: 300,
    columns: 4,
    gap: 8,
    showDate: true,
    showFilename: false
};

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
