// Clock Widget - 时钟组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

export class ClockComponent extends BaseComponent {
    type = 'clock';
    name = 'Clock';
    category = 'basic';
    icon = 'clock';
    description = 'Display current time and date';
    private intervalId: ReturnType<typeof setInterval> | null = null;

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-clock';

        const timeDisplay = document.createElement('div');
        timeDisplay.className = 'widget-clock__time';

        const dateDisplay = document.createElement('div');
        dateDisplay.className = 'widget-clock__date';

        const secondsDisplay = props.showSeconds ?
            document.createElement('div') : null;
        if (secondsDisplay) {
            secondsDisplay.className = 'widget-clock__seconds';
        }

        container.appendChild(timeDisplay);
        if (props.showDate !== false) {
            container.appendChild(dateDisplay);
        }
        if (secondsDisplay) {
            container.appendChild(secondsDisplay);
        }

        // Update function
        const update = () => {
            const now = new Date();

            let hours = now.getHours();
            let minutes = now.getMinutes();
            let seconds = now.getSeconds();

            // 12-hour format
            if (props.format === '12h') {
                const ampm = hours >= 12 ? 'PM' : 'AM';
                hours = hours % 12;
                hours = hours ? hours : 12;

                timeDisplay.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

                if (props.showAmPm !== false) {
                    const ampmSpan = document.createElement('span');
                    ampmSpan.className = 'widget-clock__ampm';
                    ampmSpan.textContent = ampm;
                    timeDisplay.appendChild(ampmSpan);
                }
            } else {
                timeDisplay.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
            }

            if (secondsDisplay) {
                secondsDisplay.textContent = `:${String(seconds).padStart(2, '0')}`;
            }

            if (props.showDate !== false) {
                const dateFormat = props.dateFormat || 'long';
                if (dateFormat === 'long') {
                    dateDisplay.textContent = now.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    });
                } else if (dateFormat === 'short') {
                    dateDisplay.textContent = now.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    });
                } else {
                    dateDisplay.textContent = now.toLocaleDateString();
                }
            }
        };

        // Initial update
        update();

        // Start interval
        this.intervalId = setInterval(update, 1000);

        // Cleanup on unmount
        const observer = new MutationObserver((mutations) => {
            if (!document.body.contains(wrapper)) {
                if (this.intervalId) {
                    clearInterval(this.intervalId);
                    this.intervalId = null;
                }
                observer.disconnect();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });

        wrapper.appendChild(container);

        // Apply custom styles
        if (props.fontSize) {
            timeDisplay.style.fontSize = `${props.fontSize}px`;
        }
        if (props.fontFamily) {
            container.style.fontFamily = props.fontFamily;
        }

        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'format',
                    type: 'select',
                    label: 'Time Format',
                    default: '24h',
                    options: [
                        { label: '24 Hour', value: '24h' },
                        { label: '12 Hour', value: '12h' }
                    ]
                },
                {
                    name: 'showSeconds',
                    type: 'boolean',
                    label: 'Show Seconds',
                    default: false
                },
                {
                    name: 'showDate',
                    type: 'boolean',
                    label: 'Show Date',
                    default: true
                },
                {
                    name: 'dateFormat',
                    type: 'select',
                    label: 'Date Format',
                    default: 'long',
                    options: [
                        { label: 'Long (Monday, January 1, 2024)', value: 'long' },
                        { label: 'Short (Jan 1, 2024)', value: 'short' },
                        { label: 'Numeric', value: 'numeric' }
                    ]
                },
                {
                    name: 'showAmPm',
                    type: 'boolean',
                    label: 'Show AM/PM (12h only)',
                    default: true
                },
                {
                    name: 'fontSize',
                    type: 'number',
                    label: 'Font Size (px)',
                    default: 48
                }
            ]
        };
    }
}
