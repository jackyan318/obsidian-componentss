import { App, ItemView, WorkspaceLeaf, TFile, Notice } from 'obsidian';
import { ComponentProps, EditorState } from '../types';
import { ComponentRegistry } from '../framework/ComponentRegistry';
import { ComponentParser } from '../framework/ComponentParser';
import { ComponentPalette } from './ComponentPalette';
import { PropertyPanel } from './PropertyPanel';
import { DragDropManager } from './DragDropManager';
import ObsidianComponentsPlugin from '../../main';

export const VIEW_TYPE_COMPONENT_EDITOR = 'component-editor-view';

export class ComponentEditorView extends ItemView {
    private plugin: ObsidianComponentsPlugin;
    private state: EditorState;
    private palette: ComponentPalette;
    private propertyPanel: PropertyPanel;
    private dragDropManager: DragDropManager | null = null;
    private canvas: HTMLElement | null = null;
    private currentFile: TFile | null = null;

    constructor(leaf: WorkspaceLeaf, plugin: ObsidianComponentsPlugin) {
        super(leaf);
        this.plugin = plugin;
        this.state = {
            components: [],
            selectedId: null,
            canvasZoom: 1
        };

        this.palette = new ComponentPalette(this.handleDragStart.bind(this));
        this.propertyPanel = new PropertyPanel(
            this.handlePropertyChange.bind(this),
            this.handleDeleteComponent.bind(this)
        );
    }

    getViewType(): string {
        return VIEW_TYPE_COMPONENT_EDITOR;
    }

    getDisplayText(): string {
        return 'Component Editor';
    }

    getIcon(): string {
        return 'layout';
    }

    async onOpen(): Promise<void> {
        this.containerEl.addClass('component-editor-container');
        this.render();
    }

    async onClose(): Promise<void> {
        this.dragDropManager?.destroy();
    }

    setFile(file: TFile): void {
        this.currentFile = file;
        this.loadComponentsFromFile();
    }

    private async loadComponentsFromFile(): Promise<void> {
        if (!this.currentFile) return;

        try {
            const content = await this.app.vault.read(this.currentFile);
            this.parseComponentsFromMarkdown(content);
            this.renderCanvas();
        } catch (e) {
            console.error('Failed to load components:', e);
        }
    }

    private parseComponentsFromMarkdown(content: string): void {
        this.state.components = [];

        // Find all component blocks
        const regex = /```component\n([\s\S]*?)```/g;
        let match;

        while ((match = regex.exec(content)) !== null) {
            const parsed = ComponentParser.parse(match[1]);
            if (parsed) {
                const component = ComponentRegistry.get(parsed.type);
                if (component) {
                    this.state.components.push({
                        id: component.generateId(),
                        type: parsed.type,
                        ...component.getDefaultProps(),
                        ...parsed.props
                    });
                }
            }
        }
    }

    private render(): void {
        this.containerEl.empty();

        // Main layout
        const layout = document.createElement('div');
        layout.className = 'component-editor-layout';

        // Left sidebar - Component Palette
        const sidebar = document.createElement('div');
        sidebar.className = 'component-editor-sidebar';
        sidebar.appendChild(this.palette.render());

        // Main area - Canvas
        const mainArea = document.createElement('div');
        mainArea.className = 'component-editor-main';

        // Toolbar
        const toolbar = this.createToolbar();
        mainArea.appendChild(toolbar);

        // Canvas
        this.canvas = document.createElement('div');
        this.canvas.className = 'component-editor-canvas';
        this.dragDropManager = new DragDropManager(this.canvas, this.handleDrop.bind(this));

        mainArea.appendChild(this.canvas);

        // Right sidebar - Property Panel
        const rightSidebar = document.createElement('div');
        rightSidebar.className = 'component-editor-properties';
        rightSidebar.appendChild(this.propertyPanel.render());

        layout.appendChild(sidebar);
        layout.appendChild(mainArea);
        layout.appendChild(rightSidebar);

        this.containerEl.appendChild(layout);

        this.renderCanvas();
    }

    private createToolbar(): HTMLElement {
        const toolbar = document.createElement('div');
        toolbar.className = 'component-editor-toolbar';

        // File info
        if (this.currentFile) {
            const fileInfo = document.createElement('div');
            fileInfo.className = 'component-editor-file-info';
            fileInfo.textContent = this.currentFile.basename;
            toolbar.appendChild(fileInfo);
        }

        // Spacer
        const spacer = document.createElement('div');
        spacer.className = 'component-editor-toolbar-spacer';
        toolbar.appendChild(spacer);

        // Zoom controls
        const zoomOut = document.createElement('button');
        zoomOut.className = 'component-editor-toolbar-btn';
        zoomOut.textContent = '−';
        zoomOut.title = 'Zoom Out';
        zoomOut.onclick = () => this.zoom(-0.1);
        toolbar.appendChild(zoomOut);

        const zoomReset = document.createElement('button');
        zoomReset.className = 'component-editor-toolbar-btn';
        zoomReset.textContent = '100%';
        zoomReset.title = 'Reset Zoom';
        zoomReset.onclick = () => this.zoomReset();
        toolbar.appendChild(zoomReset);

        const zoomIn = document.createElement('button');
        zoomIn.className = 'component-editor-toolbar-btn';
        zoomIn.textContent = '+';
        zoomIn.title = 'Zoom In';
        zoomIn.onclick = () => this.zoom(0.1);
        toolbar.appendChild(zoomIn);

        // Save button
        const saveBtn = document.createElement('button');
        saveBtn.className = 'component-editor-toolbar-btn component-editor-toolbar-btn--primary';
        saveBtn.textContent = '💾 Save';
        saveBtn.onclick = () => this.saveToFile();
        toolbar.appendChild(saveBtn);

        // Preview button
        const previewBtn = document.createElement('button');
        previewBtn.className = 'component-editor-toolbar-btn';
        previewBtn.textContent = '👁 Preview';
        previewBtn.onclick = () => this.preview();
        toolbar.appendChild(previewBtn);

        return toolbar;
    }

