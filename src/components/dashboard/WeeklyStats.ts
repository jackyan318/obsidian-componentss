// Weekly Stats Widget - 周统计组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

interface DayStats {
    day: string;
    completed: number;
    total: number;
    percentage: number;
}

export class WeeklyStatsComponent extends BaseComponent {
    type = 'weeklystats';
    name = 'Weekly Stats';
    category = 'habits';
    icon = 'bar-chart-2';
    description = 'Weekly habit statistics';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-weekly-stats';

        // Header
        const header = document.createElement('div');
        header.className = 'widget-weekly-stats__header';

        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-weekly-stats__title';
            title.textContent = props.title;
            header.appendChild(title);
        }

        // Week range
        const weekRange = document.createElement('span');
        weekRange.className = 'widget-weekly-stats__range';
        weekRange.textContent = this.getWeekRange();
        header.appendChild(weekRange);

        container.appendChild(header);

        // Get stats data
        const stats: DayStats[] = props.stats || this.getSampleStats();

        // Chart container
        const chartContainer = document.createElement('div');
        chartContainer.className = 'widget-weekly-stats__chart';

        // Y-axis labels
        const yAxis = document.createElement('div');
        yAxis.className = 'weekly-stats__y-axis';
        for (let i = 100; i >= 0; i -= 25) {
            const label = document.createElement('span');
            label.textContent = `${i}%`;
            yAxis.appendChild(label);
        }
        chartContainer.appendChild(yAxis);

        // Bars container
        const barsContainer = document.createElement('div');
        barsContainer.className = 'weekly-stats__bars';

        for (const dayStats of stats) {
            const barGroup = document.createElement('div');
            barGroup.className = 'weekly-stats__bar-group';

            // Bar
            const bar = document.createElement('div');
            bar.className = 'weekly-stats__bar';

            const fill = document.createElement('div');
            fill.className = 'weekly-stats__bar-fill';
            fill.style.height = `${dayStats.percentage}%`;

            // Color based on percentage
            fill.style.backgroundColor = this.getBarColor(dayStats.percentage, props);

            bar.appendChild(fill);
            barGroup.appendChild(bar);

            // Day label
            const dayLabel = document.createElement('span');
            dayLabel.className = 'weekly-stats__day-label';
            dayLabel.textContent = dayStats.day;
            barGroup.appendChild(dayLabel);

            // Tooltip
            bar.title = `${dayStats.day}: ${dayStats.completed}/${dayStats.total} (${dayStats.percentage}%)`;

            barsContainer.appendChild(barGroup);
        }

        chartContainer.appendChild(barsContainer);
        container.appendChild(chartContainer);

        // Summary
        const summary = document.createElement('div');
        summary.className = 'widget-weekly-stats__summary';

        const totalCompleted = stats.reduce((sum, d) => sum + d.completed, 0);
        const totalPossible = stats.reduce((sum, d) => sum + d.total, 0);
        const avgRate = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

        const summaryItems = [
            { label: 'Completed', value: String(totalCompleted), color: '#10B981' },
            { label: 'Total', value: String(totalPossible), color: '#3B82F6' },
            { label: 'Average', value: `${avgRate}%`, color: '#7C3AED' }
        ];

        for (const item of summaryItems) {
            const stat = document.createElement('div');
            stat.className = 'weekly-stats__summary-item';
            stat.innerHTML = `
                <span class="summary-value" style="color: ${item.color}">${item.value}</span>
                <span class="summary-label">${item.label}</span>
            `;
            summary.appendChild(stat);
        }

        container.appendChild(summary);

        // Trend indicator
        if (props.showTrend !== false) {
            const trend = this.calculateTrend(stats);
            const trendEl = document.createElement('div');
            trendEl.className = `widget-weekly-stats__trend trend--${trend.direction}`;
            trendEl.innerHTML = `
                <span class="trend-icon">${trend.direction === 'up' ? '📈' : trend.direction === 'down' ? '📉' : '➡️'}</span>
                <span class="trend-text">${trend.text}</span>
            `;
            container.appendChild(trendEl);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private getBarColor(percentage: number, props: ComponentProps): string {
        if (props.color) return props.color;

        if (percentage >= 80) return '#10B981';
        if (percentage >= 60) return '#3B82F6';
        if (percentage >= 40) return '#F59E0B';
        return '#EF4444';
    }

    private getSampleStats(): DayStats[] {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return days.map(day => {
            const completed = Math.floor(Math.random() * 5);
            const total = 5;
            return {
                day,
                completed,
                total,
                percentage: Math.round((completed / total) * 100)
            };
        });
    }

    private getWeekRange(): string {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        const format = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return `${format(startOfWeek)} - ${format(endOfWeek)}`;
    }

    private calculateTrend(stats: DayStats[]): { direction: 'up' | 'down' | 'stable'; text: string } {
        if (stats.length < 2) {
            return { direction: 'stable', text: 'Not enough data' };
        }

        const firstHalf = stats.slice(0, Math.floor(stats.length / 2));
        const secondHalf = stats.slice(Math.floor(stats.length / 2));

        const firstAvg = firstHalf.reduce((sum, d) => sum + d.percentage, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, d) => sum + d.percentage, 0) / secondHalf.length;

        const diff = secondAvg - firstAvg;

        if (diff > 10) {
            return { direction: 'up', text: `+${Math.round(diff)}% this half` };
        } else if (diff < -10) {
            return { direction: 'down', text: `${Math.round(diff)}% this half` };
        } else {
            return { direction: 'stable', text: 'Consistent performance' };
        }
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Weekly Stats'
                },
                {
                    name: 'color',
                    type: 'color',
                    label: 'Bar Color (auto if empty)',
                    default: ''
                },
                {
                    name: 'showTrend',
                    type: 'boolean',
                    label: 'Show Trend',
                    default: true
                }
            ]
        };
    }
}
