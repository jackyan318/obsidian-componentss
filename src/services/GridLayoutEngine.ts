// Grid Layout Engine - 网格布局引擎

import { GridLayout, GridPosition, GridRect, Widget } from '../types/dashboard';

export class GridLayoutEngine {
    private layout: GridLayout;
    private containerWidth: number;
    private widgets: Widget[] = [];

    constructor(layout: GridLayout, containerWidth: number = 1200) {
        this.layout = layout;
        this.containerWidth = containerWidth;
    }

    // Update layout settings
    setLayout(layout: GridLayout): void {
        this.layout = layout;
    }

    // Update container width
    setContainerWidth(width: number): void {
        this.containerWidth = width;
    }

    // Set widgets
    setWidgets(widgets: Widget[]): void {
        this.widgets = widgets;
    }

    // Calculate column width
    getColumnWidth(): number {
        const { columns, gap } = this.layout;
        const totalGap = (columns - 1) * gap;
        return (this.containerWidth - totalGap) / columns;
    }

    // Convert grid position to pixel rect
    gridToPixel(position: GridPosition): GridRect {
        const { gap, rowHeight } = this.layout;
        const colWidth = this.getColumnWidth();

        return {
            left: position.x * (colWidth + gap),
            top: position.y * (rowHeight + gap),
            width: position.w * colWidth + (position.w - 1) * gap,
            height: position.h * rowHeight + (position.h - 1) * gap
        };
    }

    // Convert pixel position to grid position
    pixelToGrid(left: number, top: number, width?: number, height?: number): GridPosition {
        const { gap, rowHeight, columns } = this.layout;
        const colWidth = this.getColumnWidth();

        const x = Math.round(left / (colWidth + gap));
        const y = Math.round(top / (rowHeight + gap));

        let w = 1;
        let h = 1;

        if (width !== undefined) {
            w = Math.round((width + gap) / (colWidth + gap));
        }
        if (height !== undefined) {
            h = Math.round((height + gap) / (rowHeight + gap));
        }

        // Clamp values
        return {
            x: Math.max(0, Math.min(x, columns - 1)),
            y: Math.max(0, y),
            w: Math.max(1, Math.min(w, columns)),
            h: Math.max(1, h)
        };
    }

    // Check if position is valid (no overlap)
    isValidPosition(widgetId: string, position: GridPosition): boolean {
        const { columns } = this.layout;

        // Check bounds
        if (position.x < 0 || position.y < 0) return false;
        if (position.x + position.w > columns) return false;
        if (position.w < 1 || position.h < 1) return false;

        // Check overlap with other widgets
        for (const widget of this.widgets) {
            if (widget.id === widgetId) continue;
            if (this.overlaps(position, widget.position)) {
                return false;
            }
        }

        return true;
    }

    // Check if two positions overlap
    private overlaps(a: GridPosition, b: GridPosition): boolean {
        return !(
            a.x + a.w <= b.x ||
            b.x + b.w <= a.x ||
            a.y + a.h <= b.y ||
            b.y + b.h <= a.y
        );
    }

    // Find first available position for a widget
    findAvailablePosition(width: number, height: number, excludeId?: string): GridPosition | null {
        const { columns, maxRows } = this.layout;
        const maxY = maxRows > 0 ? maxRows : 100;

        for (let y = 0; y < maxY; y++) {
            for (let x = 0; x <= columns - width; x++) {
                const position: GridPosition = { x, y, w: width, h: height };
                if (this.isValidPosition(excludeId || '', position)) {
                    return position;
                }
            }
        }

        return null;
    }

    // Auto-arrange widgets to fill gaps
    autoArrange(): Widget[] {
        const { columns } = this.layout;
        const arranged: Widget[] = [];
        const grid: boolean[][] = [];

        // Sort widgets by position (top-left first)
        const sorted = [...this.widgets].sort((a, b) => {
            if (a.position.y !== b.position.y) return a.position.y - b.position.y;
            return a.position.x - b.position.x;
        });

        for (const widget of sorted) {
            let placed = false;

            // Find first available spot
            for (let y = 0; y < 100 && !placed; y++) {
                for (let x = 0; x <= columns - widget.position.w && !placed; x++) {
                    const newPos: GridPosition = {
                        x,
                        y,
                        w: widget.position.w,
                        h: widget.position.h
                    };

                    if (this.canPlaceInGrid(grid, newPos)) {
                        arranged.push({
                            ...widget,
                            position: newPos
                        });
                        this.markGrid(grid, newPos);
                        placed = true;
                    }
                }
            }

            if (!placed) {
                arranged.push(widget);
            }
        }

        return arranged;
    }

    private canPlaceInGrid(grid: boolean[][], pos: GridPosition): boolean {
        for (let y = pos.y; y < pos.y + pos.h; y++) {
            for (let x = pos.x; x < pos.x + pos.w; x++) {
                if (grid[y]?.[x]) return false;
            }
        }
        return true;
    }

    private markGrid(grid: boolean[][], pos: GridPosition): void {
        for (let y = pos.y; y < pos.y + pos.h; y++) {
            if (!grid[y]) grid[y] = [];
            for (let x = pos.x; x < pos.x + pos.w; x++) {
                grid[y][x] = true;
            }
        }
    }

    // Move widget to new position with collision handling
    moveWidget(widgetId: string, newPosition: GridPosition): GridPosition {
        const { columns } = this.layout;

        // Clamp to bounds
        let x = Math.max(0, newPosition.x);
        let y = Math.max(0, newPosition.y);
        let w = Math.max(1, Math.min(newPosition.w, columns));
        let h = Math.max(1, newPosition.h);

        // Adjust x if widget would go out of bounds
        if (x + w > columns) {
            x = columns - w;
        }

        const position: GridPosition = { x, y, w, h };

        // If valid, return it
        if (this.isValidPosition(widgetId, position)) {
            return position;
        }

        // Otherwise, find next valid position
        const validPos = this.findAvailablePosition(w, h, widgetId);
        return validPos || position;
    }

    // Resize widget
    resizeWidget(widgetId: string, newPosition: GridPosition): GridPosition {
        return this.moveWidget(widgetId, newPosition);
    }

    // Get total height needed for all widgets
    getTotalHeight(): number {
        if (this.widgets.length === 0) return 0;

        let maxY = 0;
        let maxHeight = 0;

        for (const widget of this.widgets) {
            const bottom = widget.position.y + widget.position.h;
            if (bottom > maxY) {
                maxY = bottom;
                maxHeight = widget.position.h;
            }
        }

        const { gap, rowHeight } = this.layout;
        return maxY * (rowHeight + gap) - gap;
    }

    // Get next available Y position
    getNextY(): number {
        if (this.widgets.length === 0) return 0;

        let maxY = 0;
        for (const widget of this.widgets) {
            const bottom = widget.position.y + widget.position.h;
            if (bottom > maxY) maxY = bottom;
        }

        return maxY;
    }

    // Snap position to grid
    snapToGrid(left: number, top: number): { x: number; y: number } {
        const { gap, rowHeight } = this.layout;
        const colWidth = this.getColumnWidth();

        return {
            x: Math.round(left / (colWidth + gap)) * (colWidth + gap),
            y: Math.round(top / (rowHeight + gap)) * (rowHeight + gap)
        };
    }

    // Compact layout (remove empty rows)
    compact(): Widget[] {
        return this.autoArrange();
    }
}
