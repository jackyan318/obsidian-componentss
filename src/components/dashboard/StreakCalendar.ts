// Streak Calendar Widget - 习惯热力图组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

interface StreakDay {
    date: string;
    completed: boolean;
    value: number;
}

export class StreakCalendarComponent extends BaseComponent {
    type = 'streak';
    name = 'Streak Calendar';
    category = 'habits';
    icon = 'flame';
    description = 'Habit streak heatmap calendar';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-streak-calendar';

        // Header
        const header = document.createElement('div');
        header.className = 'widget-streak-calendar__header';

        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-streak-calendar__title';
            title.textContent = props.title;
            header.appendChild(title);
        }

        // Month navigation
        const nav = document.createElement('div');
        nav.className = 'widget-streak-calendar__nav';

        let currentDate = new Date();
        let displayYear = currentDate.getFullYear();
        let displayMonth = currentDate.getMonth();

        const prevBtn = document.createElement('button');
        prevBtn.className = 'streak-nav-btn';
        prevBtn.textContent = '◀';
        prevBtn.onclick = () => {
            displayMonth--;
            if (displayMonth < 0) {
                displayMonth = 11;
                displayYear--;
            }
            this.renderMonth(container, displayYear, displayMonth, props);
        };

        const monthLabel = document.createElement('span');
        monthLabel.className = 'streak-month-label';
        monthLabel.textContent = this.formatMonth(displayYear, displayMonth);

        const nextBtn = document.createElement('button');
        nextBtn.className = 'streak-nav-btn';
        nextBtn.textContent = '▶';
        nextBtn.onclick = () => {
            displayMonth++;
            if (displayMonth > 11) {
                displayMonth = 0;
                displayYear++;
            }
            this.renderMonth(container, displayYear, displayMonth, props);
        };

        nav.appendChild(prevBtn);
        nav.appendChild(monthLabel);
        nav.appendChild(nextBtn);
        header.appendChild(nav);

        container.appendChild(header);

        // Calendar grid
        this.renderMonth(container, displayYear, displayMonth, props);

        // Legend
        if (props.showLegend !== false) {
            const legend = this.createLegend();
            container.appendChild(legend);
        }

        // Stats summary
        if (props.showStats !== false) {
            const stats = this.createStats(props);
            container.appendChild(stats);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private renderMonth(
        container: HTMLElement,
        year: number,
        month: number,
        props: ComponentProps
    ): void {
        // Remove existing calendar
        const existing = container.querySelector('.widget-streak-calendar__grid');
        if (existing) existing.remove();

        // Update month label
        const label = container.querySelector('.streak-month-label');
        if (label) label.textContent = this.formatMonth(year, month);

        const grid = document.createElement('div');
        grid.className = 'widget-streak-calendar__grid';

        // Weekday headers
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        for (const day of weekdays) {
            const dayHeader = document.createElement('div');
            dayHeader.className = 'streak-weekday';
            dayHeader.textContent = day;
            grid.appendChild(dayHeader);
        }

        // Get streak data
        const streakData = this.getStreakData(year, month, props);

        // First day of month
        const firstDay = new Date(year, month, 1);
        const startingDay = firstDay.getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // Empty cells before first day
        for (let i = 0; i < startingDay; i++) {
            const empty = document.createElement('div');
            empty.className = 'streak-day streak-day--empty';
            grid.appendChild(empty);
        }

        // Days
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayData = streakData[dateStr];

            const dayEl = document.createElement('div');
            dayEl.className = 'streak-day';

            // Intensity level (0-4)
            const level = this.getIntensityLevel(dayData, props);
            dayEl.classList.add(`streak-day--level-${level}`);

            // Day number
            const dayNum = document.createElement('span');
            dayNum.className = 'streak-day__num';
            dayNum.textContent = String(day);
            dayEl.appendChild(dayNum);

            // Tooltip
            if (dayData) {
                dayEl.title = `${dateStr}: ${dayData.value || 0}/${props.target || 1}`;
            }

            grid.appendChild(dayEl);
        }

        container.appendChild(grid);
    }

    private getIntensityLevel(dayData: StreakDay | undefined, props: ComponentProps): number {
        if (!dayData || !dayData.completed) return 0;
        if (!dayData.value || dayData.value === 0) return 0;

        const target = props.target || 1;
        const ratio = dayData.value / target;

        if (ratio >= 1) return 4;
        if (ratio >= 0.75) return 3;
        if (ratio >= 0.5) return 2;
        if (ratio >= 0.25) return 1;
        return 1;
    }

    private getStreakData(year: number, month: number, props: ComponentProps): Record<string, StreakDay> {
        // Use provided data or generate sample
        if (props.streakData) {
            return props.streakData;
        }

        // Generate sample data
        const data: Record<string, StreakDay> = {};
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            // Don't generate for future dates
            if (date > today) continue;

            // Random completion with higher probability for recent days
            const daysAgo = Math.floor((today.getTime() - date.getTime()) / 86400000);
            const probability = Math.max(0.4, 0.9 - daysAgo * 0.02);
            const completed = Math.random() < probability;

            data[dateStr] = {
                date: dateStr,
                completed,
                value: completed ? (props.target || 1) : 0
            };
        }

        return data;
    }

    private createLegend(): HTMLElement {
        const legend = document.createElement('div');
        legend.className = 'widget-streak-calendar__legend';

        const levels = ['Less', '1', '2', '3', '4', 'More'];
        for (let i = 0; i < 5; i++) {
            const item = document.createElement('div');
            item.className = `streak-legend-item streak-day--level-${i}`;
            if (i === 0) item.textContent = levels[0];
            else if (i === 4) item.textContent = levels[5];
            legend.appendChild(item);
        }

        return legend;
    }

    private createStats(props: ComponentProps): HTMLElement {
        const stats = document.createElement('div');
        stats.className = 'widget-streak-calendar__stats';

        // Calculate stats from data
        const streakData = props.streakData || {};
        const values = Object.values(streakData);

        const completed = values.filter((d: StreakDay) => d.completed).length;
        const total = values.length;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

        // Current streak
        let currentStreak = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            if (streakData[dateStr]?.completed) {
                currentStreak++;
            } else {
                break;
            }
        }

        const statItems = [
            { label: 'Current Streak', value: `${currentStreak} days`, icon: '🔥' },
            { label: 'Completion', value: `${rate}%`, icon: '📊' },
            { label: 'Total Days', value: String(completed), icon: '✅' }
        ];

        for (const item of statItems) {
            const stat = document.createElement('div');
            stat.className = 'streak-stat';
            stat.innerHTML = `
                <span class="streak-stat__icon">${item.icon}</span>
                <span class="streak-stat__value">${item.value}</span>
                <span class="streak-stat__label">${item.label}</span>
            `;
            stats.appendChild(stat);
        }

        return stats;
    }

    private formatMonth(year: number, month: number): string {
        const months = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
        return `${months[month]} ${year}`;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Habit Streak'
                },
                {
                    name: 'target',
                    type: 'number',
                    label: 'Daily Target',
                    default: 1
                },
                {
                    name: 'showLegend',
                    type: 'boolean',
                    label: 'Show Legend',
                    default: true
                },
                {
                    name: 'showStats',
                    type: 'boolean',
                    label: 'Show Statistics',
                    default: true
                }
            ]
        };
    }
}
