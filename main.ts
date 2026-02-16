import { App, Plugin, PluginSettingTab, Setting, TFile, MarkdownPostProcessorContext, Notice, MarkdownView, Modal } from 'obsidian';
import { ComponentsSettings, DEFAULT_SETTINGS } from './src/types';
import { ComponentRegistry } from './src/framework/ComponentRegistry';
import { ComponentParser } from './src/framework/ComponentParser';
import { CustomComponent } from './src/framework/CustomComponent';
import { DashboardService } from './src/services/DashboardService';
import { HabitService } from './src/services/HabitService';

// Import all built-in components
import { ButtonComponent, CardComponent, ModalComponent } from './src/components/ui';
import { CalendarComponent, TimelineComponent, TaskListComponent } from './src/components/content';
import { ChartComponent, TableComponent, StatsComponent } from './src/components/visualization';

// Import dashboard components
import { ClockComponent } from './src/components/dashboard/Clock';
import { QuickLinksComponent } from './src/components/dashboard/QuickLinks';
import { RecentFilesComponent } from './src/components/dashboard/RecentFiles';
import { HabitTrackerComponent } from './src/components/dashboard/HabitTracker';
import { SearchComponent } from './src/components/dashboard/Search';
import { NotesComponent } from './src/components/dashboard/Notes';
import { GalleryComponent } from './src/components/dashboard/Gallery';
import { WeatherComponent } from './src/components/dashboard/Weather';
import { QuoteComponent } from './src/components/dashboard/Quote';
import { ProgressComponent } from './src/components/dashboard/Progress';
import { StreakCalendarComponent } from './src/components/dashboard/StreakCalendar';
import { WeeklyStatsComponent } from './src/components/dashboard/WeeklyStats';

// Import views
import { ComponentEditorView, VIEW_TYPE_COMPONENT_EDITOR } from './src/editor';
import { DashboardView, VIEW_TYPE_DASHBOARD, DashboardManagerModal } from './src/views';

export default class ObsidianComponentsPlugin extends Plugin {
    settings: ComponentsSettings;
    dashboardService!: DashboardService;
    habitService!: HabitService;

    async onload(): Promise<void> {
        await this.loadSettings();

        // Initialize Dashboard Service
        this.dashboardService = new DashboardService(this.app, this);
        await this.dashboardService.initialize();

        // Initialize Habit Service
        this.habitService = new HabitService(this.app, this);
        await this.habitService.initialize();

        // Register built-in components
        this.registerComponents();

        // Register custom component code block processor
        this.registerMarkdownCodeBlockProcessor('component', this.processComponentBlock.bind(this));

        // Register Dashboard View
        this.registerView(VIEW_TYPE_DASHBOARD, (leaf) => {
            return new DashboardView(leaf, this);
        });

        // Register Component Editor View
        this.registerView(VIEW_TYPE_COMPONENT_EDITOR, (leaf) => {
            return new ComponentEditorView(leaf, this);
        });

        // Add ribbon icon for Dashboard
        this.addRibbonIcon('layout-dashboard', 'Open Dashboard', (evt) => {
            this.openDashboard();
        });

        // Add command to open Dashboard
        this.addCommand({
            id: 'open-dashboard',
            name: 'Open Dashboard',
            callback: () => {
                this.openDashboard();
            }
        });

        // Add command to open editor
        this.addCommand({
            id: 'open-component-editor',
            name: 'Open Component Editor',
            callback: () => {
                this.openEditor();
            }
        });

        // Add command to insert component
        this.addCommand({
            id: 'insert-component',
            name: 'Insert Component',
            callback: () => {
                this.showComponentPicker();
            }
        });

        // Add command to create custom component
        this.addCommand({
            id: 'create-custom-component',
            name: 'Create Custom Component',
            callback: () => {
                this.showCustomComponentCreator();
            }
        });

        // Add command to manage dashboards
        this.addCommand({
            id: 'manage-dashboards',
            name: 'Manage Dashboards',
            callback: () => {
                this.showDashboardManager();
            }
        });

        // Settings tab
        this.addSettingTab(new ComponentsSettingTab(this.app, this));

        // Load custom components from folder
        await this.loadCustomComponents();
    }

