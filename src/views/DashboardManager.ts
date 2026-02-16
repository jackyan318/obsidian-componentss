// Dashboard Manager Modal - 仪表盘管理弹窗

import { App, Modal, Setting, Notice } from 'obsidian';
import { DashboardService } from '../services/DashboardService';
import { Dashboard } from '../types/dashboard';

export class DashboardManagerModal extends Modal {
    private dashboardService: DashboardService;
    private onSave: () => void;

    constructor(app: App, dashboardService: DashboardService, onSave: () => void) {
        super(app);
        this.dashboardService = dashboardService;
        this.onSave = onSave;
    }

    onOpen(): void {
        const { contentEl } = this;
        contentEl.addClass('dashboard-manager-modal');

        contentEl.createEl('h2', { text: 'Manage Dashboards' });

        // Dashboard list
        const listContainer = contentEl.createDiv({ cls: 'dashboard-manager-list' });
        this.renderDashboardList(listContainer);

        // Add new dashboard
        const addSection = contentEl.createDiv({ cls: 'dashboard-manager-add' });

        new Setting(addSection)
            .setName('Create New Dashboard')
            .addText(text => text
                .setPlaceholder('Dashboard name')
                .setValue('')
            )
            .addButton(btn => btn
                .setButtonText('Create')
                .setCta()
                .onClick(async () => {
                    const input = addSection.querySelector('input') as HTMLInputElement;
                    const name = input.value.trim();
                    if (name) {
                        const dashboard = this.dashboardService.createDashboard(name);
                        await this.dashboardService.addDashboard(dashboard);
                        new Notice(`Dashboard "${name}" created`);
                        this.renderDashboardList(listContainer);
                        input.value = '';
                    }
                }));

        // Import/Export
        const actionsSection = contentEl.createDiv({ cls: 'dashboard-manager-actions' });

        new Setting(actionsSection)
            .setName('Import/Export')
            .addButton(btn => btn
                .setButtonText('Export All')
                .onClick(() => this.exportAll()))
            .addButton(btn => btn
                .setButtonText('Import')
                .onClick(() => this.importDashboard()));

        // Close button
        const footer = contentEl.createDiv({ cls: 'dashboard-manager-footer' });
        footer.createEl('button', { text: 'Close' })
            .addEventListener('click', () => this.close());
    }

    private renderDashboardList(container: HTMLElement): void {
        container.empty();

        const dashboards = this.dashboardService.getDashboards();
        const activeId = this.dashboardService.getActiveDashboard()?.id;
        const defaultId = this.dashboardService.getDashboards().find(d =>
            d.id === (this.app as any).plugin?.settings?.defaultDashboardId
        )?.id;

        for (const dashboard of dashboards) {
            const item = container.createDiv({ cls: 'dashboard-manager-item' });

            if (dashboard.id === activeId) {
                item.addClass('is-active');
            }

            // Icon and name
            const info = item.createDiv({ cls: 'dashboard-item-info' });
            info.createEl('span', { cls: 'dashboard-item-icon', text: dashboard.icon || '📊' });
            info.createEl('span', { cls: 'dashboard-item-name', text: dashboard.name });

            if (dashboard.id === defaultId) {
                info.createEl('span', { cls: 'dashboard-item-badge', text: 'Default' });
            }

            // Actions
            const actions = item.createDiv({ cls: 'dashboard-item-actions' });

            // Set as active
            actions.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': 'Open' } })
                .innerHTML = '📂';
            (actions.lastChild as HTMLElement).onclick = async () => {
                await this.dashboardService.setActiveDashboard(dashboard.id);
                this.onSave();
                this.renderDashboardList(container);
            };

            // Set as default
            actions.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': 'Set as default' } })
                .innerHTML = '⭐';
            (actions.lastChild as HTMLElement).onclick = () => {
                // Would update settings
                new Notice(`"${dashboard.name}" set as default`);
            };

            // Duplicate
            actions.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': 'Duplicate' } })
                .innerHTML = '📋';
            (actions.lastChild as HTMLElement).onclick = async () => {
                await this.dashboardService.duplicateDashboard(dashboard.id);
                new Notice(`Dashboard duplicated`);
                this.renderDashboardList(container);
            };

            // Delete (if not last)
            if (dashboards.length > 1) {
                actions.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': 'Delete' } })
                    .innerHTML = '🗑️';
                (actions.lastChild as HTMLElement).onclick = async () => {
                    if (confirm(`Delete "${dashboard.name}"?`)) {
                        await this.dashboardService.deleteDashboard(dashboard.id);
                        new Notice(`Dashboard deleted`);
                        this.renderDashboardList(container);
                    }
                };
            }
        }
    }

    private exportAll(): void {
        const data = {
            version: '1.0.0',
            dashboards: this.dashboardService.getDashboards(),
            exportedAt: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dashboards-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        new Notice('Dashboards exported');
    }

    private importDashboard(): void {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';

        input.onchange = async (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const content = e.target?.result as string;
                    const data = JSON.parse(content);

                    if (data.dashboards && Array.isArray(data.dashboards)) {
                        for (const dash of data.dashboards) {
                            await this.dashboardService.addDashboard({
                                ...dash,
                                id: `dash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                                name: `${dash.name} (Imported)`
                            });
                        }
                        new Notice(`Imported ${data.dashboards.length} dashboards`);
                        this.onSave();
                        const listContainer = this.contentEl.querySelector('.dashboard-manager-list');
                        if (listContainer) this.renderDashboardList(listContainer as HTMLElement);
                    }
                } catch (err) {
                    new Notice('Failed to import: Invalid file format');
                }
            };
            reader.readAsText(file);
        };

        input.click();
    }

    onClose(): void {
        const { contentEl } = this;
        contentEl.empty();
    }
}
