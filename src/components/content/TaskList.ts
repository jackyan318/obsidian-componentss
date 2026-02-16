import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class TaskListComponent extends BaseComponent {
    type = 'tasklist';
    name = 'Task List';
    category = 'content';
    icon = 'check-square';
    description = 'Interactive task list component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'comp-tasklist';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'comp-tasklist__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Parse tasks
        let tasks: Array<{
            id: string;
            text: string;
            completed: boolean;
            priority?: 'low' | 'medium' | 'high';
            dueDate?: string;
        }> = [];

        if (props.tasks) {
            try {
                tasks = typeof props.tasks === 'string' ? JSON.parse(props.tasks) : props.tasks;
            } catch (e) {
                console.warn('Failed to parse tasks:', e);
            }
        }

        if (tasks.length === 0) {
            tasks = [
                { id: '1', text: 'Sample task 1', completed: false, priority: 'medium' },
                { id: '2', text: 'Sample task 2', completed: true, priority: 'low' }
            ];
        }

        // Progress bar
        const completedCount = tasks.filter(t => t.completed).length;
        const progress = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

        const progressContainer = document.createElement('div');
        progressContainer.className = 'comp-tasklist__progress';

        const progressBar = document.createElement('div');
        progressBar.className = 'comp-tasklist__progress-bar';
        progressBar.style.width = `${progress}%`;

        const progressText = document.createElement('span');
        progressText.className = 'comp-tasklist__progress-text';
        progressText.textContent = `${completedCount}/${tasks.length}`;

        progressContainer.appendChild(progressBar);
        progressContainer.appendChild(progressText);
        container.appendChild(progressContainer);

        // Task list
        const list = document.createElement('ul');
        list.className = 'comp-tasklist__items';

        for (const task of tasks) {
            const item = document.createElement('li');
            item.className = 'comp-tasklist__item';
            if (task.completed) {
                item.classList.add('comp-tasklist__item--completed');
            }
            if (task.priority) {
                item.classList.add(`comp-tasklist__item--${task.priority}`);
            }

            // Checkbox
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'comp-tasklist__checkbox';
            checkbox.checked = task.completed;

            if (props.interactive !== false) {
                checkbox.onchange = () => {
                    task.completed = checkbox.checked;
                    item.classList.toggle('comp-tasklist__item--completed', task.completed);
                    this.updateProgress(container, tasks);
                };
            } else {
                checkbox.disabled = true;
            }

            item.appendChild(checkbox);

            // Task content
            const content = document.createElement('div');
            content.className = 'comp-tasklist__content';

            const text = document.createElement('span');
            text.className = 'comp-tasklist__text';
            text.textContent = task.text;
            content.appendChild(text);

            if (task.dueDate) {
                const dueDate = document.createElement('span');
                dueDate.className = 'comp-tasklist__due-date';
                dueDate.textContent = task.dueDate;
                content.appendChild(dueDate);
            }

            item.appendChild(content);

            // Priority indicator
            if (task.priority) {
                const priority = document.createElement('span');
                priority.className = `comp-tasklist__priority comp-tasklist__priority--${task.priority}`;
                priority.textContent = task.priority.charAt(0).toUpperCase();
                item.appendChild(priority);
            }

            list.appendChild(item);
        }

        container.appendChild(list);
        wrapper.appendChild(container);

        return wrapper;
    }

    private updateProgress(container: HTMLElement, tasks: any[]): void {
        const completedCount = tasks.filter(t => t.completed).length;
        const progress = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;

        const progressBar = container.querySelector('.comp-tasklist__progress-bar') as HTMLElement;
        const progressText = container.querySelector('.comp-tasklist__progress-text');

        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
        if (progressText) {
            progressText.textContent = `${completedCount}/${tasks.length}`;
        }
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: '',
                    placeholder: 'Task list title'
                },
                {
                    name: 'interactive',
                    type: 'boolean',
                    label: 'Interactive',
                    default: true
                },
                {
                    name: 'tasks',
                    type: 'code',
                    label: 'Tasks (JSON)',
                    default: JSON.stringify([
                        { id: '1', text: 'Complete project documentation', completed: false, priority: 'high' },
                        { id: '2', text: 'Review code changes', completed: true, priority: 'medium' },
                        { id: '3', text: 'Deploy to production', completed: false, priority: 'high', dueDate: '2024-12-31' }
                    ], null, 2),
                    placeholder: 'JSON array of tasks'
                }
            ]
        };
    }
}
