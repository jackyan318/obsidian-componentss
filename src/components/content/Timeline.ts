import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class TimelineComponent extends BaseComponent {
    type = 'timeline';
    name = 'Timeline';
    category = 'content';
    icon = 'clock';
    description = 'Timeline display component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const timeline = document.createElement('div');
        timeline.className = `comp-timeline comp-timeline--${props.layout || 'vertical'}`;

        // Parse items
        let items: Array<{
            date: string;
            title: string;
            description?: string;
            icon?: string;
            color?: string;
        }> = [];

        if (props.items) {
            try {
                items = typeof props.items === 'string' ? JSON.parse(props.items) : props.items;
            } catch (e) {
                console.warn('Failed to parse timeline items:', e);
                items = [{ date: '2024', title: 'Sample Event', description: 'Edit to add your items' }];
            }
        }

        if (items.length === 0) {
            items = [
                { date: '2024', title: 'Sample Event', description: 'Edit to add your items' }
            ];
        }

        for (const item of items) {
            const itemEl = document.createElement('div');
            itemEl.className = 'comp-timeline__item';

            // Marker
            const marker = document.createElement('div');
            marker.className = 'comp-timeline__marker';

            const dot = document.createElement('div');
            dot.className = 'comp-timeline__dot';
            if (item.color) {
                dot.style.backgroundColor = item.color;
            }
            if (item.icon) {
                dot.textContent = item.icon;
            }
            marker.appendChild(dot);

            const line = document.createElement('div');
            line.className = 'comp-timeline__line';
            marker.appendChild(line);

            itemEl.appendChild(marker);

            // Content
            const content = document.createElement('div');
            content.className = 'comp-timeline__content';

            const date = document.createElement('div');
            date.className = 'comp-timeline__date';
            date.textContent = item.date;
            content.appendChild(date);

            const title = document.createElement('h4');
            title.className = 'comp-timeline__title';
            title.textContent = item.title;
            content.appendChild(title);

            if (item.description) {
                const desc = document.createElement('p');
                desc.className = 'comp-timeline__description';
                desc.textContent = item.description;
                content.appendChild(desc);
            }

            itemEl.appendChild(content);
            timeline.appendChild(itemEl);
        }

        wrapper.appendChild(timeline);
        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'layout',
                    type: 'select',
                    label: 'Layout',
                    default: 'vertical',
                    options: [
                        { label: 'Vertical', value: 'vertical' },
                        { label: 'Horizontal', value: 'horizontal' }
                    ]
                },
                {
                    name: 'items',
                    type: 'code',
                    label: 'Items (JSON)',
                    default: JSON.stringify([
                        { date: '2024-01', title: 'Project Started', description: 'Initial planning phase' },
                        { date: '2024-03', title: 'Development', description: 'Core features implemented' },
                        { date: '2024-06', title: 'Launch', description: 'Public release' }
                    ], null, 2),
                    placeholder: 'JSON array of timeline items'
                }
            ]
        };
    }
}
