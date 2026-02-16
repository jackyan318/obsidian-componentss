// Progress Widget - 进度条组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

export class ProgressComponent extends BaseComponent {
    type = 'progress';
    name = 'Progress';
    category = 'charts';
    icon = 'activity';
    description = 'Progress indicator';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-progress';

        // Title
        if (props.title) {
            const title = document.createElement('div');
            title.className = 'widget-progress__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Progress bar
        const progressContainer = document.createElement('div');
        progressContainer.className = 'widget-progress__container';

        const progressTrack = document.createElement('div');
        progressTrack.className = 'widget-progress__track';

        const progressFill = document.createElement('div');
        progressFill.className = 'widget-progress__fill';
        const value = props.value || 0;
        const max = props.max || 100;
        const percentage = Math.min(100, Math.max(0, (value / max) * 100));
        progressFill.style.width = `${percentage}%`;

        // Color based on progress
        const color = props.color || this.getProgressColor(percentage);
        progressFill.style.backgroundColor = color;

        progressTrack.appendChild(progressFill);
        progressContainer.appendChild(progressTrack);

        // Percentage text
        if (props.showPercentage !== false) {
            const percentText = document.createElement('div');
            percentText.className = 'widget-progress__percent';
            percentText.textContent = `${Math.round(percentage)}%`;
            progressContainer.appendChild(percentText);
        }

        container.appendChild(progressContainer);

        // Value text
        if (props.showValue) {
            const valueText = document.createElement('div');
            valueText.className = 'widget-progress__value';
            valueText.textContent = `${value} / ${max} ${props.unit || ''}`;
            container.appendChild(valueText);
        }

        // Description
        if (props.description) {
            const desc = document.createElement('div');
            desc.className = 'widget-progress__description';
            desc.textContent = props.description;
            container.appendChild(desc);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private getProgressColor(percentage: number): string {
        if (percentage < 30) return '#EF4444';
        if (percentage < 60) return '#F59E0B';
        if (percentage < 90) return '#10B981';
        return '#7C3AED';
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Progress'
                },
                {
                    name: 'value',
                    type: 'number',
                    label: 'Current Value',
                    default: 65
                },
                {
                    name: 'max',
                    type: 'number',
                    label: 'Max Value',
                    default: 100
                },
                {
                    name: 'unit',
                    type: 'string',
                    label: 'Unit',
                    default: '',
                    placeholder: 'e.g., tasks, pages'
                },
                {
                    name: 'color',
                    type: 'color',
                    label: 'Color',
                    default: ''
                },
                {
                    name: 'showPercentage',
                    type: 'boolean',
                    label: 'Show Percentage',
                    default: true
                },
                {
                    name: 'showValue',
                    type: 'boolean',
                    label: 'Show Value',
                    default: false
                },
                {
                    name: 'description',
                    type: 'string',
                    label: 'Description',
                    default: ''
                }
            ]
        };
    }
}
