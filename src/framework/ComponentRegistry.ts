import { BaseComponent } from '../components/base';
import { ComponentMeta, ComponentCategory } from '../types';

class ComponentRegistryClass {
    private components: Map<string, BaseComponent> = new Map();

    register(component: BaseComponent): void {
        if (this.components.has(component.type)) {
            console.warn(`Component type "${component.type}" is already registered. Overwriting.`);
        }
        this.components.set(component.type, component);
    }

    get(type: string): BaseComponent | undefined {
        return this.components.get(type);
    }

    getAll(): BaseComponent[] {
        return Array.from(this.components.values());
    }

    getByCategory(category: ComponentCategory): BaseComponent[] {
        return this.getAll().filter(c => c.category === category);
    }

    getMeta(type: string): ComponentMeta | undefined {
        const component = this.get(type);
        if (!component) return undefined;
        return {
            type: component.type,
            name: component.name,
            category: component.category as ComponentCategory,
            icon: component.icon,
            description: component.description
        };
    }

    getAllMeta(): ComponentMeta[] {
        return this.getAll().map(c => ({
            type: c.type,
            name: c.name,
            category: c.category as ComponentCategory,
            icon: c.icon,
            description: c.description
        }));
    }

    has(type: string): boolean {
        return this.components.has(type);
    }

    unregister(type: string): boolean {
        return this.components.delete(type);
    }

    clear(): void {
        this.components.clear();
    }
}

export const ComponentRegistry = new ComponentRegistryClass();
