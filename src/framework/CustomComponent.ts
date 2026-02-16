import { BaseComponent } from '../components/base';
import { ComponentProps, EditorConfig, PropertyConfig, CustomComponentDefinition, TemplateNode } from '../types';
import { ComponentRegistry } from './ComponentRegistry';

export class CustomComponent extends BaseComponent {
    type: string;
    name: string;
    category = 'custom' as const;
    icon = 'puzzle';
    description = 'Custom component';
    private definition: CustomComponentDefinition;
    private editorConfig: EditorConfig;

    constructor(definition: CustomComponentDefinition) {
        super();
        this.definition = definition;
        this.type = `custom_${definition.name.toLowerCase().replace(/\s+/g, '_')}`;
        this.name = definition.name;
        this.description = `Custom component: ${definition.name}`;

        // Build editor config from definition
        this.editorConfig = {
            properties: definition.props.map(p => ({
                name: p.name,
                type: p.type === 'color' ? 'color' :
                      p.type === 'number' ? 'number' :
                      p.type === 'boolean' ? 'boolean' : 'string',
                label: p.name.charAt(0).toUpperCase() + p.name.slice(1),
                default: p.default
            }))
        };
    }

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);
        const template = this.definition.template;

        if (typeof template === 'string') {
            // String template with interpolation
            wrapper.innerHTML = this.interpolate(template, props);
        } else {
            // Node template
            const element = this.renderNode(template, props);
            if (element) wrapper.appendChild(element);
        }

        // Apply custom styles if defined
        if (this.definition.styles) {
            const styleEl = document.createElement('style');
            styleEl.textContent = this.definition.styles;
            wrapper.prepend(styleEl);
        }

        return wrapper;
    }

    private renderNode(node: TemplateNode, props: ComponentProps): HTMLElement | null {
        const element = document.createElement(node.tag);

        if (node.class) {
            element.className = this.interpolate(node.class, props);
        }

        if (node.style) {
            for (const [key, value] of Object.entries(node.style)) {
                element.style.setProperty(key, this.interpolate(value, props));
            }
        }

        if (node.attributes) {
            for (const [key, value] of Object.entries(node.attributes)) {
                element.setAttribute(key, this.interpolate(value, props));
            }
        }

        if (node.content) {
            if (typeof node.content === 'string') {
                element.innerHTML = this.interpolate(node.content, props);
            } else if (Array.isArray(node.content)) {
                for (const child of node.content) {
                    const childEl = this.renderNode(child, props);
                    if (childEl) element.appendChild(childEl);
                }
            }
        }

        return element;
    }

    private interpolate(template: string, props: ComponentProps): string {
        return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            return props[key] !== undefined ? String(props[key]) : match;
        });
    }

    getEditorConfig(): EditorConfig {
        return this.editorConfig;
    }

    static fromYaml(yaml: string): CustomComponent | null {
        try {
            const definition = this.parseYaml(yaml);
            if (!definition || !definition.name) {
                return null;
            }
            return new CustomComponent(definition);
        } catch (e) {
            console.error('Failed to parse custom component:', e);
            return null;
        }
    }

    private static parseYaml(yaml: string): CustomComponentDefinition | null {
        const lines = yaml.trim().split('\n');
        const result: any = { props: [] };
        let currentSection = '';
        let currentProp: any = null;
        let inTemplate = false;
        let templateLines: string[] = [];

        for (const line of lines) {
            const trimmed = line.trim();
            const indent = line.search(/\S/);

            if (indent === 0 && line.includes(':')) {
                // Save previous section
                if (currentSection === 'props' && currentProp) {
                    result.props.push(currentProp);
                    currentProp = null;
                }

                const [key, ...valueParts] = line.split(':');
                const value = valueParts.join(':').trim();

                if (key.trim() === 'template') {
                    inTemplate = true;
                    templateLines = [];
                    result.template = '';
                } else if (key.trim() === 'props') {
                    currentSection = 'props';
                    inTemplate = false;
                } else if (key.trim() === 'styles') {
                    currentSection = 'styles';
                    inTemplate = false;
                    result.styles = '';
                } else if (value) {
                    result[key.trim()] = this.parseValue(value);
                    inTemplate = false;
                }
            } else if (inTemplate) {
                templateLines.push(line);
            } else if (currentSection === 'props' && trimmed.startsWith('-')) {
                if (currentProp) {
                    result.props.push(currentProp);
                }
                currentProp = { name: trimmed.slice(1).trim() };
            } else if (currentSection === 'props' && currentProp && trimmed.includes(':')) {
                const [key, ...valueParts] = trimmed.split(':');
                currentProp[key.trim()] = this.parseValue(valueParts.join(':').trim());
            } else if (currentSection === 'styles') {
                result.styles = (result.styles || '') + line + '\n';
            }
        }

        // Save last prop
        if (currentProp) {
            result.props.push(currentProp);
        }

        // Process template
        if (templateLines.length > 0) {
            result.template = templateLines.join('\n').trim();
        }

        return result;
    }

    private static parseValue(value: string): any {
        if (!value) return '';
        value = value.trim();

        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            return value.slice(1, -1);
        }
        if (value === 'true') return true;
        if (value === 'false') return false;
        const num = Number(value);
        if (!isNaN(num)) return num;
        return value;
    }
}