    private renderCanvas(): void {
        if (!this.canvas) return;

        this.canvas.innerHTML = '';

        if (this.state.components.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'component-editor-canvas-empty';
            empty.innerHTML = `
                <div class="component-editor-canvas-empty-icon">📦</div>
                <div class="component-editor-canvas-empty-text">Drag components here to build your page</div>
            `;
            this.canvas.appendChild(empty);
            return;
        }

        for (const props of this.state.components) {
            const componentEl = this.renderComponentPreview(props);
            this.canvas.appendChild(componentEl);
        }

        // Enable reordering
        this.dragDropManager?.enableReordering(this.canvas, this.handleReorder.bind(this));
    }

    private renderComponentPreview(props: ComponentProps): HTMLElement {
        const component = ComponentRegistry.get(props.type);
        if (!component) return document.createElement('div');

        const wrapper = document.createElement('div');
        wrapper.className = 'component-editor-preview';
        wrapper.setAttribute('data-component-id', props.id);

        if (props.id === this.state.selectedId) {
            wrapper.classList.add('selected');
        }

        // Render actual component
        const rendered = component.render(props);
        wrapper.appendChild(rendered);

        // Selection handler
        wrapper.onclick = (e) => {
            e.stopPropagation();
            this.selectComponent(props.id);
        };

        return wrapper;
    }

    private selectComponent(id: string): void {
        this.state.selectedId = id;

        // Update UI
        this.canvas?.querySelectorAll('.component-editor-preview').forEach(el => {
            el.classList.toggle('selected', el.getAttribute('data-component-id') === id);
        });

        // Update property panel
        const props = this.state.components.find(c => c.id === id);
        if (props) {
            this.propertyPanel.setComponent(props);
        }
    }

    private handleDragStart(meta: any): void {
        // Called when drag starts from palette
    }

    private handleDrop(type: string, position?: { x: number; y: number }): void {
        const component = ComponentRegistry.get(type);
        if (!component) return;

        const newProps: ComponentProps = {
            id: component.generateId(),
            type,
            ...component.getDefaultProps()
        };

        this.state.components.push(newProps);
        this.renderCanvas();
        this.selectComponent(newProps.id);
    }

    private handlePropertyChange(props: ComponentProps): void {
        const index = this.state.components.findIndex(c => c.id === props.id);
        if (index !== -1) {
            this.state.components[index] = props;
            this.renderCanvas();
        }
    }

    private handleDeleteComponent(): void {
        if (!this.state.selectedId) return;

        this.state.components = this.state.components.filter(c => c.id !== this.state.selectedId);
        this.state.selectedId = null;
        this.propertyPanel.clear();
        this.renderCanvas();
    }

    private handleReorder(fromIndex: number, toIndex: number): void {
        const items = [...this.state.components];
        const [removed] = items.splice(fromIndex, 1);
        items.splice(toIndex, 0, removed);
        this.state.components = items;
    }

    private zoom(delta: number): void {
        this.state.canvasZoom = Math.max(0.5, Math.min(2, this.state.canvasZoom + delta));
        if (this.canvas) {
            this.canvas.style.transform = `scale(${this.state.canvasZoom})`;
        }
    }

    private zoomReset(): void {
        this.state.canvasZoom = 1;
        if (this.canvas) {
            this.canvas.style.transform = 'scale(1)';
        }
    }

    private async saveToFile(): Promise<void> {
        if (!this.currentFile) {
            new Notice('No file selected');
            return;
        }

        try {
            // Read existing content
            let content = await this.app.vault.read(this.currentFile);

            // Remove existing component blocks
            content = content.replace(/```component\n[\s\S]*?```/g, '').trim();

            // Add new component blocks
            const componentBlocks = this.state.components.map(props =>
                '```component\n' + ComponentParser.serialize(props) + '\n```'
            ).join('\n\n');

            if (componentBlocks) {
                content = content ? `${content}\n\n${componentBlocks}` : componentBlocks;
            }

            await this.app.vault.modify(this.currentFile, content);
            new Notice('Components saved!');
        } catch (e) {
            console.error('Failed to save:', e);
            new Notice('Failed to save components');
        }
    }

    private preview(): void {
        // Open the current file in preview mode
        if (this.currentFile) {
            this.app.workspace.openLinkText(this.currentFile.path, '', true);
        }
    }

    async loadFile(file: TFile): Promise<void> {
        this.currentFile = file;
        await this.loadComponentsFromFile();
    }
}
