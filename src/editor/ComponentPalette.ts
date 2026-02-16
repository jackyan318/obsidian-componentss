import { ComponentMeta, ComponentCategory } from '../types';
import { ComponentRegistry } from '../framework/ComponentRegistry';

export class ComponentPalette {
    private container: HTMLElement;
    private onDragStart: (meta: ComponentMeta) => void;
    private filter: string = '';
    private category: ComponentCategory | 'all' = 'all';

    constructor(onDragStart: (meta: ComponentMeta) => void) {
        this.onDragStart = onDragStart;
        this.container = this.createContainer();
    }

    private createContainer(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'component-palette';
        return container;
    }

    render(): HTMLElement {
        this.container.innerHTML = '';

        // Search/filter input
        const searchContainer = document.createElement('div');
        searchContainer.className = 'component-palette__search';

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = 'Search components...';
        searchInput.className = 'component-palette__search-input';
        searchInput.value = this.filter;
        searchInput.oninput = (e) => {
            this.filter = (e.target as HTMLInputElement).value;
            this.renderComponentList();
        };

        searchContainer.appendChild(searchInput);
        this.container.appendChild(searchContainer);

        // Category filter
        const categoryFilter = document.createElement('div');
        categoryFilter.className = 'component-palette__categories';

        const categories: { label: string; value: ComponentCategory | 'all' }[] = [
            { label: 'All', value: 'all' },
            { label: 'UI', value: 'ui' },
            { label: 'Content', value: 'content' },
            { label: 'Charts', value: 'visualization' },
            { label: 'Custom', value: 'custom' }
        ];

        for (const cat of categories) {
            const btn = document.createElement('button');
            btn.className = `component-palette__category-btn ${this.category === cat.value ? 'active' : ''}`;
            btn.textContent = cat.label;
            btn.onclick = () => {
                this.category = cat.value;
                this.renderComponentList();
                // Update active state
                categoryFilter.querySelectorAll('.component-palette__category-btn').forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
            };
            categoryFilter.appendChild(btn);
        }

        this.container.appendChild(categoryFilter);

        // Component list
        const listContainer = document.createElement('div');
        listContainer.className = 'component-palette__list';
        listContainer.setAttribute('data-list', 'true');
        this.container.appendChild(listContainer);

        this.renderComponentList();

        return this.container;
    }

    private renderComponentList(): void {
        const listContainer = this.container.querySelector('[data-list="true"]');
        if (!listContainer) return;

        listContainer.innerHTML = '';

        let components = ComponentRegistry.getAllMeta();

        // Apply category filter
        if (this.category !== 'all') {
            components = components.filter(c => c.category === this.category);
        }

        // Apply text filter
        if (this.filter) {
            const filterLower = this.filter.toLowerCase();
            components = components.filter(c =>
                c.name.toLowerCase().includes(filterLower) ||
                c.description.toLowerCase().includes(filterLower)
            );
        }

        // Group by category
        const grouped = this.groupByCategory(components);

        for (const [category, items] of Object.entries(grouped)) {
            if (items.length === 0) continue;

            const categoryEl = document.createElement('div');
            categoryEl.className = 'component-palette__group';

            const categoryTitle = document.createElement('div');
            categoryTitle.className = 'component-palette__group-title';
            categoryTitle.textContent = this.formatCategory(category);
            categoryEl.appendChild(categoryTitle);

            for (const meta of items) {
                const item = this.createPaletteItem(meta);
                categoryEl.appendChild(item);
            }

            listContainer.appendChild(categoryEl);
        }

        if (components.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'component-palette__empty';
            empty.textContent = 'No components found';
            listContainer.appendChild(empty);
        }
    }

    private createPaletteItem(meta: ComponentMeta): HTMLElement {
        const item = document.createElement('div');
        item.className = 'component-palette__item';
        item.draggable = true;
        item.setAttribute('data-component-type', meta.type);

        const icon = document.createElement('span');
        icon.className = 'component-palette__item-icon';
        icon.textContent = this.getIcon(meta.icon);

        const info = document.createElement('div');
        info.className = 'component-palette__item-info';

        const name = document.createElement('span');
        name.className = 'component-palette__item-name';
        name.textContent = meta.name;

        const desc = document.createElement('span');
        desc.className = 'component-palette__item-desc';
        desc.textContent = meta.description;

        info.appendChild(name);
        info.appendChild(desc);

        item.appendChild(icon);
        item.appendChild(info);

        // Drag events
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer?.setData('component-type', meta.type);
            this.onDragStart(meta);
            item.classList.add('dragging');
        });

        item.addEventListener('dragend', () => {
            item.classList.remove('dragging');
        });

        return item;
    }

    private groupByCategory(components: ComponentMeta[]): Record<string, ComponentMeta[]> {
        return components.reduce((acc, comp) => {
            const cat = comp.category;
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push(comp);
            return acc;
        }, {} as Record<string, ComponentMeta[]>);
    }

    private formatCategory(category: string): string {
        const names: Record<string, string> = {
            ui: 'UI Components',
            content: 'Content Blocks',
            visualization: 'Data Visualization',
            custom: 'Custom Components'
        };
        return names[category] || category;
    }

    private getIcon(iconName: string): string {
        const icons: Record<string, string> = {
            click: '🔘',
            layout: '📄',
            maximize: '⬜',
            calendar: '📅',
            clock: '⏰',
            'check-square': '☑️',
            'bar-chart': '📊',
            table: '📋',
            'trending-up': '📈',
            puzzle: '🧩'
        };
        return icons[iconName] || '📦';
    }
}