    onunload(): void {
        this.app.workspace.detachLeavesOfType(VIEW_TYPE_DASHBOARD);
        this.app.workspace.detachLeavesOfType(VIEW_TYPE_COMPONENT_EDITOR);
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    private registerComponents(): void {
        // UI Components
        ComponentRegistry.register(new ButtonComponent());
        ComponentRegistry.register(new CardComponent());
        ComponentRegistry.register(new ModalComponent());

        // Content Components
        ComponentRegistry.register(new CalendarComponent());
        ComponentRegistry.register(new TimelineComponent());
        ComponentRegistry.register(new TaskListComponent());

        // Visualization Components
        ComponentRegistry.register(new ChartComponent());
        ComponentRegistry.register(new TableComponent());
        ComponentRegistry.register(new StatsComponent());

        // Dashboard Components
        ComponentRegistry.register(new ClockComponent());
        ComponentRegistry.register(new QuickLinksComponent());
        ComponentRegistry.register(new RecentFilesComponent());
        ComponentRegistry.register(new HabitTrackerComponent());
        ComponentRegistry.register(new SearchComponent());
        ComponentRegistry.register(new NotesComponent());
        ComponentRegistry.register(new GalleryComponent());
        ComponentRegistry.register(new WeatherComponent());
        ComponentRegistry.register(new QuoteComponent());
        ComponentRegistry.register(new ProgressComponent());
        ComponentRegistry.register(new StreakCalendarComponent());
        ComponentRegistry.register(new WeeklyStatsComponent());
    }

    private processComponentBlock(
        source: string,
        el: HTMLElement,
        ctx: MarkdownPostProcessorContext
    ): void {
        const parsed = ComponentParser.parse(source);
        if (!parsed) {
            el.createEl('div', { cls: 'component-error', text: 'Invalid component definition' });
            return;
        }

        const rendered = ComponentParser.render(parsed);
        if (rendered) {
            el.appendChild(rendered);
        } else {
            el.createEl('div', { cls: 'component-error', text: `Unknown component: ${parsed.type}` });
        }
    }

    // Open Dashboard
    private async openDashboard(): Promise<void> {
        const leaf = this.app.workspace.getLeaf('tab');
        await leaf.setViewState({ type: VIEW_TYPE_DASHBOARD, active: true });
    }

    // Show Dashboard Manager
    private showDashboardManager(): void {
        const modal = new DashboardManagerModal(
            this.app,
            this.dashboardService,
            () => {
                // Refresh dashboard view if open
                const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD);
                for (const leaf of leaves) {
                    const view = leaf.view as DashboardView;
                    view.refresh();
                }
            }
        );
        modal.open();
    }

    private async openEditor(): Promise<void> {
        const leaf = this.app.workspace.getLeaf('tab');
        await leaf.setViewState({ type: VIEW_TYPE_COMPONENT_EDITOR, active: true });

        // If there's an active markdown file, load it
        const activeFile = this.app.workspace.getActiveFile();
        if (activeFile && activeFile.extension === 'md') {
            const view = leaf.view as ComponentEditorView;
            view.setFile(activeFile);
        }
    }

    private showComponentPicker(): void {
        const components = ComponentRegistry.getAllMeta();

        const modal = new ComponentPickerModal(this.app, components, (type) => {
            const component = ComponentRegistry.get(type);
            if (component) {
                const props = {
                    id: component.generateId(),
                    type,
                    ...component.getDefaultProps()
                };
                const serialized = ComponentParser.serialize(props);
                const block = `\`\`\`component\n${serialized}\n\`\`\``;

                // Insert at cursor
                const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
                if (activeView) {
                    const editor = activeView.editor;
                    const cursor = editor.getCursor();
                    editor.replaceRange(block, cursor);
                } else {
                    navigator.clipboard.writeText(block);
                    new Notice('Component copied to clipboard');
                }
            }
        });

        modal.open();
    }

