// Habit Tracker Widget - 习惯追踪组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';
import { Habit, HabitRecord, HabitStats } from '../../types/habits';

export class HabitTrackerComponent extends BaseComponent {
    type = 'habittracker';
    name = 'Habit Tracker';
    category = 'habits';
    icon = 'target';
    description = 'Daily habit tracking widget';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-habit-tracker';

        // Title
        const header = document.createElement('div');
        header.className = 'widget-habit-tracker__header';

        const title = document.createElement('h3');
        title.className = 'widget-habit-tracker__title';
        title.textContent = props.title || 'Today\'s Habits';
        header.appendChild(title);

        // Date
        const dateEl = document.createElement('span');
        dateEl.className = 'widget-habit-tracker__date';
        dateEl.textContent = new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        });
        header.appendChild(dateEl);

        container.appendChild(header);

        // Habits list
        const listContainer = document.createElement('div');
        listContainer.className = 'widget-habit-tracker__list';

        // Get habits from props or show sample
        const habits: Array<{
            habit: Habit;
            record?: HabitRecord;
            stats?: HabitStats;
        }> = props.habits || this.getSampleHabits();

        if (habits.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'widget-habit-tracker__empty';
            empty.textContent = 'No habits yet. Add your first habit!';
            listContainer.appendChild(empty);
        } else {
            for (const item of habits) {
                const habitEl = this.createHabitElement(item, props);
                listContainer.appendChild(habitEl);
            }
        }

        container.appendChild(listContainer);

        // Summary
        if (props.showSummary !== false && habits.length > 0) {
            const summary = this.createSummaryElement(habits);
            container.appendChild(summary);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private createHabitElement(
        item: { habit: Habit; record?: HabitRecord; stats?: HabitStats },
        props: ComponentProps
    ): HTMLElement {
        const { habit, record, stats } = item;

        const habitEl = document.createElement('div');
        habitEl.className = 'habit-item';
        if (record?.completed) {
            habitEl.classList.add('habit-item--completed');
        }

        // Icon
        const iconEl = document.createElement('div');
        iconEl.className = 'habit-item__icon';
        iconEl.style.backgroundColor = habit.color;
        iconEl.textContent = habit.icon;
        habitEl.appendChild(iconEl);

        // Content
        const content = document.createElement('div');
        content.className = 'habit-item__content';

        const name = document.createElement('span');
        name.className = 'habit-item__name';
        name.textContent = habit.name;
        content.appendChild(name);

        // Progress bar for non-binary habits
        if (habit.target > 1) {
            const progress = document.createElement('div');
            progress.className = 'habit-item__progress';

            const bar = document.createElement('div');
            bar.className = 'habit-item__progress-bar';
            const percentage = record ? (record.value / habit.target) * 100 : 0;
            bar.style.width = `${Math.min(100, percentage)}%`;
            bar.style.backgroundColor = habit.color;

            progress.appendChild(bar);
            content.appendChild(progress);

            const valueText = document.createElement('span');
            valueText.className = 'habit-item__value';
            valueText.textContent = `${record?.value || 0}/${habit.target} ${habit.unit || ''}`;
            content.appendChild(valueText);
        }

        // Streak
        if (props.showStreak !== false && stats && stats.currentStreak > 0) {
            const streak = document.createElement('span');
            streak.className = 'habit-item__streak';
            streak.innerHTML = `🔥 ${stats.currentStreak}`;
            content.appendChild(streak);
        }

        habitEl.appendChild(content);

        // Toggle button
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'habit-item__toggle';
        toggleBtn.textContent = record?.completed ? '✓' : '';
        toggleBtn.style.borderColor = habit.color;
        if (record?.completed) {
            toggleBtn.style.backgroundColor = habit.color;
        }

        // Click handler
        if (props.interactive !== false) {
            toggleBtn.onclick = (e) => {
                e.stopPropagation();
                // Toggle completion
                habitEl.classList.toggle('habit-item--completed');
                const isCompleted = habitEl.classList.contains('habit-item--completed');
                toggleBtn.textContent = isCompleted ? '✓' : '';
                toggleBtn.style.backgroundColor = isCompleted ? habit.color : '';

                // Emit event for parent to handle
                habitEl.dispatchEvent(new CustomEvent('habit-toggle', {
                    bubbles: true,
                    detail: { habitId: habit.id, completed: isCompleted }
                }));
            };
        }

        habitEl.appendChild(toggleBtn);

        return habitEl;
    }

    private createSummaryElement(
        habits: Array<{ habit: Habit; record?: HabitRecord; stats?: HabitStats }>
    ): HTMLElement {
        const summary = document.createElement('div');
        summary.className = 'widget-habit-tracker__summary';

        const completed = habits.filter(h => h.record?.completed).length;
        const total = habits.length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        // Progress ring
        const ring = document.createElement('div');
        ring.className = 'habit-summary-ring';

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 36 36');

        const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        bgCircle.setAttribute('cx', '18');
        bgCircle.setAttribute('cy', '18');
        bgCircle.setAttribute('r', '15.9');
        bgCircle.setAttribute('fill', 'none');
        bgCircle.setAttribute('stroke', 'var(--background-modifier-border)');
        bgCircle.setAttribute('stroke-width', '3');

        const progressCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        progressCircle.setAttribute('cx', '18');
        progressCircle.setAttribute('cy', '18');
        progressCircle.setAttribute('r', '15.9');
        progressCircle.setAttribute('fill', 'none');
        progressCircle.setAttribute('stroke', 'var(--interactive-accent)');
        progressCircle.setAttribute('stroke-width', '3');
        progressCircle.setAttribute('stroke-linecap', 'round');
        progressCircle.setAttribute('stroke-dasharray', `${percentage} 100`);
        progressCircle.setAttribute('transform', 'rotate(-90 18 18)');

        svg.appendChild(bgCircle);
        svg.appendChild(progressCircle);

        const percentText = document.createElement('span');
        percentText.className = 'habit-summary-percent';
        percentText.textContent = `${percentage}%`;

        ring.appendChild(svg);
        ring.appendChild(percentText);
        summary.appendChild(ring);

        // Text
        const text = document.createElement('div');
        text.className = 'habit-summary-text';

        const count = document.createElement('span');
        count.className = 'habit-summary-count';
        count.textContent = `${completed}/${total}`;
        text.appendChild(count);

        const label = document.createElement('span');
        label.className = 'habit-summary-label';
        label.textContent = 'completed today';
        text.appendChild(label);

        summary.appendChild(text);

        return summary;
    }

    private getSampleHabits(): Array<{
        habit: Habit;
        record?: HabitRecord;
        stats?: HabitStats;
    }> {
        return [
            {
                habit: {
                    id: 'sample_1',
                    name: 'Exercise',
                    icon: '🏃',
                    color: '#10B981',
                    frequency: 'daily',
                    target: 1,
                    startDate: '2024-01-01',
                    archived: false,
                    order: 0,
                    createdAt: new Date().toISOString()
                },
                record: {
                    id: 'r1',
                    habitId: 'sample_1',
                    date: new Date().toISOString().split('T')[0],
                    value: 1,
                    completed: true,
                    timestamp: new Date().toISOString()
                },
                stats: { habitId: 'sample_1', currentStreak: 7, longestStreak: 14, totalCompleted: 45, totalDays: 50, completionRate: 90 }
            },
            {
                habit: {
                    id: 'sample_2',
                    name: 'Read 20 pages',
                    icon: '📚',
                    color: '#3B82F6',
                    frequency: 'daily',
                    target: 20,
                    unit: 'pages',
                    startDate: '2024-01-01',
                    archived: false,
                    order: 1,
                    createdAt: new Date().toISOString()
                },
                record: {
                    id: 'r2',
                    habitId: 'sample_2',
                    date: new Date().toISOString().split('T')[0],
                    value: 15,
                    completed: false,
                    timestamp: new Date().toISOString()
                },
                stats: { habitId: 'sample_2', currentStreak: 3, longestStreak: 10, totalCompleted: 30, totalDays: 50, completionRate: 60 }
            },
            {
                habit: {
                    id: 'sample_3',
                    name: 'Meditate',
                    icon: '🧘',
                    color: '#8B5CF6',
                    frequency: 'daily',
                    target: 1,
                    startDate: '2024-01-01',
                    archived: false,
                    order: 2,
                    createdAt: new Date().toISOString()
                },
                stats: { habitId: 'sample_3', currentStreak: 0, longestStreak: 5, totalCompleted: 20, totalDays: 50, completionRate: 40 }
            }
        ];
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Today\'s Habits'
                },
                {
                    name: 'showStreak',
                    type: 'boolean',
                    label: 'Show Streak',
                    default: true
                },
                {
                    name: 'showSummary',
                    type: 'boolean',
                    label: 'Show Summary',
                    default: true
                },
                {
                    name: 'compact',
                    type: 'boolean',
                    label: 'Compact Mode',
                    default: false
                }
            ]
        };
    }
}
