// Gallery Service - 图片画廊服务

import { App, Plugin, TFile, TFolder } from 'obsidian';
import { GalleryImage, GalleryState, GallerySettings, IMAGE_EXTENSIONS } from '../types/gallery';

const GALLERY_CACHE_FILE = 'gallery-cache.json';

export class GalleryService {
    private app: App;
    private plugin: Plugin;
    private state: GalleryState;
    private dataPath: string;
    private saveTimeout: ReturnType<typeof setTimeout> | null = null;
    private indexTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor(app: App, plugin: Plugin) {
        this.app = app;
        this.plugin = plugin;
        this.dataPath = plugin.manifest.dir || '';
        this.state = {
            images: [],
            folders: {},
            tags: {},
            lastIndexed: ''
        };
    }

    async initialize(): Promise<void> {
        await this.load();
    }

    private async load(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;
            const cachePath = `${this.dataPath}/${GALLERY_CACHE_FILE}`;

            if (await adapter.exists(cachePath)) {
                const content = await adapter.read(cachePath);
                this.state = JSON.parse(content);
            }
        } catch (e) {
            console.error('Failed to load gallery cache:', e);
        }
    }

    private async save(): Promise<void> {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
        }
        this.saveTimeout = setTimeout(() => this._saveNow(), 500);
    }

    private async _saveNow(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;
            await adapter.write(
                `${this.dataPath}/${GALLERY_CACHE_FILE}`,
                JSON.stringify(this.state, null, 2)
            );
        } catch (e) {
            console.error('Failed to save gallery cache:', e);
        }
    }

    // === Indexing ===

    async indexImages(settings: GallerySettings): Promise<number> {
        const images: GalleryImage[] = [];
        const folders: Record<string, string[]> = {};

        for (const folder of settings.folders) {
            const folderImages = await this.indexFolder(folder, settings.excludeFolders);
            images.push(...folderImages);
            folders[folder] = folderImages.map(img => img.id);
        }

        // Sort by date descending
        images.sort((a, b) =>
            new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime()
        );

        this.state.images = images;
        this.state.folders = folders;
        this.state.lastIndexed = new Date().toISOString();

        await this.save();
        return images.length;
    }

    private async indexFolder(
        folderPath: string,
        excludeFolders: string[]
    ): Promise<GalleryImage[]> {
        const images: GalleryImage[] = [];

        try {
            const folder = this.app.vault.getAbstractFileByPath(folderPath);
            if (!(folder instanceof TFolder)) return images;

            await this.walkFolder(folder, images, excludeFolders);
        } catch (e) {
            console.warn(`Failed to index folder ${folderPath}:`, e);
        }

        return images;
    }

    private async walkFolder(
        folder: TFolder,
        images: GalleryImage[],
        excludeFolders: string[]
    ): Promise<void> {
        for (const child of folder.children) {
            if (child instanceof TFolder) {
                // Check exclusion
                if (excludeFolders.some(ex => child.path.includes(ex))) {
                    continue;
                }
                await this.walkFolder(child, images, excludeFolders);
            } else if (child instanceof TFile) {
                if (this.isImageFile(child)) {
                    const image = await this.createImageEntry(child);
                    images.push(image);
                }
            }
        }
    }

    private isImageFile(file: TFile): boolean {
        const ext = `.${file.extension}`.toLowerCase();
        return IMAGE_EXTENSIONS.includes(ext);
    }

    private async createImageEntry(file: TFile): Promise<GalleryImage> {
        // Check if already cached
        const existing = this.state.images.find(img => img.path === file.path);

        if (existing && existing.modifiedAt === new Date(file.stat.mtime).toISOString()) {
            return existing;
        }

        return {
            id: existing?.id || `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            path: file.path,
            filename: file.name,
            extension: file.extension,
            size: file.stat.size,
            createdAt: new Date(file.stat.ctime).toISOString(),
            modifiedAt: new Date(file.stat.mtime).toISOString(),
            tags: existing?.tags || [],
            notePath: existing?.notePath
        };
    }

    // === Image Access ===

    getImages(limit?: number, offset?: number): GalleryImage[] {
        let images = this.state.images;
        if (offset) images = images.slice(offset);
        if (limit) images = images.slice(0, limit);
        return images;
    }

    getImagesByFolder(folder: string): GalleryImage[] {
        const ids = this.state.folders[folder] || [];
        return this.state.images.filter(img => ids.includes(img.id));
    }

    getImagesByTag(tag: string): GalleryImage[] {
        const ids = this.state.tags[tag] || [];
        return this.state.images.filter(img => ids.includes(img.id));
    }

    getRecentImages(limit: number = 20): GalleryImage[] {
        return this.state.images.slice(0, limit);
    }

    getImage(id: string): GalleryImage | undefined {
        return this.state.images.find(img => img.id === id);
    }

    searchImages(query: string): GalleryImage[] {
        const lowerQuery = query.toLowerCase();
        return this.state.images.filter(img =>
            img.filename.toLowerCase().includes(lowerQuery) ||
            img.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        );
    }

    // === Image Operations ===

    async tagImage(imageId: string, tag: string): Promise<void> {
        const image = this.getImage(imageId);
        if (!image) return;

        if (!image.tags.includes(tag)) {
            image.tags.push(tag);
        }

        if (!this.state.tags[tag]) {
            this.state.tags[tag] = [];
        }
        if (!this.state.tags[tag].includes(imageId)) {
            this.state.tags[tag].push(imageId);
        }

        await this.save();
    }

    async untagImage(imageId: string, tag: string): Promise<void> {
        const image = this.getImage(imageId);
        if (!image) return;

        image.tags = image.tags.filter(t => t !== tag);
        this.state.tags[tag] = this.state.tags[tag]?.filter(id => id !== imageId) || [];

        await this.save();
    }

    async deleteImage(imageId: string): Promise<boolean> {
        const image = this.getImage(imageId);
        if (!image) return false;

        // Delete from vault
        try {
            const file = this.app.vault.getAbstractFileByPath(image.path);
            if (file instanceof TFile) {
                await this.app.vault.delete(file);
            }
        } catch (e) {
            console.error('Failed to delete image file:', e);
            return false;
        }

        // Remove from state
        this.state.images = this.state.images.filter(img => img.id !== imageId);

        // Remove from folders
        for (const folder in this.state.folders) {
            this.state.folders[folder] = this.state.folders[folder].filter(id => id !== imageId);
        }

        // Remove from tags
        for (const tag in this.state.tags) {
            this.state.tags[tag] = this.state.tags[tag].filter(id => id !== imageId);
        }

        await this.save();
        return true;
    }

    // === Utilities ===

    getImageUrl(image: GalleryImage): string {
        return this.app.vault.getResourcePath(
            this.app.vault.getAbstractFileByPath(image.path) as TFile
        );
    }

    getAllTags(): string[] {
        return Object.keys(this.state.tags);
    }

    getStats(): { total: number; folders: number; tags: number; size: number } {
        return {
            total: this.state.images.length,
            folders: Object.keys(this.state.folders).length,
            tags: Object.keys(this.state.tags).length,
            size: this.state.images.reduce((sum, img) => sum + img.size, 0)
        };
    }

    formatSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }
}
