import { ComponentProps, EditorConfig, PropertyConfig } from '../types';
import { ComponentRegistry } from '../framework/ComponentRegistry';

export class PropertyPanel {
    private container: HTMLElement;
    private currentProps: ComponentProps | null = null;
    private config: EditorConfig | null = null;
    private onChange: (props: ComponentProps) => void;
    private onDelete: () => void;

    constructor(
        onChange: (props: ComponentProps) => void,
        onDelete: () => void
    ) {
        this.onChange = onChange;
        this.onDelete = onDelete;
        this.container = this.createContainer();
    }

    private createContainer(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'property-panel';
        return container;
    }

    setComponent(props: ComponentProps): void {
        this.currentProps = { ...props };

        const component = ComponentRegistry.get(props.type);
        this.config = component?.getEditorConfig() || null;

        this.render();
    }

    clear(): void {
        this.currentProps = null;
        this.config = null;
        this.render();
    }

    render(): HTMLElement {
        this.container.innerHTML = '';

        if (!this.currentProps || !this.config) {
            const empty = document.createElement('div');
            empty.className = 'property-panel__empty';
            empty.innerHTML = `
                <div class="property-panel__empty-icon">⚙️</div>
                <div class="property-panel__empty-text">Select a component to edit its properties</div>
            `;
            this.container.appendChild(empty);
            return this.container;
        }

        // Header
        const header = document.createElement('div');
        header.className = 'property-panel__header';

        const title = document.createElement('h3');
        title.className = 'property-panel__title';
        title.textContent = ComponentRegistry.get(this.currentProps.type)?.name || 'Properties';

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'property-panel__delete-btn';
        deleteBtn.textContent = '🗑️';
        deleteBtn.title = 'Delete component';
        deleteBtn.onclick = () => {
            if (confirm('Delete this component?')) {
                this.onDelete();
            }
        };

        header.appendChild(title);
        header.appendChild(deleteBtn);
        this.container.appendChild(header);

        // Properties form
        const form = document.createElement('div');
        form.className = 'property-panel__form';

        for (const prop of this.config.properties) {
            const field = this.createField(prop);
            form.appendChild(field);
        }

        this.container.appendChild(form);

        // Component ID (read-only)
        const idSection = document.createElement('div');
        idSection.className = 'property-panel__id';
        idSection.innerHTML = `
            <span class="property-panel__id-label">ID:</span>
            <code class="property-panel__id-value">${this.currentProps.id}</code>
        `;
        this.container.appendChild(idSection);

        return this.container;
    }

    private createField(prop: PropertyConfig): HTMLElement {
        const field = document.createElement('div');
        field.className = `property-panel__field property-panel__field--${prop.type}`;

        const label = document.createElement('label');
        label.className = 'property-panel__label';
        label.textContent = prop.label;
        field.appendChild(label);

        let input: HTMLElement;

        switch (prop.type) {
            case 'string':
                input = this.createTextInput(prop);
                break;
            case 'number':
                input = this.createNumberInput(prop);
                break;
            case 'boolean':
                input = this.createCheckbox(prop);
                break;
            case 'select':
                input = this.createSelect(prop);
                break;
            case 'color':
                input = this.createColorInput(prop);
                break;
            case 'code':
                input = this.createCodeEditor(prop);
                break;
            default:
                input = this.createTextInput(prop);
        }

        field.appendChild(input);
        return field;
    }

    private createTextInput(prop: PropertyConfig): HTMLElement {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'property-panel__input';
        input.value = this.currentProps?.[prop.name] ?? prop.default ?? '';
        if (prop.placeholder) input.placeholder = prop.placeholder;

        input.oninput = () => {
            this.updateProp(prop.name, input.value);
        };

        return input;
    }

    private createNumberInput(prop: PropertyConfig): HTMLElement {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'property-panel__input';
        input.value = String(this.currentProps?.[prop.name] ?? prop.default ?? 0);

        input.oninput = () => {
            this.updateProp(prop.name, parseFloat(input.value) || 0);
        };

        return input;
    }

    private createCheckbox(prop: PropertyConfig): HTMLElement {
        const wrapper = document.createElement('div');
        wrapper.className = 'property-panel__checkbox-wrapper';

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.className = 'property-panel__checkbox';
        input.checked = this.currentProps?.[prop.name] ?? prop.default ?? false;

        input.onchange = () => {
            this.updateProp(prop.name, input.checked);
        };

        wrapper.appendChild(input);
        return wrapper;
    }

    private createSelect(prop: PropertyConfig): HTMLElement {
        const select = document.createElement('select');
        select.className = 'property-panel__select';

        for (const option of prop.options || []) {
            const optEl = document.createElement('option');
            optEl.value = option.value;
            optEl.textContent = option.label;
            optEl.selected = this.currentProps?.[prop.name] === option.value;
            select.appendChild(optEl);
        }

        select.onchange = () => {
            this.updateProp(prop.name, select.value);
        };

        return select;
    }

    private createColorInput(prop: PropertyConfig): HTMLElement {
        const wrapper = document.createElement('div');
        wrapper.className = 'property-panel__color-wrapper';

        const input = document.createElement('input');
        input.type = 'color';
        input.className = 'property-panel__color';
        input.value = this.currentProps?.[prop.name] ?? prop.default ?? '#000000';

        const textInput = document.createElement('input');
        textInput.type = 'text';
        textInput.className = 'property-panel__color-text';
        textInput.value = input.value;

        input.oninput = () => {
            textInput.value = input.value;
            this.updateProp(prop.name, input.value);
        };

        textInput.oninput = () => {
            if (/^#[0-9A-Fa-f]{6}$/.test(textInput.value)) {
                input.value = textInput.value;
                this.updateProp(prop.name, textInput.value);
            }
        };

        wrapper.appendChild(input);
        wrapper.appendChild(textInput);
        return wrapper;
    }

    private createCodeEditor(prop: PropertyConfig): HTMLElement {
        const textarea = document.createElement('textarea');
        textarea.className = 'property-panel__textarea';
        textarea.value = this.currentProps?.[prop.name] ?? prop.default ?? '';
        if (prop.placeholder) textarea.placeholder = prop.placeholder;
        textarea.rows = 6;

        textarea.oninput = () => {
            this.updateProp(prop.name, textarea.value);
        };

        return textarea;
    }

    private updateProp(name: string, value: any): void {
        if (!this.currentProps) return;

        this.currentProps[name] = value;
        this.onChange({ ...this.currentProps });
    }

    getContainer(): HTMLElement {
        return this.container;
    }
}
