import { ComponentProps, ParsedComponent } from '../types';
import { ComponentRegistry } from './ComponentRegistry';

export class ComponentParser {
    // Parse component block content
    static parse(source: string): ParsedComponent | null {
        try {
            // Simple YAML-like parsing without external dependency
            const lines = source.trim().split('\n');
            const result: Record<string, any> = {};
            let currentKey = '';
            let inProps = false;
            let propsIndent = 0;

            for (const line of lines) {
                if (!line.trim()) continue;

                const indent = line.search(/\S/);

                // Check if this is a top-level key
                if (indent === 0 && line.includes(':')) {
                    const [key, ...valueParts] = line.split(':');
                    const value = valueParts.join(':').trim();

                    if (key.trim() === 'props') {
                        inProps = true;
                        propsIndent = 0;
                        result.props = {};
                    } else if (value) {
                        result[key.trim()] = this.parseValue(value);
                        inProps = false;
                    }
                } else if (inProps) {
                    // Parse props
                    const propLine = line.trim();
                    if (propLine.includes(':')) {
                        const [key, ...valueParts] = line.split(':');
                        const value = valueParts.join(':').trim();
                        const cleanKey = key.trim();
                        result.props[cleanKey] = this.parseValue(value);
                    }
                }
            }

            if (!result.type) {
                return null;
            }

            return {
                type: result.type,
                props: result.props || {},
                source
            };
        } catch (e) {
            console.error('Failed to parse component:', e);
            return null;
        }
    }

    private static parseValue(value: string): any {
        if (!value) return '';
        value = value.trim();

        // Remove quotes
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            return value.slice(1, -1);
        }

        // Boolean
        if (value === 'true') return true;
        if (value === 'false') return false;

        // Number
        const num = Number(value);
        if (!isNaN(num)) return num;

        return value;
    }

    // Render a parsed component
    static render(parsed: ParsedComponent, id?: string): HTMLElement | null {
        const component = ComponentRegistry.get(parsed.type);
        if (!component) {
            console.warn(`Unknown component type: ${parsed.type}`);
            return this.renderError(parsed.type);
        }

        const props: ComponentProps = {
            id: id || component.generateId(),
            type: parsed.type,
            ...component.getDefaultProps(),
            ...parsed.props
        };

        return component.render(props);
    }

    // Render error placeholder
    private static renderError(type: string): HTMLElement {
        const div = document.createElement('div');
        div.className = 'component-error';
        div.textContent = `Unknown component: ${type}`;
        return div;
    }

    // Serialize component to YAML string
    static serialize(props: ComponentProps): string {
        const lines: string[] = [
            `type: ${props.type}`,
            'props:'
        ];

        for (const [key, value] of Object.entries(props)) {
            if (key === 'id' || key === 'type') continue;

            const serialized = this.serializeValue(value);
            lines.push(`  ${key}: ${serialized}`);
        }

        return lines.join('\n');
    }

    private static serializeValue(value: any): string {
        if (typeof value === 'string') {
            // Quote strings that might contain special characters
            if (value.includes(':') || value.includes('\n') || value.includes('"')) {
                return `"${value.replace(/"/g, '\\"')}"`;
            }
            return value;
        }
        if (typeof value === 'boolean') return value ? 'true' : 'false';
        if (typeof value === 'number') return String(value);
        if (value === null || value === undefined) return '""';
        return JSON.stringify(value);
    }
}