    private showCustomComponentCreator(): void {
        const modal = new CustomComponentCreatorModal(this.app, async (yaml) => {
            const component = CustomComponent.fromYaml(yaml);
            if (component) {
                ComponentRegistry.register(component);
                new Notice(`Custom component "${component.name}" created!`);

                // Save to custom components folder
                await this.saveCustomComponent(yaml, component.name);
            } else {
                new Notice('Invalid component definition');
            }
        });

        modal.open();
    }

    private async loadCustomComponents(): Promise<void> {
        const folder = this.settings.customComponentsPath;
        const adapter = this.app.vault.adapter;

        try {
            const exists = await adapter.exists(folder);
            if (!exists) {
                await adapter.mkdir(folder);
                return;
            }

            const files = await adapter.list(folder);
            for (const file of files.files) {
                if (file.endsWith('.yaml') || file.endsWith('.yml')) {
                    const content = await adapter.read(file);
                    const component = CustomComponent.fromYaml(content);
                    if (component) {
                        ComponentRegistry.register(component);
                    }
                }
            }
        } catch (e) {
            console.warn('Failed to load custom components:', e);
        }
    }

    private async saveCustomComponent(yaml: string, name: string): Promise<void> {
        const folder = this.settings.customComponentsPath;
        const filename = `${folder}/${name.toLowerCase().replace(/\s+/g, '-')}.yaml`;

        try {
            await this.app.vault.adapter.write(filename, yaml);
        } catch (e) {
            console.error('Failed to save custom component:', e);
        }
    }
}

// Component Picker Modal
class ComponentPickerModal extends Modal {
    private components: any[];
    private onSelect: (type: string) => void;

    constructor(app: App, components: any[], onSelect: (type: string) => void) {
        super(app);
        this.components = components;
        this.onSelect = onSelect;
    }

    onOpen(): void {
        const { contentEl } = this;
        contentEl.addClass('component-picker-modal');

        contentEl.createEl('h2', { text: 'Insert Component' });

        const search = contentEl.createEl('input', {
            type: 'text',
            placeholder: 'Search components...'
        });
        search.addClass('component-picker-search');

        const list = contentEl.createDiv({ cls: 'component-picker-list' });

        const renderList = (filter: string) => {
            list.empty();
            const filtered = this.components.filter(c =>
                c.name.toLowerCase().includes(filter.toLowerCase()) ||
                c.description.toLowerCase().includes(filter.toLowerCase())
            );

            for (const comp of filtered) {
                const item = list.createDiv({ cls: 'component-picker-item' });
                item.createEl('span', { cls: 'component-picker-item-name', text: comp.name });
                item.createEl('span', { cls: 'component-picker-item-desc', text: comp.description });

                item.onclick = () => {
                    this.onSelect(comp.type);
                    this.close();
                };
            }
        };

        search.oninput = () => renderList(search.value);
        renderList('');
    }

    onClose(): void {
        const { contentEl } = this;
        contentEl.empty();
    }
}

// Custom Component Creator Modal
class CustomComponentCreatorModal extends Modal {
    private onSave: (yaml: string) => void;

    constructor(app: App, onSave: (yaml: string) => void) {
        super(app);
        this.onSave = onSave;
    }

