// Recent Files Widget - 最近文件组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';
import { App, TFile, MetadataCache, Vault, Workspace } from 'obsidian';

export class RecentFilesComponent extends BaseComponent {
    type = 'recent';
    name = 'Recent Files';
    category = 'links';
    icon = 'history';
    description = 'Recently opened files';
    private app: App | null = null;

    setApp(app: App): void {
        this.app = app;
    }

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-recent-files';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'widget-recent-files__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Files list
        const listContainer = document.createElement('div');
        listContainer.className = 'widget-recent-files__list';

        const files = this.getRecentFiles(props.limit || 10);

        if (files.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'widget-recent-files__empty';
            empty.textContent = 'No recent files';
            listContainer.appendChild(empty);
        } else {
            for (const file of files) {
                const fileEl = this.createFileElement(file, props);
                listContainer.appendChild(fileEl);
            }
        }

        container.appendChild(listContainer);
        wrapper.appendChild(container);

        return wrapper;
    }

    private getRecentFiles(limit: number): TFile[] {
        if (!this.app) {
            // Try to get app from global
            this.app = (window as any).app;
        }

        if (!this.app?.workspace) {
            return [];
        }

        // Get lastOpenFiles from workspace
        const workspace = this.app.workspace as any;
        const lastOpenFiles: string[] = workspace.lastOpenFiles || [];

        const files: TFile[] = [];
        for (const path of lastOpenFiles) {
            if (files.length >= limit) break;

            const file = this.app.vault.getAbstractFileByPath(path);
            if (file instanceof TFile) {
                // Filter by extension if specified
                files.push(file);
            }
        }

        // If not enough files from history, get recent by mtime
        if (files.length < limit) {
            const allFiles = this.app.vault.getMarkdownFiles();
            allFiles.sort((a, b) => b.stat.mtime - a.stat.mtime);

            for (const file of allFiles) {
                if (files.length >= limit) break;
                if (!files.find(f => f.path === file.path)) {
                    files.push(file);
                }
            }
        }

        return files;
    }

    private createFileElement(file: TFile, props: ComponentProps): HTMLElement {
        const fileEl = document.createElement('div');
        fileEl.className = 'recent-file-item';

        // Icon
        const icon = document.createElement('span');
        icon.className = 'recent-file-item__icon';
        icon.textContent = this.getFileIcon(file);
        fileEl.appendChild(icon);

        // Info
        const info = document.createElement('div');
        info.className = 'recent-file-item__info';

        const name = document.createElement('span');
        name.className = 'recent-file-item__name';
        name.textContent = file.basename;
        info.appendChild(name);

        if (props.showPath) {
            const path = document.createElement('span');
            path.className = 'recent-file-item__path';
            path.textContent = file.parent?.path || '/';
            info.appendChild(path);
        }

        if (props.showTime) {
            const time = document.createElement('span');
            time.className = 'recent-file-item__time';
            time.textContent = this.formatTime(file.stat.mtime);
            info.appendChild(time);
        }

        fileEl.appendChild(info);

        // Click handler
        fileEl.onclick = () => {
            if (this.app?.workspace) {
                this.app.workspace.openLinkText(file.path, '', false);
            }
        };

        return fileEl;
    }

    private getFileIcon(file: TFile): string {
        const ext = file.extension;
        const icons: Record<string, string> = {
            'md': '📝',
            'canvas': '🎨',
            'pdf': '📄',
            'png': '🖼️',
            'jpg': '🖼️',
            'jpeg': '🖼️',
            'gif': '🖼️',
            'svg': '🖼️',
            'mp3': '🎵',
            'wav': '🎵'
        };
        return icons[ext] || '📄';
    }

    private formatTime(timestamp: number): string {
        const now = Date.now();
        const diff = now - timestamp;

        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;

        return new Date(timestamp).toLocaleDateString();
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: 'Recent Files'
                },
                {
                    name: 'limit',
                    type: 'number',
                    label: 'Number of Files',
                    default: 10
                },
                {
                    name: 'showPath',
                    type: 'boolean',
                    label: 'Show Path',
                    default: false
                },
                {
                    name: 'showTime',
                    type: 'boolean',
                    label: 'Show Time',
                    default: true
                }
            ]
        };
    }
}
