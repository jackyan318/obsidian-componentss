import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class CalendarComponent extends BaseComponent {
    type = 'calendar';
    name = 'Calendar';
    category = 'content';
    icon = 'calendar';
    description = 'Interactive calendar component';

    private currentDate: Date;

    constructor() {
        super();
        this.currentDate = new Date();
    }

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const calendar = document.createElement('div');
        calendar.className = 'comp-calendar';

        // Parse events if provided
        let events: Array<{ date: string; title: string; color?: string }> = [];
        if (props.events) {
            try {
                events = typeof props.events === 'string' ? JSON.parse(props.events) : props.events;
            } catch (e) {
                console.warn('Failed to parse calendar events:', e);
            }
        }

        // Header
        const header = document.createElement('div');
        header.className = 'comp-calendar__header';

        const prevBtn = document.createElement('button');
        prevBtn.className = 'comp-calendar__nav';
        prevBtn.innerHTML = '&lt;';
        prevBtn.onclick = () => this.navigate(wrapper, -1, props);

        const monthYear = document.createElement('div');
        monthYear.className = 'comp-calendar__month-year';
        monthYear.textContent = this.formatMonthYear(this.currentDate);

        const nextBtn = document.createElement('button');
        nextBtn.className = 'comp-calendar__nav';
        nextBtn.innerHTML = '&gt;';
        nextBtn.onclick = () => this.navigate(wrapper, 1, props);

        header.appendChild(prevBtn);
        header.appendChild(monthYear);
        header.appendChild(nextBtn);
        calendar.appendChild(header);

        // Days header
        const daysHeader = document.createElement('div');
        daysHeader.className = 'comp-calendar__days-header';
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        for (const day of dayNames) {
            const dayEl = document.createElement('div');
            dayEl.className = 'comp-calendar__day-name';
            dayEl.textContent = day;
            daysHeader.appendChild(dayEl);
        }
        calendar.appendChild(daysHeader);

        // Days grid
        const daysGrid = document.createElement('div');
        daysGrid.className = 'comp-calendar__days-grid';
        this.renderDays(daysGrid, this.currentDate, events, props);
        calendar.appendChild(daysGrid);

        wrapper.appendChild(calendar);
        wrapper.setAttribute('data-month', String(this.currentDate.getMonth()));
        wrapper.setAttribute('data-year', String(this.currentDate.getFullYear()));

        return wrapper;
    }

    private renderDays(
        container: HTMLElement,
        date: Date,
        events: Array<{ date: string; title: string; color?: string }>,
        props: ComponentProps
    ): void {
        container.innerHTML = '';

        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startPadding = firstDay.getDay();
        const totalDays = lastDay.getDate();

        const today = new Date();
        const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

        // Empty cells for padding
        for (let i = 0; i < startPadding; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.className = 'comp-calendar__day comp-calendar__day--empty';
            container.appendChild(emptyDay);
        }

        // Days of month
        for (let day = 1; day <= totalDays; day++) {
            const dayEl = document.createElement('div');
            dayEl.className = 'comp-calendar__day';
            dayEl.textContent = String(day);

            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            // Check if today
            if (isCurrentMonth && day === today.getDate()) {
                dayEl.classList.add('comp-calendar__day--today');
            }

            // Check for events
            const dayEvents = events.filter(e => e.date === dateStr);
            if (dayEvents.length > 0) {
                dayEl.classList.add('comp-calendar__day--has-event');

                const eventDots = document.createElement('div');
                eventDots.className = 'comp-calendar__event-dots';

                for (const event of dayEvents.slice(0, 3)) {
                    const dot = document.createElement('span');
                    dot.className = 'comp-calendar__event-dot';
                    if (event.color) {
                        dot.style.backgroundColor = event.color;
                    }
                    eventDots.appendChild(dot);
                }

                dayEl.appendChild(eventDots);

                // Tooltip on hover
                dayEl.title = dayEvents.map(e => e.title).join('\n');
            }

            container.appendChild(dayEl);
        }
    }

    private navigate(wrapper: HTMLElement, direction: number, props: ComponentProps): void {
        this.currentDate.setMonth(this.currentDate.getMonth() + direction);

        const calendar = wrapper.querySelector('.comp-calendar');
        const monthYear = wrapper.querySelector('.comp-calendar__month-year');
        const daysGrid = wrapper.querySelector('.comp-calendar__days-grid');

        if (monthYear) {
            monthYear.textContent = this.formatMonthYear(this.currentDate);
        }

        if (daysGrid) {
            let events: Array<{ date: string; title: string; color?: string }> = [];
            if (props.events) {
                try {
                    events = typeof props.events === 'string' ? JSON.parse(props.events) : props.events;
                } catch (e) {}
            }
            this.renderDays(daysGrid as HTMLElement, this.currentDate, events, props);
        }
    }

    private formatMonthYear(date: Date): string {
        return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'events',
                    type: 'code',
                    label: 'Events (JSON)',
                    default: '[]',
                    placeholder: '[{"date": "2024-01-15", "title": "Event", "color": "#4CAF50"}]'
                }
            ]
        };
    }
}