    onOpen(): void {
        const { contentEl } = this;
        contentEl.addClass('custom-component-modal');

        contentEl.createEl('h2', { text: 'Create Custom Component' });

        const form = contentEl.createDiv({ cls: 'custom-component-form' });

        // Name input
        const nameField = form.createDiv({ cls: 'custom-component-field' });
        nameField.createEl('label', { text: 'Component Name' });
        const nameInput = nameField.createEl('input', { type: 'text', placeholder: 'MyButton' });

        // Template textarea
        const templateField = form.createDiv({ cls: 'custom-component-field' });
        templateField.createEl('label', { text: 'Template (HTML with {{prop}} placeholders)' });
        const templateInput = templateField.createEl('textarea', {
            placeholder: '<button class="my-btn">{{text}}</button>',
            attr: { rows: '5' }
        });

        // Props textarea
        const propsField = form.createDiv({ cls: 'custom-component-field' });
        propsField.createEl('label', { text: 'Properties (YAML list)' });
        const propsInput = propsField.createEl('textarea', {
            placeholder: '- name: text\n  type: string\n  default: "Button"',
            attr: { rows: '4' }
        });

        // Styles textarea
        const stylesField = form.createDiv({ cls: 'custom-component-field' });
        stylesField.createEl('label', { text: 'CSS Styles (optional)' });
        const stylesInput = stylesField.createEl('textarea', {
            placeholder: '.my-btn { background: blue; color: white; }',
            attr: { rows: '3' }
        });

        // Buttons
        const buttons = form.createDiv({ cls: 'custom-component-buttons' });
        const cancelBtn = buttons.createEl('button', { text: 'Cancel' });
        cancelBtn.onclick = () => this.close();

        const createBtn = buttons.createEl('button', { text: 'Create', cls: 'mod-cta' });
        createBtn.onclick = () => {
            const yaml = this.buildYaml(
                nameInput.value,
                templateInput.value,
                propsInput.value,
                stylesInput.value
            );
            this.onSave(yaml);
            this.close();
        };
    }

    private buildYaml(name: string, template: string, props: string, styles: string): string {
        let yaml = `name: ${name}\n`;
        yaml += `template: |\n  ${template.replace(/\n/g, '\n  ')}\n`;
        yaml += `props:\n${props}`;

        if (styles.trim()) {
            yaml += `\nstyles: |\n  ${styles.replace(/\n/g, '\n  ')}`;
        }

        return yaml;
    }

    onClose(): void {
        const { contentEl } = this;
        contentEl.empty();
    }
}

// Settings Tab
class ComponentsSettingTab extends PluginSettingTab {
    plugin: ObsidianComponentsPlugin;

    constructor(app: App, plugin: ObsidianComponentsPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Dashboard & Components Settings' });

        // Dashboard Settings
        containerEl.createEl('h3', { text: 'Dashboard' });

        new Setting(containerEl)
            .setName('Show Dashboard on Startup')
            .setDesc('Automatically open the dashboard when Obsidian starts')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showOnStartup || false)
                .onChange(async (value) => {
                    this.plugin.settings.showOnStartup = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Dashboard Columns')
            .setDesc('Number of columns in the dashboard grid (1-12)')
            .addSlider(slider => slider
                .setLimits(1, 12, 1)
                .setValue(this.plugin.settings.dashboardColumns || 4)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.dashboardColumns = value;
                    await this.plugin.saveSettings();
                }));

        // Component Settings
        containerEl.createEl('h3', { text: 'Components' });

        new Setting(containerEl)
            .setName('Enable Visual Editor')
            .setDesc('Enable the visual component editor')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.enableVisualEditor)
                .onChange(async (value) => {
                    this.plugin.settings.enableVisualEditor = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Default Component Style')
            .setDesc('Default style theme for components')
            .addDropdown(dropdown => dropdown
                .addOption('auto', 'Auto (follow theme)')
                .addOption('light', 'Light')
                .addOption('dark', 'Dark')
                .setValue(this.plugin.settings.defaultComponentStyle)
                .onChange(async (value) => {
                    this.plugin.settings.defaultComponentStyle = value as any;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Custom Components Path')
            .setDesc('Folder path for custom component definitions')
            .addText(text => text
                .setPlaceholder('components')
                .setValue(this.plugin.settings.customComponentsPath)
                .onChange(async (value) => {
                    this.plugin.settings.customComponentsPath = value;
                    await this.plugin.saveSettings();
                }));
    }
}
