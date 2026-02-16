// Quick Links Widget - 快捷入口组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';
import { App } from 'obsidian';

export interface QuickLink {
    name: string;
    path: string;
    icon?: string;
    color?: string;
}

export class QuickLinksComponent extends BaseComponent {
    type = 'quicklinks';
    name = 'Quick Links';
    category = 'links';
    icon = 'link';
    description = 'Quick navigation links';
    private app: App | null = null;

    setApp(app: App): void {
        this.app = app;
    }

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-quicklinks';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-quicklinks__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Links container
        const linksContainer = document.createElement('div');
        linksContainer.className = 'widget-quicklinks__grid';

        const layout = props.layout || 'grid'; // 'grid' | 'list'
        linksContainer.classList.add(`widget-quicklinks__grid--${layout}`);

        // Get links
        const links: QuickLink[] = props.links || [
            { name: 'Daily Note', path: '日记/{{date}}.md', icon: '📅' },
            { name: 'Projects', path: 'Projects/', icon: '📁' },
            { name: 'Tasks', path: 'TODO.md', icon: '✅' },
            { name: 'Inbox', path: 'Inbox.md', icon: '📥' }
        ];

        for (const link of links) {
            const linkEl = this.createLinkElement(link, props);
            linksContainer.appendChild(linkEl);
        }

        container.appendChild(linksContainer);
        wrapper.appendChild(container);

        return wrapper;
    }

    private createLinkElement(link: QuickLink, props: ComponentProps): HTMLElement {
        const linkEl = document.createElement('div');
        linkEl.className = 'quicklink-item';

        if (link.color) {
            linkEl.style.setProperty('--link-color', link.color);
        }

        // Icon
        if (link.icon) {
            const icon = document.createElement('span');
            icon.className = 'quicklink-item__icon';
            icon.textContent = link.icon;
            linkEl.appendChild(icon);
        }

        // Name
        const name = document.createElement('span');
        name.className = 'quicklink-item__name';
        name.textContent = link.name;
        linkEl.appendChild(name);

        // Click handler
        linkEl.onclick = () => {
            this.navigateToLink(link.path);
        };

        return linkEl;
    }

    private navigateToLink(path: string): void {
        // Replace template variables
        const today = new Date();
        const processedPath = path
            .replace('{{date}}', today.toISOString().split('T')[0])
            .replace('{{year}}', String(today.getFullYear()))
            .replace('{{month}}', String(today.getMonth() + 1).padStart(2, '0'))
            .replace('{{day}}', String(today.getDate()).padStart(2, '0'));

        // Navigate using Obsidian API
        if (this.app) {
            this.app.workspace.openLinkText(processedPath, '', false);
        } else {
            // Fallback - try to use global app instance
            const app = (window as any).app;
            if (app?.workspace) {
                app.workspace.openLinkText(processedPath, '', false);
            }
        }
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Quick Links',
                    placeholder: 'Widget title'
                },
                {
                    name: 'layout',
                    type: 'select',
                    label: 'Layout',
                    default: 'grid',
                    options: [
                        { label: 'Grid', value: 'grid' },
                        { label: 'List', value: 'list' }
                    ]
                },
                {
                    name: 'links',
                    type: 'code',
                    label: 'Links (JSON)',
                    default: JSON.stringify([
                        { name: 'Daily Note', path: '日记/{{date}}.md', icon: '📅' },
                        { name: 'Projects', path: 'Projects/', icon: '📁' },
                        { name: 'Tasks', path: 'TODO.md', icon: '✅' }
                    ], null, 2),
                    placeholder: '[{"name": "...", "path": "...", "icon": "..."}]'
                }
            ]
        };
    }
}
