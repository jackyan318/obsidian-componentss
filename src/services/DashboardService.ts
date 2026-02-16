// Dashboard Service - 仪表盘数据管理服务

import { App, Plugin, TFile, Notice } from 'obsidian';
import {
    Dashboard,
    DashboardState,
    Widget,
    GridLayout,
    DEFAULT_GRID_LAYOUT,
    DEFAULT_DASHBOARD_SETTINGS
} from '../types/dashboard';

const DATA_FILE = 'dashboards.json';

export class DashboardService {
    private app: App;
    private plugin: Plugin;
    private state: DashboardState;
    private dataPath: string;
    private saveTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor(app: App, plugin: Plugin) {
        this.app = app;
        this.plugin = plugin;
        this.dataPath = `${plugin.manifest.dir}/${DATA_FILE}`;
        this.state = {
            dashboards: [],
            activeDashboardId: null,
            defaultDashboardId: null
        };
    }

    // Initialize service and load data
    async initialize(): Promise<void> {
        await this.load();
    }

    // Load dashboards from file
    private async load(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;

            if (await adapter.exists(this.dataPath)) {
                const content = await adapter.read(this.dataPath);
                const data = JSON.parse(content);

                // Migration: handle old format
                if (data.dashboards) {
                    this.state = {
                        dashboards: data.dashboards || [],
                        activeDashboardId: data.activeDashboardId || null,
                        defaultDashboardId: data.defaultDashboardId || null
                    };
                } else {
                    // Old format - single dashboard
                    this.state = {
                        dashboards: data.widgets ? [{
                            id: 'dash_default',
                            name: 'Dashboard',
                            layout: data.layout || DEFAULT_GRID_LAYOUT,
                            widgets: data.widgets || [],
                            settings: DEFAULT_DASHBOARD_SETTINGS,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString()
                        }] : [],
                        activeDashboardId: 'dash_default',
                        defaultDashboardId: 'dash_default'
                    };
                }

                // Create default dashboard if none exists
                if (this.state.dashboards.length === 0) {
                    await this.createDefaultDashboard();
                }

                // Set active dashboard
                if (!this.state.activeDashboardId && this.state.dashboards.length > 0) {
                    this.state.activeDashboardId = this.state.dashboards[0].id;
                }
            } else {
                await this.createDefaultDashboard();
            }
        } catch (e) {
            console.error('Failed to load dashboards:', e);
            await this.createDefaultDashboard();
        }
    }

    // Create default dashboard
    private async createDefaultDashboard(): Promise<void> {
        const dashboard = this.createDashboard('Home', 'home');
        this.state.dashboards = [dashboard];
        this.state.activeDashboardId = dashboard.id;
        this.state.defaultDashboardId = dashboard.id;
        await this.save();
    }

    // Save dashboards to file (debounced)
    async save(): Promise<void> {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
        }

        this.saveTimeout = setTimeout(async () => {
            await this._saveNow();
        }, 500);
    }

    // Save immediately
    private async _saveNow(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;
            const data = JSON.stringify(this.state, null, 2);
            await adapter.write(this.dataPath, data);
        } catch (e) {
            console.error('Failed to save dashboards:', e);
            new Notice('Failed to save dashboard');
        }
    }

    // Get all dashboards
    getDashboards(): Dashboard[] {
        return this.state.dashboards;
    }

    // Get active dashboard
    getActiveDashboard(): Dashboard | null {
        if (!this.state.activeDashboardId) return null;
        return this.state.dashboards.find(d => d.id === this.state.activeDashboardId) || null;
    }

    // Get dashboard by ID
    getDashboard(id: string): Dashboard | null {
        return this.state.dashboards.find(d => d.id === id) || null;
    }

    // Set active dashboard
    async setActiveDashboard(id: string): Promise<void> {
        if (this.state.dashboards.find(d => d.id === id)) {
            this.state.activeDashboardId = id;
            await this.save();
        }
    }

    // Create new dashboard
    createDashboard(name: string, icon?: string): Dashboard {
        const id = `dash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const now = new Date().toISOString();

        const dashboard: Dashboard = {
            id,
            name,
            icon: icon || 'layout-dashboard',
            layout: { ...DEFAULT_GRID_LAYOUT },
            widgets: [],
            settings: { ...DEFAULT_DASHBOARD_SETTINGS },
            createdAt: now,
            updatedAt: now
        };

        return dashboard;
    }

    // Add dashboard
    async addDashboard(dashboard: Dashboard): Promise<void> {
        this.state.dashboards.push(dashboard);
        await this.save();
    }

    // Update dashboard
    async updateDashboard(id: string, updates: Partial<Dashboard>): Promise<void> {
        const index = this.state.dashboards.findIndex(d => d.id === id);
        if (index !== -1) {
            this.state.dashboards[index] = {
                ...this.state.dashboards[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            await this.save();
        }
    }

    // Delete dashboard
    async deleteDashboard(id: string): Promise<boolean> {
        if (this.state.dashboards.length <= 1) {
            new Notice('Cannot delete the last dashboard');
            return false;
        }

        const index = this.state.dashboards.findIndex(d => d.id === id);
        if (index !== -1) {
            this.state.dashboards.splice(index, 1);

            // Update active/default if needed
            if (this.state.activeDashboardId === id) {
                this.state.activeDashboardId = this.state.dashboards[0]?.id || null;
            }
            if (this.state.defaultDashboardId === id) {
                this.state.defaultDashboardId = this.state.dashboards[0]?.id || null;
            }

            await this.save();
            return true;
        }
        return false;
    }

    // Duplicate dashboard
    async duplicateDashboard(id: string): Promise<Dashboard | null> {
        const original = this.getDashboard(id);
        if (!original) return null;

        const newDashboard = this.createDashboard(`${original.name} (Copy)`, original.icon);
        newDashboard.layout = { ...original.layout };
        newDashboard.widgets = original.widgets.map(w => ({
            ...w,
            id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        }));
        newDashboard.settings = { ...original.settings };

        await this.addDashboard(newDashboard);
        return newDashboard;
    }

    // === Widget Operations ===

    // Get widgets from active dashboard
    getWidgets(): Widget[] {
        const dashboard = this.getActiveDashboard();
        return dashboard?.widgets || [];
    }

    // Add widget
    async addWidget(widget: Widget): Promise<void> {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return;

        dashboard.widgets.push(widget);
        dashboard.updatedAt = new Date().toISOString();
        await this.save();
    }

    // Update widget
    async updateWidget(widgetId: string, updates: Partial<Widget>): Promise<void> {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return;

        const index = dashboard.widgets.findIndex(w => w.id === widgetId);
        if (index !== -1) {
            dashboard.widgets[index] = {
                ...dashboard.widgets[index],
                ...updates
            };
            dashboard.updatedAt = new Date().toISOString();
            await this.save();
        }
    }

    // Update widget position
    async updateWidgetPosition(widgetId: string, position: Widget['position']): Promise<void> {
        await this.updateWidget(widgetId, { position });
    }

    // Delete widget
    async deleteWidget(widgetId: string): Promise<void> {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return;

        dashboard.widgets = dashboard.widgets.filter(w => w.id !== widgetId);
        dashboard.updatedAt = new Date().toISOString();
        await this.save();
    }

    // Get widget by ID
    getWidget(widgetId: string): Widget | null {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return null;
        return dashboard.widgets.find(w => w.id === widgetId) || null;
    }

    // === Layout Operations ===

    // Update layout settings
    async updateLayout(layout: Partial<GridLayout>): Promise<void> {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return;

        dashboard.layout = { ...dashboard.layout, ...layout };
        dashboard.updatedAt = new Date().toISOString();
        await this.save();
    }

    // Auto-arrange widgets
    async autoArrange(): Promise<void> {
        const dashboard = this.getActiveDashboard();
        if (!dashboard) return;

        // Sort by y, then x
        dashboard.widgets.sort((a, b) => {
            if (a.position.y !== b.position.y) return a.position.y - b.position.y;
            return a.position.x - b.position.x;
        });

        // Compact
        let currentY = 0;
        for (const widget of dashboard.widgets) {
            widget.position.y = currentY;
            currentY += widget.position.h;
        }

        dashboard.updatedAt = new Date().toISOString();
        await this.save();
    }

    // Export dashboard to JSON
    exportDashboard(id?: string): string {
        const dashboard = id ? this.getDashboard(id) : this.getActiveDashboard();
        if (!dashboard) return '{}';
        return JSON.stringify(dashboard, null, 2);
    }

    // Import dashboard from JSON
    async importDashboard(json: string): Promise<Dashboard | null> {
        try {
            const data = JSON.parse(json);
            const dashboard = this.createDashboard(data.name || 'Imported', data.icon);
            dashboard.layout = data.layout || DEFAULT_GRID_LAYOUT;
            dashboard.widgets = (data.widgets || []).map((w: Widget) => ({
                ...w,
                id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
            }));
            dashboard.settings = data.settings || DEFAULT_DASHBOARD_SETTINGS;

            await this.addDashboard(dashboard);
            return dashboard;
        } catch (e) {
            console.error('Failed to import dashboard:', e);
            return null;
        }
    }
}
