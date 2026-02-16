import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class StatsComponent extends BaseComponent {
    type = 'stats';
    name = 'Stats';
    category = 'visualization';
    icon = 'trending-up';
    description = 'Statistics display component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = `comp-stats comp-stats--${props.layout || 'grid'}`;

        // Parse stats
        let stats: Array<{
            label: string;
            value: string | number;
            change?: number;
            icon?: string;
            color?: string;
            prefix?: string;
            suffix?: string;
        }> = [];

        if (props.stats) {
            try {
                stats = typeof props.stats === 'string' ? JSON.parse(props.stats) : props.stats;
            } catch (e) {
                console.warn('Failed to parse stats:', e);
            }
        }

        if (stats.length === 0) {
            stats = [
                { label: 'Total Users', value: '12,345', change: 12.5, icon: '👥' },
                { label: 'Revenue', value: '$45,678', change: -3.2, icon: '💰' },
                { label: 'Active Sessions', value: '1,234', change: 8.1, icon: '📊' }
            ];
        }

        for (const stat of stats) {
            const card = document.createElement('div');
            card.className = 'comp-stat-card';
            if (stat.color) {
                card.style.setProperty('--stat-color', stat.color);
            }

            // Icon
            if (stat.icon) {
                const iconEl = document.createElement('div');
                iconEl.className = 'comp-stat-card__icon';
                iconEl.textContent = stat.icon;
                card.appendChild(iconEl);
            }

            // Content
            const content = document.createElement('div');
            content.className = 'comp-stat-card__content';

            // Value
            const valueEl = document.createElement('div');
            valueEl.className = 'comp-stat-card__value';

            if (stat.prefix) {
                const prefix = document.createElement('span');
                prefix.className = 'comp-stat-card__prefix';
                prefix.textContent = stat.prefix;
                valueEl.appendChild(prefix);
            }

            const valueSpan = document.createElement('span');
            valueSpan.textContent = String(stat.value);
            valueEl.appendChild(valueSpan);

            if (stat.suffix) {
                const suffix = document.createElement('span');
                suffix.className = 'comp-stat-card__suffix';
                suffix.textContent = stat.suffix;
                valueEl.appendChild(suffix);
            }

            content.appendChild(valueEl);

            // Label
            const labelEl = document.createElement('div');
            labelEl.className = 'comp-stat-card__label';
            labelEl.textContent = stat.label;
            content.appendChild(labelEl);

            // Change indicator
            if (stat.change !== undefined) {
                const changeEl = document.createElement('div');
                changeEl.className = `comp-stat-card__change comp-stat-card__change--${stat.change >= 0 ? 'up' : 'down'}`;

                const arrow = document.createElement('span');
                arrow.className = 'comp-stat-card__arrow';
                arrow.textContent = stat.change >= 0 ? '↑' : '↓';

                const percent = document.createElement('span');
                percent.textContent = `${Math.abs(stat.change)}%`;

                changeEl.appendChild(arrow);
                changeEl.appendChild(percent);
                content.appendChild(changeEl);
            }

            card.appendChild(content);
            container.appendChild(card);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'layout',
                    type: 'select',
                    label: 'Layout',
                    default: 'grid',
                    options: [
                        { label: 'Grid', value: 'grid' },
                        { label: 'Row', value: 'row' }
                    ]
                },
                {
                    name: 'stats',
                    type: 'code',
                    label: 'Stats (JSON)',
                    default: JSON.stringify([
                        { label: 'Total Views', value: '24,589', change: 12.5, icon: '👁' },
                        { label: 'Conversion Rate', value: '3.2', suffix: '%', change: -2.1, icon: '📈' },
                        { label: 'Avg. Session', value: '4:32', icon: '⏱' }
                    ], null, 2),
                    placeholder: 'JSON array of stat objects'
                }
            ]
        };
    }
}
