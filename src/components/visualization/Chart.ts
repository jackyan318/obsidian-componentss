import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class ChartComponent extends BaseComponent {
    type = 'chart';
    name = 'Chart';
    category = 'visualization';
    icon = 'bar-chart';
    description = 'Data visualization chart';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'comp-chart';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'comp-chart__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Parse data
        let data: { labels: string[]; values: number[]; colors?: string[] } = { labels: [], values: [] };
        if (props.data) {
            try {
                data = typeof props.data === 'string' ? JSON.parse(props.data) : props.data;
            } catch (e) {
                console.warn('Failed to parse chart data:', e);
            }
        }

        if (data.labels.length === 0 || data.values.length === 0) {
            data = {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                values: [65, 59, 80, 81, 56],
                colors: ['#7C3AED', '#3B82F6', '#10B981', '#F59E0B', '#EF4444']
            };
        }

        const chartType = props.chartType || 'bar';

        if (chartType === 'bar') {
            this.renderBarChart(container, data, props);
        } else if (chartType === 'line') {
            this.renderLineChart(container, data, props);
        } else if (chartType === 'pie') {
            this.renderPieChart(container, data, props);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private renderBarChart(
        container: HTMLElement,
        data: { labels: string[]; values: number[]; colors?: string[] },
        props: ComponentProps
    ): void {
        const maxValue = Math.max(...data.values);
        const colors = data.colors || this.getDefaultColors(data.values.length);

        const chartArea = document.createElement('div');
        chartArea.className = 'comp-chart__area comp-chart__area--bar';

        // Y-axis labels
        const yAxis = document.createElement('div');
        yAxis.className = 'comp-chart__y-axis';
        for (let i = 4; i >= 0; i--) {
            const label = document.createElement('span');
            label.textContent = Math.round((maxValue / 4) * i).toString();
            yAxis.appendChild(label);
        }
        chartArea.appendChild(yAxis);

        // Bars
        const barsContainer = document.createElement('div');
        barsContainer.className = 'comp-chart__bars';

        for (let i = 0; i < data.values.length; i++) {
            const barWrapper = document.createElement('div');
            barWrapper.className = 'comp-chart__bar-wrapper';

            const bar = document.createElement('div');
            bar.className = 'comp-chart__bar';
            const height = (data.values[i] / maxValue) * 100;
            bar.style.height = `${height}%`;
            bar.style.backgroundColor = colors[i % colors.length];
            bar.title = `${data.labels[i]}: ${data.values[i]}`;

            const label = document.createElement('span');
            label.className = 'comp-chart__label';
            label.textContent = data.labels[i];

            barWrapper.appendChild(bar);
            barWrapper.appendChild(label);
            barsContainer.appendChild(barWrapper);
        }

        chartArea.appendChild(barsContainer);
        container.appendChild(chartArea);
    }

    private renderLineChart(
        container: HTMLElement,
        data: { labels: string[]; values: number[]; colors?: string[] },
        props: ComponentProps
    ): void {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'comp-chart__svg');
        svg.setAttribute('viewBox', '0 0 400 200');

        const maxValue = Math.max(...data.values);
        const minValue = Math.min(...data.values);
        const range = maxValue - minValue || 1;

        const width = 400;
        const height = 180;
        const padding = 20;

        // Calculate points
        const points: string[] = [];
        const stepX = (width - padding * 2) / (data.values.length - 1 || 1);

        for (let i = 0; i < data.values.length; i++) {
            const x = padding + i * stepX;
            const y = height - padding - ((data.values[i] - minValue) / range) * (height - padding * 2);
            points.push(`${x},${y}`);
        }

        // Draw line
        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', points.join(' '));
        polyline.setAttribute('fill', 'none');
        polyline.setAttribute('stroke', props.lineColor || '#7C3AED');
        polyline.setAttribute('stroke-width', '2');
        svg.appendChild(polyline);

        // Draw points
        for (let i = 0; i < points.length; i++) {
            const [x, y] = points[i].split(',');
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', props.lineColor || '#7C3AED');
            svg.appendChild(circle);
        }

        container.appendChild(svg);

        // Labels
        const labels = document.createElement('div');
        labels.className = 'comp-chart__labels';
        for (const label of data.labels) {
            const span = document.createElement('span');
            span.textContent = label;
            labels.appendChild(span);
        }
        container.appendChild(labels);
    }

    private renderPieChart(
        container: HTMLElement,
        data: { labels: string[]; values: number[]; colors?: string[] },
        props: ComponentProps
    ): void {
        const total = data.values.reduce((a, b) => a + b, 0);
        const colors = data.colors || this.getDefaultColors(data.values.length);

        const pieContainer = document.createElement('div');
        pieContainer.className = 'comp-chart__pie-container';

        // SVG Pie
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'comp-chart__pie');
        svg.setAttribute('viewBox', '0 0 100 100');

        let currentAngle = -90;

        for (let i = 0; i < data.values.length; i++) {
            const percentage = (data.values[i] / total) * 100;
            const angle = (percentage / 100) * 360;

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const x1 = 50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
            const y1 = 50 + 40 * Math.sin((currentAngle * Math.PI) / 180);
            const x2 = 50 + 40 * Math.cos(((currentAngle + angle) * Math.PI) / 180);
            const y2 = 50 + 40 * Math.sin(((currentAngle + angle) * Math.PI) / 180);

            const largeArc = angle > 180 ? 1 : 0;

            const d = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`;
            path.setAttribute('d', d);
            path.setAttribute('fill', colors[i % colors.length]);

            svg.appendChild(path);
            currentAngle += angle;
        }

        pieContainer.appendChild(svg);

        // Legend
        const legend = document.createElement('div');
        legend.className = 'comp-chart__legend';

        for (let i = 0; i < data.labels.length; i++) {
            const item = document.createElement('div');
            item.className = 'comp-chart__legend-item';

            const color = document.createElement('span');
            color.className = 'comp-chart__legend-color';
            color.style.backgroundColor = colors[i % colors.length];

            const text = document.createElement('span');
            text.textContent = `${data.labels[i]} (${data.values[i]})`;

            item.appendChild(color);
            item.appendChild(text);
            legend.appendChild(item);
        }

        pieContainer.appendChild(legend);
        container.appendChild(pieContainer);
    }

    private getDefaultColors(count: number): string[] {
        const defaultColors = ['#7C3AED', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1', '#14B8A6'];
        const result: string[] = [];
        for (let i = 0; i < count; i++) {
            result.push(defaultColors[i % defaultColors.length]);
        }
        return result;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: '',
                    placeholder: 'Chart title'
                },
                {
                    name: 'chartType',
                    type: 'select',
                    label: 'Chart Type',
                    default: 'bar',
                    options: [
                        { label: 'Bar Chart', value: 'bar' },
                        { label: 'Line Chart', value: 'line' },
                        { label: 'Pie Chart', value: 'pie' }
                    ]
                },
                {
                    name: 'data',
                    type: 'code',
                    label: 'Data (JSON)',
                    default: JSON.stringify({
                        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
                        values: [100, 150, 200, 180]
                    }, null, 2),
                    placeholder: '{"labels": [...], "values": [...]}'
                },
                {
                    name: 'lineColor',
                    type: 'color',
                    label: 'Line Color',
                    default: '#7C3AED'
                }
            ]
        };
    }
}
