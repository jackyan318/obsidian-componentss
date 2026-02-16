// Component Props Interface
export interface ComponentProps {
    id: string;
    type: string;
    [key: string]: any;
}

// Editor Configuration for Property Panel
export interface PropertyConfig {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'select' | 'color' | 'code';
    label: string;
    default?: any;
    options?: { label: string; value: any }[];
    placeholder?: string;
}

export interface EditorConfig {
    properties: PropertyConfig[];
}

// Component Category
export type ComponentCategory = 'ui' | 'content' | 'visualization' | 'custom';

// Component Metadata
export interface ComponentMeta {
    type: string;
    name: string;
    category: ComponentCategory;
    icon: string;
    description: string;
}

// Custom Component Definition
export interface CustomComponentDefinition {
    name: string;
    template: TemplateNode | string;
    props: CustomPropDefinition[];
    styles?: string;
}

export interface CustomPropDefinition {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'color';
    default?: any;
}

export interface TemplateNode {
    tag: string;
    class?: string;
    style?: Record<string, string>;
    attributes?: Record<string, string>;
    content?: string | TemplateNode[];
}

// Parsed Component Block
export interface ParsedComponent {
    type: string;
    props: Record<string, any>;
    source: string;
}

// Editor State
export interface EditorState {
    components: ComponentProps[];
    selectedId: string | null;
    canvasZoom: number;
}

// Drag & Drop
export interface DragData {
    componentType: string;
    meta: ComponentMeta;
}

// Plugin Settings
export interface ComponentsSettings {
    enableVisualEditor: boolean;
    defaultComponentStyle: 'light' | 'dark' | 'auto';
    customComponentsPath: string;
    // Dashboard settings
    showOnStartup: boolean;
    dashboardColumns: number;
}

export const DEFAULT_SETTINGS: ComponentsSettings = {
    enableVisualEditor: true,
    defaultComponentStyle: 'auto',
    customComponentsPath: 'components',
    showOnStartup: false,
    dashboardColumns: 4
};
