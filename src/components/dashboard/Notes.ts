// Notes Widget - 笔记预览组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

export class NotesComponent extends BaseComponent {
    type = 'notes';
    name = 'Notes Preview';
    category = 'info';
    icon = 'file-text';
    description = 'Preview a note';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-notes';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-notes__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Note content
        const content = document.createElement('div');
        content.className = 'widget-notes__content';

        if (props.content) {
            content.innerHTML = props.content;
        } else if (props.notePath) {
            // Load note content
            this.loadNoteContent(props.notePath, content);
        } else {
            content.innerHTML = `
                <div class="widget-notes__placeholder">
                    <span>📝</span>
                    <span>Configure note path in widget settings</span>
                </div>
            `;
        }

        container.appendChild(content);

        // Click to open
        if (props.notePath) {
            container.style.cursor = 'pointer';
            container.onclick = () => this.openNote(props.notePath);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private loadNoteContent(path: string, container: HTMLElement): void {
        const app = (window as any).app;
        if (!app?.vault) {
            container.textContent = 'Unable to load note';
            return;
        }

        const file = app.vault.getAbstractFileByPath(path);
        if (!file) {
            container.innerHTML = `<div class="widget-notes__error">Note not found: ${path}</div>`;
            return;
        }

        app.vault.cachedRead(file).then((content: string) => {
            // Get first few lines
            const lines = content.split('\n').slice(0, 20);
            container.innerHTML = this.renderMarkdown(lines.join('\n'));
        }).catch(() => {
            container.textContent = 'Failed to load note';
        });
    }

    private renderMarkdown(content: string): string {
        // Simple markdown rendering
        return content
            .replace(/^### (.*$)/gm, '<h3>$1</h3>')
            .replace(/^## (.*$)/gm, '<h2>$1</h2>')
            .replace(/^# (.*$)/gm, '<h1>$1</h1>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/^- (.*$)/gm, '<li>$1</li>')
            .replace(/\n/g, '<br>');
    }

    private openNote(path: string): void {
        const app = (window as any).app;
        if (app?.workspace) {
            app.workspace.openLinkText(path, '', false);
        }
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: ''
                },
                {
                    name: 'notePath',
                    type: 'string',
                    label: 'Note Path',
                    default: '',
                    placeholder: 'e.g., Daily/2024-01-15.md'
                },
                {
                    name: 'content',
                    type: 'code',
                    label: 'Content (HTML)',
                    default: '',
                    placeholder: 'Or enter content directly'
                }
            ]
        };
    }
}
