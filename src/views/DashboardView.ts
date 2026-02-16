// Dashboard View - 仪表盘主视图

import { ItemView, WorkspaceLeaf, Notice, Menu, TFile } from 'obsidian';
import { DashboardService } from '../services/DashboardService';
import { GridLayoutEngine } from '../services/GridLayoutEngine';
import { ComponentRegistry } from '../framework/ComponentRegistry';
import {
    Dashboard,
    Widget,
    GridLayout,
    DragState,
    WIDGET_DEFINITIONS,
    DEFAULT_GRID_LAYOUT
} from '../types/dashboard';
import ObsidianComponentsPlugin from '../../main';

export const VIEW_TYPE_DASHBOARD = 'dashboard-view';

export class DashboardView extends ItemView {
    private plugin: ObsidianComponentsPlugin;
    private dashboardService: DashboardService;
    private gridEngine: GridLayoutEngine;

    private container: HTMLElement;
    private canvas: HTMLElement;
    private gridOverlay: HTMLElement;
    private toolbar: HTMLElement;
    private dashboardSelector: HTMLElement;

    private dragState: DragState | null = null;
    private selectedWidgetId: string | null = null;
    private isEditMode: boolean = true;

    private resizeObserver: ResizeObserver | null = null;

    constructor(leaf: WorkspaceLeaf, plugin: ObsidianComponentsPlugin) {
        super(leaf);
        this.plugin = plugin;
        this.dashboardService = plugin.dashboardService;
        this.gridEngine = new GridLayoutEngine(DEFAULT_GRID_LAYOUT, 1200);
    }

    getViewType(): string {
        return VIEW_TYPE_DASHBOARD;
    }

    getDisplayText(): string {
        const dashboard = this.dashboardService.getActiveDashboard();
        return dashboard?.name || 'Dashboard';
    }

    getIcon(): string {
        const dashboard = this.dashboardService.getActiveDashboard();
        return dashboard?.icon || 'layout-dashboard';
    }

    async onOpen(): Promise<void> {
        this.containerEl.addClass('dashboard-view-container');
        await this.render();
        this.setupResizeObserver();
    }

    async onClose(): Promise<void> {
        this.resizeObserver?.disconnect();
    }

    private async render(): Promise<void> {
        this.containerEl.empty();

        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) {
            this.renderEmpty();
            return;
        }

        // Main container
        this.container = this.containerEl.createDiv({ cls: 'dashboard-container' });

        // Toolbar
        this.renderToolbar();

        // Canvas wrapper
        const canvasWrapper = this.container.createDiv({ cls: 'dashboard-canvas-wrapper' });

        // Grid overlay (for edit mode)
        this.gridOverlay = canvasWrapper.createDiv({ cls: 'dashboard-grid-overlay' });

        // Canvas
        this.canvas = canvasWrapper.createDiv({ cls: 'dashboard-canvas' });

        // Update grid engine
        this.gridEngine.setLayout(dashboard.layout);
        this.gridEngine.setWidgets(dashboard.widgets);

        // Render grid overlay
        this.renderGridOverlay();

        // Render widgets
        this.renderWidgets();

        // Setup drag and drop
        this.setupDragAndDrop();

