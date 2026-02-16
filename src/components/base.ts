import { ComponentProps, EditorConfig } from '../types';

export abstract class BaseComponent {
    abstract type: string;
    abstract name: string;
    abstract category: string;
    abstract icon: string;
    abstract description: string;

    abstract render(props: ComponentProps): HTMLElement;
    abstract getEditorConfig(): EditorConfig;

    // Generate unique ID
    generateId(): string {
        return `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Create wrapper element with data attributes
    createWrapper(props: ComponentProps): HTMLElement {
        const wrapper = document.createElement('div');
        wrapper.className = 'obsidian-component';
        wrapper.setAttribute('data-component-id', props.id);
        wrapper.setAttribute('data-component-type', props.type);
        return wrapper;
    }

    // Get default props
    getDefaultProps(): Record<string, any> {
        const config = this.getEditorConfig();
        const defaults: Record<string, any> = {};
        for (const prop of config.properties) {
            if (prop.default !== undefined) {
                defaults[prop.name] = prop.default;
            }
        }
        return defaults;
    }
}
