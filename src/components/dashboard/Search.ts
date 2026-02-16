// Search Widget - 搜索组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

export class SearchComponent extends BaseComponent {
    type = 'search';
    name = 'Search';
    category = 'info';
    icon = 'search';
    description = 'Quick search box';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-search';

        // Search input
        const inputWrapper = document.createElement('div');
        inputWrapper.className = 'widget-search__wrapper';

        const icon = document.createElement('span');
        icon.className = 'widget-search__icon';
        icon.textContent = '🔍';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'widget-search__input';
        input.placeholder = props.placeholder || 'Search notes...';

        inputWrapper.appendChild(icon);
        inputWrapper.appendChild(input);

        // Handle search
        input.onkeydown = (e) => {
            if (e.key === 'Enter' && input.value.trim()) {
                this.performSearch(input.value.trim());
            }
        };

        container.appendChild(inputWrapper);

        // Quick actions (optional)
        if (props.showQuickActions) {
            const actions = document.createElement('div');
            actions.className = 'widget-search__actions';

            const newNote = document.createElement('button');
            newNote.className = 'widget-search__action';
            newNote.textContent = '+ New Note';
            newNote.onclick = () => this.createNewNote();

            actions.appendChild(newNote);
            container.appendChild(actions);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private performSearch(query: string): void {
        const app = (window as any).app;
        if (app?.internalPlugins?.plugins?.['global-search']) {
            const searchPlugin = app.internalPlugins.plugins['global-search'];
            if (searchPlugin?.instance) {
                searchPlugin.instance.openGlobalSearch(query);
            }
        }
    }

    private createNewNote(): void {
        const app = (window as any).app;
        if (app?.commands?.executeCommandById) {
            app.commands.executeCommandById('file-explorer:new-file');
        }
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'placeholder',
                    type: 'string',
                    label: 'Placeholder',
                    default: 'Search notes...'
                },
                {
                    name: 'showQuickActions',
                    type: 'boolean',
                    label: 'Show Quick Actions',
                    default: false
                }
            ]
        };
    }
}