        // Apply settings
        this.applyDashboardSettings(dashboard);
    }

    private renderEmpty(): void {
        this.containerEl.empty();
        const empty = this.containerEl.createDiv({ cls: 'dashboard-empty' });
        empty.createEl('h2', { text: 'No Dashboard' });
        empty.createEl('p', { text: 'Create a new dashboard to get started.' });

        const btn = empty.createEl('button', { text: 'Create Dashboard' });
        btn.onclick = async () => {
            const dashboard = this.dashboardService.createDashboard('My Dashboard');
            await this.dashboardService.addDashboard(dashboard);
            await this.render();
        };
    }

    private renderToolbar(): void {
        this.toolbar = this.container.createDiv({ cls: 'dashboard-toolbar' });

        // Left side - Dashboard selector
        const left = this.toolbar.createDiv({ cls: 'dashboard-toolbar-left' });
        this.renderDashboardSelector(left);

        // Center - Title (editable)
        const center = this.toolbar.createDiv({ cls: 'dashboard-toolbar-center' });
        const dashboard = this.dashboardService.getActiveDashboard();
        if (dashboard) {
            const title = center.createEl('input', {
                cls: 'dashboard-title-input',
                attr: { type: 'text', value: dashboard.name }
            });
            title.onchange = async () => {
                await this.dashboardService.updateDashboard(dashboard.id, { name: title.value });
            };
        }

        // Right side - Actions
        const right = this.toolbar.createDiv({ cls: 'dashboard-toolbar-right' });

        // Edit mode toggle
        const editText = this.isEditMode ? '🔒 Lock' : '🔓 Edit';
        const editBtn = right.createEl('button', { cls: 'dashboard-btn', text: editText });
        editBtn.onclick = () => {
            this.isEditMode = !this.isEditMode;
            editBtn.textContent = this.isEditMode ? '🔒 Lock' : '🔓 Edit';
            this.canvas.toggleClass('edit-mode', this.isEditMode);
            this.gridOverlay.toggleClass('visible', this.isEditMode);
        };

        // Layout settings
        const settingsBtn = right.createEl('button', { cls: 'dashboard-btn', text: '⚙️' });
        settingsBtn.onclick = () => this.showLayoutSettings();

        // Add widget
        const addBtn = right.createEl('button', { cls: 'dashboard-btn dashboard-btn-primary', text: '+ Add' });
        addBtn.onclick = () => this.showWidgetPicker();
    }

    private renderDashboardSelector(container: HTMLElement): void {
        this.dashboardSelector = container.createDiv({ cls: 'dashboard-selector' });

        const dashboards = this.dashboardService.getDashboards();
        const active = this.dashboardService.getActiveDashboard();

        const btn = this.dashboardSelector.createEl('button', { cls: 'dashboard-selector-btn' });
        btn.createSpan({ text: active?.icon || '📊' });
        btn.createSpan({ text: active?.name || 'Select Dashboard' });
        btn.createSpan({ cls: 'dashboard-selector-arrow', text: '▼' });

        btn.onclick = () => {
            const menu = new Menu();

            for (const dashboard of dashboards) {
                menu.addItem(item => {
                    item.setTitle(`${dashboard.icon || '📊'} ${dashboard.name}`);
                    item.onClick(async () => {
                        await this.dashboardService.setActiveDashboard(dashboard.id);
                        await this.render();
                    });
                });
            }

            menu.addSeparator();
            menu.addItem(item => {
                item.setTitle('+ New Dashboard');
                item.onClick(async () => {
                    const name = await this.promptForName();
                    if (name) {
                        const dashboard = this.dashboardService.createDashboard(name);
                        await this.dashboardService.addDashboard(dashboard);
                        await this.dashboardService.setActiveDashboard(dashboard.id);
                        await this.render();
                    }
                });
            });

            menu.showAtMouseEvent({ clientX: btn.getBoundingClientRect().left, clientY: btn.getBoundingClientRect().bottom } as MouseEvent);
        };
    }

    private async promptForName(): Promise<string | null> {
        return new Promise((resolve) => {
            const modal = this.app.workspace.openPopoutLeaf();
            // Simple prompt - in real implementation, use a proper modal
            const name = prompt('Dashboard name:');
            resolve(name);
        });
    }

    private renderGridOverlay(): void {
        this.gridOverlay.empty();
        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return;

        const { columns, gap, rowHeight } = dashboard.layout;
        const colWidth = (this.canvas.clientWidth - (columns - 1) * gap) / columns;

        // Create grid lines
        for (let i = 0; i <= columns; i++) {
            const line = this.gridOverlay.createDiv({ cls: 'grid-line grid-line-v' });
            line.style.left = `${i * (colWidth + gap) - gap / 2}px`;
        }

        // Horizontal lines (enough to fill canvas)
        const rows = Math.ceil(this.canvas.clientHeight / rowHeight) + 5;
        for (let i = 0; i <= rows; i++) {
            const line = this.gridOverlay.createDiv({ cls: 'grid-line grid-line-h' });
            line.style.top = `${i * (rowHeight + gap) - gap / 2}px`;
        }
    }

    private renderWidgets(): void {
        this.canvas.empty();
        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return;

        this.gridEngine.setWidgets(dashboard.widgets);

        for (const widget of dashboard.widgets) {
            const widgetEl = this.renderWidget(widget);
            this.canvas.appendChild(widgetEl);
        }
    }

    private renderWidget(widget: Widget): HTMLElement {
        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return document.createElement('div');

        const rect = this.gridEngine.gridToPixel(widget.position);

        const wrapper = document.createElement('div');
        wrapper.className = 'dashboard-widget';
        wrapper.setAttribute('data-widget-id', widget.id);
        wrapper.style.left = `${rect.left}px`;
        wrapper.style.top = `${rect.top}px`;
        wrapper.style.width = `${rect.width}px`;
        wrapper.style.height = `${rect.height}px`;

        // Apply style
        if (widget.style) {
            if (widget.style.background) wrapper.style.background = widget.style.background;
            if (widget.style.borderRadius) wrapper.style.borderRadius = `${widget.style.borderRadius}px`;
            if (widget.style.border) wrapper.style.border = widget.style.border;
        }

        // Widget header (in edit mode)
        if (this.isEditMode) {
            const header = wrapper.createDiv({ cls: 'widget-header' });
            header.createSpan({ cls: 'widget-title', text: widget.title || widget.type });
            header.createSpan({ cls: 'widget-drag-handle', text: '⋮⋮' });

            // Resize handles
            const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
            for (const handle of handles) {
                const resizeHandle = wrapper.createDiv({
                    cls: `resize-handle resize-handle-${handle}`,
                    attr: { 'data-resize': handle }
                });
            }
        }

        // Widget content
        const content = wrapper.createDiv({ cls: 'widget-content' });
        this.renderWidgetContent(content, widget);

        // Selection
        if (widget.id === this.selectedWidgetId) {
            wrapper.addClass('selected');
        }

        return wrapper;
    }

    private renderWidgetContent(container: HTMLElement, widget: Widget): void {
        const component = ComponentRegistry.get(widget.type);
        if (component) {
            const props = {
                id: widget.id,
                type: widget.type,
                ...component.getDefaultProps(),
                ...widget.props
            };
            const rendered = component.render(props);
            container.appendChild(rendered);
        } else {
            // Unknown component type - show placeholder
            const placeholder = container.createDiv({ cls: 'widget-placeholder' });
            placeholder.createEl('span', { cls: 'widget-placeholder-icon', text: '📦' });
            placeholder.createEl('span', { cls: 'widget-placeholder-text', text: widget.type });
        }
    }

    private setupDragAndDrop(): void {
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
    }

    private handleMouseDown(e: MouseEvent): void {
        if (!this.isEditMode) return;

        const target = e.target as HTMLElement;
        const widgetEl = target.closest('.dashboard-widget') as HTMLElement;

        if (!widgetEl) return;

        const widgetId = widgetEl.getAttribute('data-widget-id') || '';
        this.selectedWidgetId = widgetId;

        // Check if clicking on resize handle
        const resizeHandle = target.closest('.resize-handle') as HTMLElement;
        if (resizeHandle) {
            const resize = resizeHandle.getAttribute('data-resize') || '';
            this.startDrag(e, widgetId, 'resize', resize);
            return;
        }

        // Check if clicking on drag handle
        const dragHandle = target.closest('.widget-drag-handle');
        if (dragHandle) {
            this.startDrag(e, widgetId, 'move');
            return;
        }

        // Click on widget - select it
        this.renderWidgets();
    }

    private startDrag(e: MouseEvent, widgetId: string, mode: 'move' | 'resize', resizeHandle?: string): void {
        const widget = this.dashboardService.getWidget(widgetId);
        if (!widget) return;

        const widgetEl = this.canvas.querySelector(`[data-widget-id="${widgetId}"]`) as HTMLElement;
        const rect = widgetEl.getBoundingClientRect();

        this.dragState = {
            isDragging: true,
            widgetId,
            startX: e.clientX,
            startY: e.clientY,
            offsetX: e.clientX - rect.left,
            offsetY: e.clientY - rect.top,
            mode,
            resizeHandle: resizeHandle as any
        };

        widgetEl.addClass('dragging');
        e.preventDefault();
    }

    private handleMouseMove(e: MouseEvent): void {
        if (!this.dragState || !this.dragState.isDragging) return;

        const widget = this.dashboardService.getWidget(this.dragState.widgetId);
        if (!widget) return;

        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return;

        const widgetEl = this.canvas.querySelector(`[data-widget-id="${this.dragState.widgetId}"]`) as HTMLElement;
        if (!widgetEl) return;

        const canvasRect = this.canvas.getBoundingClientRect();
        const { gap, rowHeight, columns } = dashboard.layout;
        const colWidth = (canvasRect.width - (columns - 1) * gap) / columns;

        if (this.dragState.mode === 'move') {
            // Calculate new position
            const newLeft = e.clientX - canvasRect.left - this.dragState.offsetX;
            const newTop = e.clientY - canvasRect.top - this.dragState.offsetY;

            // Snap to grid
            const gridPos = this.gridEngine.pixelToGrid(newLeft, newTop);

            // Update visual position
            const rect = this.gridEngine.gridToPixel(gridPos);
            widgetEl.style.left = `${rect.left}px`;
            widgetEl.style.top = `${rect.top}px`;

        } else if (this.dragState.mode === 'resize') {
            // Resize logic
            const deltaX = e.clientX - this.dragState.startX;
            const deltaY = e.clientY - this.dragState.startY;

            const originalRect = this.gridEngine.gridToPixel(widget.position);
            let newWidth = originalRect.width;
            let newHeight = originalRect.height;
            let newLeft = originalRect.left;
            let newTop = originalRect.top;

            const handle = this.dragState.resizeHandle;

            if (handle?.includes('e')) newWidth += deltaX;
            if (handle?.includes('w')) { newWidth -= deltaX; newLeft += deltaX; }
            if (handle?.includes('s')) newHeight += deltaY;
            if (handle?.includes('n')) { newHeight -= deltaY; newTop += deltaY; }

            // Clamp minimum size
            newWidth = Math.max(colWidth, newWidth);
            newHeight = Math.max(rowHeight, newHeight);

            // Update visual
            widgetEl.style.width = `${newWidth}px`;
            widgetEl.style.height = `${newHeight}px`;
            widgetEl.style.left = `${newLeft}px`;
            widgetEl.style.top = `${newTop}px`;
        }
    }

    private handleMouseUp(e: MouseEvent): void {
        if (!this.dragState || !this.dragState.isDragging) return;

        const widget = this.dashboardService.getWidget(this.dragState.widgetId);
        if (!widget) {
            this.dragState = null;
            return;
        }

        const widgetEl = this.canvas.querySelector(`[data-widget-id="${this.dragState.widgetId}"]`) as HTMLElement;
        if (widgetEl) {
            widgetEl.removeClass('dragging');
        }

        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) {
            this.dragState = null;
            return;
        }

        // Calculate final grid position
        const left = parseFloat(widgetEl.style.left);
        const top = parseFloat(widgetEl.style.top);
        const width = parseFloat(widgetEl.style.width);
        const height = parseFloat(widgetEl.style.height);

        const newPosition = this.gridEngine.pixelToGrid(left, top, width, height);

        // Validate and save
        const validPosition = this.gridEngine.moveWidget(this.dragState.widgetId, newPosition);
        this.dashboardService.updateWidgetPosition(this.dragState.widgetId, validPosition);

        this.dragState = null;
        this.renderWidgets();
    }

    private showWidgetPicker(): void {
        const menu = new Menu();

        const categories = [
            { name: 'Basic', category: 'basic' },
            { name: 'Links', category: 'links' },
            { name: 'Info', category: 'info' },
            { name: 'Content', category: 'content' },
            { name: 'Charts', category: 'charts' },
            { name: 'Habits', category: 'habits' },
            { name: 'Gallery', category: 'gallery' }
        ];

        for (const { name, category } of categories) {
            const widgets = WIDGET_DEFINITIONS.filter(w => w.category === category);
            if (widgets.length === 0) continue;

            menu.addItem(item => {
                item.setTitle(name);
                const submenu = item.setSubmenu();

                for (const widgetDef of widgets) {
                    submenu.addItem(subItem => {
                        subItem.setTitle(`${widgetDef.icon} ${widgetDef.name}`);
                        subItem.onClick(() => this.addWidget(widgetDef));
                    });
                }
            });
        }

        menu.showAtMouseEvent({ clientX: this.toolbar.getBoundingClientRect().right - 100, clientY: this.toolbar.getBoundingClientRect().bottom } as MouseEvent);
    }

    private async addWidget(widgetDef: typeof WIDGET_DEFINITIONS[0]): Promise<void> {
        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return;

        // Find available position
        const position = this.gridEngine.findAvailablePosition(
            widgetDef.defaultSize.w,
            widgetDef.defaultSize.h
        );

        if (!position) {
            new Notice('No space available for new widget');
            return;
        }

        const widget: Widget = {
            id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: widgetDef.type,
            title: widgetDef.name,
            position,
            props: widgetDef.defaultProps || {}
        };

        await this.dashboardService.addWidget(widget);
        this.gridEngine.setWidgets(dashboard.widgets);
        this.renderWidgets();
        new Notice(`Added ${widgetDef.name}`);
    }

    private showLayoutSettings(): void {
        const dashboard = this.dashboardService.getActiveDashboard();
        if (!dashboard) return;

        // Create settings modal (simplified)
        const modal = document.createElement('div');
        modal.className = 'dashboard-settings-modal';

        const content = modal.createDiv({ cls: 'dashboard-settings-content' });
        content.createEl('h3', { text: 'Layout Settings' });

        // Columns
        const colField = content.createDiv({ cls: 'settings-field' });
        colField.createEl('label', { text: 'Columns' });
        const colInput = colField.createEl('input', {
            attr: { type: 'number', min: '1', max: '12', value: String(dashboard.layout.columns) }
        });

        // Row Height
        const rowField = content.createDiv({ cls: 'settings-field' });
        rowField.createEl('label', { text: 'Row Height (px)' });
        const rowInput = rowField.createEl('input', {
            attr: { type: 'number', min: '40', max: '200', value: String(dashboard.layout.rowHeight) }
        });

        // Gap
        const gapField = content.createDiv({ cls: 'settings-field' });
        gapField.createEl('label', { text: 'Gap (px)' });
        const gapInput = gapField.createEl('input', {
            attr: { type: 'number', min: '0', max: '40', value: String(dashboard.layout.gap) }
        });

        // Buttons
        const buttons = content.createDiv({ cls: 'settings-buttons' });
        const cancelBtn = buttons.createEl('button', { text: 'Cancel' });
        cancelBtn.onclick = () => modal.remove();

        const saveBtn = buttons.createEl('button', { text: 'Save', cls: 'mod-cta' });
        saveBtn.onclick = async () => {
            await this.dashboardService.updateLayout({
                columns: parseInt(colInput.value),
                rowHeight: parseInt(rowInput.value),
                gap: parseInt(gapInput.value)
            });
            modal.remove();
            await this.render();
        };

        document.body.appendChild(modal);
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
    }

    private applyDashboardSettings(dashboard: Dashboard): void {
        if (dashboard.settings?.background) {
            this.canvas.style.background = dashboard.settings.background;
        }
    }

    private setupResizeObserver(): void {
        this.resizeObserver = new ResizeObserver(() => {
            this.gridEngine.setContainerWidth(this.canvas.clientWidth);
            this.renderGridOverlay();
            this.renderWidgets();
        });
        this.resizeObserver.observe(this.canvas);
    }

    // Refresh view
    async refresh(): Promise<void> {
        await this.render();
    }

    // Handle keyboard shortcuts
    onkeydown(e: KeyboardEvent): void {
        if (!this.isEditMode || !this.selectedWidgetId) return;

        if (e.key === 'Delete' || e.key === 'Backspace') {
            this.dashboardService.deleteWidget(this.selectedWidgetId);
            this.selectedWidgetId = null;
            this.renderWidgets();
        }
    }
}
