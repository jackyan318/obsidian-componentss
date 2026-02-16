// Gallery Widget - 图片瀑布流组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';
import { GalleryImage, DEFAULT_GALLERY_SETTINGS } from '../../types/gallery';

export class GalleryComponent extends BaseComponent {
    type = 'gallery';
    name = 'Gallery';
    category = 'gallery';
    icon = 'image';
    description = 'Image waterfall gallery';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-gallery';

        // Header
        const header = document.createElement('div');
        header.className = 'widget-gallery__header';

        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-gallery__title';
            title.textContent = props.title;
            header.appendChild(title);
        }

        // View controls
        const controls = document.createElement('div');
        controls.className = 'widget-gallery__controls';

        const columns = props.columns || DEFAULT_GALLERY_SETTINGS.columns;
        const gap = props.gap || DEFAULT_GALLERY_SETTINGS.gap;

        container.appendChild(header);

        // Gallery grid (waterfall)
        const grid = document.createElement('div');
        grid.className = 'widget-gallery__grid';
        grid.style.setProperty('--gallery-columns', String(columns));
        grid.style.setProperty('--gallery-gap', `${gap}px`);

        // Get images
        const images: GalleryImage[] = props.images || this.getSampleImages(props.limit || 12);

        if (images.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'widget-gallery__empty';
            empty.innerHTML = `
                <span class="widget-gallery__empty-icon">🖼️</span>
                <span class="widget-gallery__empty-text">No images yet</span>
            `;
            grid.appendChild(empty);
        } else {
            // Create waterfall columns
            const columns_el: HTMLElement[] = [];
            for (let i = 0; i < columns; i++) {
                const col = document.createElement('div');
                col.className = 'widget-gallery__column';
                columns_el.push(col);
                grid.appendChild(col);
            }

            // Distribute images (simple waterfall)
            for (let i = 0; i < images.length; i++) {
                const colIndex = i % columns;
                const imageEl = this.createImageElement(images[i], props);
                columns_el[colIndex].appendChild(imageEl);
            }
        }

        container.appendChild(grid);

        // Load more button
        if (props.showLoadMore !== false && images.length >= (props.limit || 12)) {
            const loadMore = document.createElement('button');
            loadMore.className = 'widget-gallery__load-more';
            loadMore.textContent = 'Load More';
            loadMore.onclick = () => {
                loadMore.dispatchEvent(new CustomEvent('gallery-load-more', { bubbles: true }));
            };
            container.appendChild(loadMore);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private createImageElement(image: GalleryImage, props: ComponentProps): HTMLElement {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.setAttribute('data-image-id', image.id);

        // Image container
        const imgContainer = document.createElement('div');
        imgContainer.className = 'gallery-item__image';

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = image.filename;

        // Use vault resource path or sample
        if (image.path.startsWith('http') || image.path.startsWith('data:')) {
            img.src = image.path;
        } else {
            // Try to get from vault
            const app = (window as any).app;
            if (app?.vault) {
                const file = app.vault.getAbstractFileByPath(image.path);
                if (file) {
                    img.src = app.vault.getResourcePath(file);
                } else {
                    // Placeholder for missing images
                    img.src = this.generatePlaceholder(image.filename);
                }
            } else {
                img.src = this.generatePlaceholder(image.filename);
            }
        }

        // Handle image load error
        img.onerror = () => {
            img.src = this.generatePlaceholder(image.filename);
        };

        imgContainer.appendChild(img);
        item.appendChild(imgContainer);

        // Overlay
        const overlay = document.createElement('div');
        overlay.className = 'gallery-item__overlay';

        if (props.showDate !== false && image.modifiedAt) {
            const date = document.createElement('span');
            date.className = 'gallery-item__date';
            date.textContent = this.formatDate(image.modifiedAt);
            overlay.appendChild(date);
        }

        if (props.showFilename) {
            const filename = document.createElement('span');
            filename.className = 'gallery-item__filename';
            filename.textContent = image.filename;
            overlay.appendChild(filename);
        }

        if (overlay.children.length > 0) {
            item.appendChild(overlay);
        }

        // Click handler
        item.onclick = () => {
            item.dispatchEvent(new CustomEvent('image-click', {
                bubbles: true,
                detail: { image }
            }));
        };

        return item;
    }

    private generatePlaceholder(filename: string): string {
        // Generate a colored placeholder
        const colors = ['#7C3AED', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];
        const color = colors[Math.abs(this.hashCode(filename)) % colors.length];

        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
                <rect fill="${color}" width="200" height="200"/>
                <text x="50%" y="50%" fill="white" font-size="14" text-anchor="middle" dy=".3em" font-family="sans-serif">📷</text>
            </svg>
        `;
        return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }

    private hashCode(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        return hash;
    }

    private formatDate(dateStr: string): string {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const days = Math.floor(diff / 86400000);

        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days}d ago`;

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    private getSampleImages(limit: number): GalleryImage[] {
        const samples: GalleryImage[] = [];
        const colors = ['#7C3AED', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899'];

        for (let i = 0; i < limit; i++) {
            const color = colors[i % colors.length];
            const height = 100 + (i * 30) % 150;

            samples.push({
                id: `sample_${i}`,
                path: `data:image/svg+xml,${encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="${height}">
                        <rect fill="${color}" width="200" height="${height}"/>
                        <text x="50%" y="50%" fill="white" font-size="24" text-anchor="middle" dy=".3em">📷</text>
                    </svg>
                `)}`,
                filename: `image_${i + 1}.jpg`,
                extension: 'jpg',
                size: 100000 + i * 10000,
                createdAt: new Date(Date.now() - i * 86400000).toISOString(),
                modifiedAt: new Date(Date.now() - i * 86400000).toISOString(),
                tags: []
            });
        }

        return samples;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Gallery'
                },
                {
                    name: 'columns',
                    type: 'number',
                    label: 'Columns',
                    default: 4
                },
                {
                    name: 'gap',
                    type: 'number',
                    label: 'Gap (px)',
                    default: 8
                },
                {
                    name: 'limit',
                    type: 'number',
                    label: 'Max Images',
                    default: 12
                },
                {
                    name: 'showDate',
                    type: 'boolean',
                    label: 'Show Date',
                    default: true
                },
                {
                    name: 'showFilename',
                    type: 'boolean',
                    label: 'Show Filename',
                    default: false
                },
                {
                    name: 'showLoadMore',
                    type: 'boolean',
                    label: 'Show Load More',
                    default: true
                }
            ]
        };
    }
}
