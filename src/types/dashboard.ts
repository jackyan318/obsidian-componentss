// Dashboard Types - 仪表盘数据模型

export interface GridPosition {
    x: number;  // 列位置 (0-based)
    y: number;  // 行位置 (0-based)
    w: number;  // 宽度 (列数)
    h: number;  // 高度 (行数)
}

export interface GridLayout {
    columns: number;       // 总列数 (1-12)
    rowHeight: number;     // 每行高度 (px)
    gap: number;           // 间距 (px)
    maxRows: number;       // 最大行数 (0 = 无限制)
}

export interface WidgetStyle {
    background?: string;
    borderRadius?: number;
    shadow?: 'none' | 'small' | 'medium' | 'large';
    border?: string;
}

export interface Widget {
    id: string;
    type: string;
    title?: string;
    position: GridPosition;
    props?: Record<string, any>;
    style?: WidgetStyle;
}

export interface Dashboard {
    id: string;
    name: string;
    icon?: string;
    layout: GridLayout;
    widgets: Widget[];
    settings?: DashboardSettings;
    createdAt: string;
    updatedAt: string;
}

export interface DashboardSettings {
    showTitle?: boolean;
    background?: string;
    autoRefresh?: number;  // seconds
    fullWidth?: boolean;
}

export interface DashboardState {
    dashboards: Dashboard[];
    activeDashboardId: string | null;
    defaultDashboardId: string | null;
}

// Drag State
export interface DragState {
    isDragging: boolean;
    widgetId: string | null;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    mode: 'move' | 'resize';
    resizeHandle?: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
}

// Grid Calculator Result
export interface GridRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

// Default layouts
export const DEFAULT_GRID_LAYOUT: GridLayout = {
    columns: 4,
    rowHeight: 80,
    gap: 12,
    maxRows: 0
};

export const DEFAULT_DASHBOARD_SETTINGS: DashboardSettings = {
    showTitle: true,
    background: 'transparent',
    fullWidth: false
};

// Widget type definitions for the palette
export interface WidgetDefinition {
    type: string;
    name: string;
    icon: string;
    category: WidgetCategory;
    description: string;
    defaultProps?: Record<string, any>;
    defaultSize: { w: number; h: number };
}

export type WidgetCategory = 'basic' | 'links' | 'info' | 'content' | 'charts' | 'habits' | 'gallery';

// Available widget types
export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
    // Basic
    { type: 'clock', name: 'Clock', icon: 'clock', category: 'basic', description: 'Display current time', defaultSize: { w: 2, h: 2 } },
    { type: 'button', name: 'Button', icon: 'square', category: 'basic', description: 'Interactive button', defaultSize: { w: 1, h: 1 } },
    { type: 'card', name: 'Card', icon: 'layout', category: 'basic', description: 'Card container', defaultSize: { w: 2, h: 2 } },
    { type: 'quote', name: 'Quote', icon: 'quote', category: 'basic', description: 'Daily quote', defaultSize: { w: 2, h: 1 } },

    // Links
    { type: 'quicklinks', name: 'Quick Links', icon: 'link', category: 'links', description: 'Quick navigation links', defaultSize: { w: 2, h: 2 } },
    { type: 'recent', name: 'Recent Files', icon: 'history', category: 'links', description: 'Recently opened files', defaultSize: { w: 2, h: 3 } },
    { type: 'favorites', name: 'Favorites', icon: 'star', category: 'links', description: 'Favorite notes', defaultSize: { w: 2, h: 2 } },

    // Info
    { type: 'weather', name: 'Weather', icon: 'cloud', category: 'info', description: 'Weather information', defaultSize: { w: 2, h: 2 } },
    { type: 'notes', name: 'Notes Preview', icon: 'file-text', category: 'info', description: 'Preview a note', defaultSize: { w: 3, h: 3 } },
    { type: 'search', name: 'Search', icon: 'search', category: 'info', description: 'Quick search box', defaultSize: { w: 2, h: 1 } },

    // Content
    { type: 'calendar', name: 'Calendar', icon: 'calendar', category: 'content', description: 'Monthly calendar', defaultSize: { w: 3, h: 3 } },
    { type: 'timeline', name: 'Timeline', icon: 'trending-up', category: 'content', description: 'Timeline display', defaultSize: { w: 3, h: 3 } },
    { type: 'tasklist', name: 'Task List', icon: 'check-square', category: 'content', description: 'Task checklist', defaultSize: { w: 2, h: 3 } },
    { type: 'markdown', name: 'Markdown', icon: 'file', category: 'content', description: 'Markdown content', defaultSize: { w: 3, h: 2 } },

    // Charts
    { type: 'chart', name: 'Chart', icon: 'bar-chart', category: 'charts', description: 'Data chart', defaultSize: { w: 3, h: 2 } },
    { type: 'table', name: 'Table', icon: 'table', category: 'charts', description: 'Data table', defaultSize: { w: 3, h: 3 } },
    { type: 'stats', name: 'Stats', icon: 'pie-chart', category: 'charts', description: 'Statistics cards', defaultSize: { w: 3, h: 2 } },
    { type: 'progress', name: 'Progress', icon: 'activity', category: 'charts', description: 'Progress indicator', defaultSize: { w: 2, h: 1 } },

    // Habits
    { type: 'habittracker', name: 'Habit Tracker', icon: 'target', category: 'habits', description: 'Daily habit tracking', defaultSize: { w: 3, h: 3 } },
    { type: 'streak', name: 'Streak Calendar', icon: 'flame', category: 'habits', description: 'Habit streak heatmap', defaultSize: { w: 4, h: 3 } },
    { type: 'weeklystats', name: 'Weekly Stats', icon: 'bar-chart-2', category: 'habits', description: 'Weekly statistics', defaultSize: { w: 3, h: 2 } },

    // Gallery
    { type: 'gallery', name: 'Gallery', icon: 'image', category: 'gallery', description: 'Image waterfall', defaultSize: { w: 4, h: 4 } },
    { type: 'recentimages', name: 'Recent Images', icon: 'image', category: 'gallery', description: 'Recently added images', defaultSize: { w: 3, h: 3 } },
];
