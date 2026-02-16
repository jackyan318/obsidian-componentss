import { ComponentMeta, ComponentProps, DragData } from '../types';
import { ComponentRegistry } from '../framework/ComponentRegistry';

export class DragDropManager {
    private canvas: HTMLElement;
    private onComponentDrop: (type: string, position?: { x: number; y: number }) => void;
    private dragData: DragData | null = null;
    private dropIndicator: HTMLElement | null = null;

    constructor(
        canvas: HTMLElement,
        onComponentDrop: (type: string, position?: { x: number; y: number }) => void
    ) {
        this.canvas = canvas;
        this.onComponentDrop = onComponentDrop;
        this.setupDropZone();
    }

    private setupDropZone(): void {
        // Prevent default drag over behavior
        this.canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer!.dropEffect = 'copy';
            this.showDropIndicator(e);
        });

        this.canvas.addEventListener('dragleave', (e) => {
            if (!this.canvas.contains(e.relatedTarget as Node)) {
                this.hideDropIndicator();
            }
        });

        this.canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            this.hideDropIndicator();

            const componentType = e.dataTransfer?.getData('component-type');
            if (componentType && ComponentRegistry.has(componentType)) {
                const rect = this.canvas.getBoundingClientRect();
                const position = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top
                };
                this.onComponentDrop(componentType, position);
            }
        });
    }

    private showDropIndicator(e: DragEvent): void {
        if (!this.dropIndicator) {
            this.dropIndicator = document.createElement('div');
            this.dropIndicator.className = 'drop-indicator';
        }

        const rect = this.canvas.getBoundingClientRect();
        const y = e.clientY - rect.top;

        this.dropIndicator.style.top = `${y}px`;
        this.dropIndicator.style.left = '0';
        this.dropIndicator.style.right = '0';

        if (!this.canvas.contains(this.dropIndicator)) {
            this.canvas.appendChild(this.dropIndicator);
        }
    }

    private hideDropIndicator(): void {
        if (this.dropIndicator && this.dropIndicator.parentNode) {
            this.dropIndicator.parentNode.removeChild(this.dropIndicator);
        }
    }

    // Enable reordering of existing components
    enableReordering(container: HTMLElement, onReorder: (fromIndex: number, toIndex: number) => void): void {
        const items = container.querySelectorAll('[data-component-id]');

        items.forEach((item, index) => {
            const el = item as HTMLElement;
            el.draggable = true;
            el.classList.add('reorderable');

            el.addEventListener('dragstart', (e) => {
                e.dataTransfer?.setData('reorder-index', String(index));
                el.classList.add('dragging');
            });

            el.addEventListener('dragend', () => {
                el.classList.remove('dragging');
            });

            el.addEventListener('dragover', (e) => {
                e.preventDefault();
                const draggingEl = container.querySelector('.dragging');
                if (draggingEl && draggingEl !== el) {
                    const rect = el.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    if (e.clientY < midY) {
                        el.parentNode?.insertBefore(draggingEl, el);
                    } else {
                        el.parentNode?.insertBefore(draggingEl, el.nextSibling);
                    }
                }
            });

            el.addEventListener('drop', (e) => {
                e.preventDefault();
                const fromIndex = parseInt(e.dataTransfer?.getData('reorder-index') || '-1');
                const toIndex = Array.from(container.children).indexOf(el);

                if (fromIndex !== -1 && fromIndex !== toIndex) {
                    onReorder(fromIndex, toIndex);
                }
            });
        });
    }

    destroy(): void {
        this.hideDropIndicator();
    }
}
