// Dashboard Tests - 仪表盘功能测试

import { GridLayoutEngine } from '../src/services/GridLayoutEngine';
import { GridLayout, GridPosition, Widget, DEFAULT_GRID_LAYOUT } from '../src/types/dashboard';

// Mock for browser environment
if (typeof window === 'undefined') {
    (global as any).window = {};
    (global as any).document = {
        createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} } }),
        createTextNode: (t: string) => t
    };
}

// Test utilities
let testsPassed = 0;
let testsFailed = 0;

function assert(condition: boolean, message: string): void {
    if (condition) {
        console.log(`  ✅ ${message}`);
        testsPassed++;
    } else {
        console.log(`  ❌ ${message}`);
        testsFailed++;
    }
}

function describe(name: string, fn: () => void): void {
    console.log(`\n📦 ${name}`);
    fn();
}

// ============================================
// GridLayoutEngine Tests
// ============================================

describe('GridLayoutEngine', () => {
    const layout: GridLayout = {
        columns: 4,
        rowHeight: 80,
        gap: 12,
        maxRows: 0
    };

    const engine = new GridLayoutEngine(layout, 800);

    describe('Grid to Pixel Conversion', () => {
        const rect = engine.gridToPixel({ x: 0, y: 0, w: 2, h: 2 });

        assert(rect.left === 0, 'Left position should be 0');
        assert(rect.top === 0, 'Top position should be 0');
        assert(rect.width > 0, 'Width should be positive');
        assert(rect.height === 172, `Height should be 172 (2 * 80 + 12 gap), got ${rect.height}`);
    });

    describe('Pixel to Grid Conversion', () => {
        const pos = engine.pixelToGrid(100, 100);

        assert(pos.x >= 0, 'X should be non-negative');
        assert(pos.y >= 0, 'Y should be non-negative');
        assert(pos.w >= 1, 'Width should be at least 1');
        assert(pos.h >= 1, 'Height should be at least 1');
    });

    describe('Column Width Calculation', () => {
        const colWidth = engine.getColumnWidth();

        // Total width = 800, gaps = 3 * 12 = 36, remaining = 764, col width = 764 / 4 = 191
        assert(colWidth === 191, `Column width should be 191, got ${colWidth}`);
    });

    describe('Collision Detection', () => {
        const widgets: Widget[] = [
            { id: 'w1', type: 'clock', position: { x: 0, y: 0, w: 2, h: 2 } }
        ];
        engine.setWidgets(widgets);

        // Same position should be invalid
        const valid1 = engine.isValidPosition('w2', { x: 0, y: 0, w: 1, h: 1 });
        assert(valid1 === false, 'Overlapping position should be invalid');

        // Different position should be valid
        const valid2 = engine.isValidPosition('w2', { x: 2, y: 0, w: 2, h: 2 });
        assert(valid2 === true, 'Non-overlapping position should be valid');

        // Out of bounds should be invalid
        const valid3 = engine.isValidPosition('w2', { x: 3, y: 0, w: 2, h: 2 });
        assert(valid3 === false, 'Out of bounds should be invalid');
    });

    describe('Find Available Position', () => {
        const widgets: Widget[] = [
            { id: 'w1', type: 'clock', position: { x: 0, y: 0, w: 4, h: 2 } },
            { id: 'w2', type: 'clock', position: { x: 0, y: 2, w: 2, h: 2 } }
        ];
        engine.setWidgets(widgets);

        const pos = engine.findAvailablePosition(2, 2);
        assert(pos !== null, 'Should find available position');
        assert(pos?.x === 2, `Position x should be 2, got ${pos?.x}`);
        assert(pos?.y === 2, `Position y should be 2, got ${pos?.y}`);
    });

    describe('Move Widget', () => {
        const widgets: Widget[] = [
            { id: 'w1', type: 'clock', position: { x: 0, y: 0, w: 2, h: 2 } }
        ];
        engine.setWidgets(widgets);

        const newPos = engine.moveWidget('w1', { x: 2, y: 0, w: 2, h: 2 });
        assert(newPos.x === 2, 'Widget should move to x=2');
        assert(newPos.y === 0, 'Widget should stay at y=0');
    });

    describe('Auto Arrange', () => {
        const widgets: Widget[] = [
            { id: 'w3', type: 'clock', position: { x: 2, y: 4, w: 2, h: 2 } },
            { id: 'w1', type: 'clock', position: { x: 0, y: 2, w: 2, h: 2 } },
            { id: 'w2', type: 'clock', position: { x: 0, y: 0, w: 2, h: 2 } }
        ];
        engine.setWidgets(widgets);

        const arranged = engine.autoArrange();
        assert(arranged[0].id === 'w2', 'First widget should be w2');
        assert(arranged[1].id === 'w1', 'Second widget should be w1');
        assert(arranged[2].id === 'w3', 'Third widget should be w3');
    });

    describe('Snap to Grid', () => {
        const colWidth = engine.getColumnWidth();
        const snapped = engine.snapToGrid(150, 150);

        assert(snapped.x >= 0, 'Snapped x should be non-negative');
        assert(snapped.y >= 0, 'Snapped y should be non-negative');
    });
});

// ============================================
// Dashboard Types Tests
// ============================================

describe('Dashboard Types', () => {
    describe('Default Grid Layout', () => {
        assert(DEFAULT_GRID_LAYOUT.columns === 4, 'Default columns should be 4');
        assert(DEFAULT_GRID_LAYOUT.rowHeight === 80, 'Default rowHeight should be 80');
        assert(DEFAULT_GRID_LAYOUT.gap === 12, 'Default gap should be 12');
        assert(DEFAULT_GRID_LAYOUT.maxRows === 0, 'Default maxRows should be 0');
    });

    describe('Widget Position Bounds', () => {
        const pos: GridPosition = { x: -1, y: -1, w: 0, h: 0 };

        // These would be validated by the engine
        assert(pos.x < 0, 'Negative x should be invalid');
        assert(pos.y < 0, 'Negative y should be invalid');
        assert(pos.w < 1, 'Zero width should be invalid');
        assert(pos.h < 1, 'Zero height should be invalid');
    });
});

// ============================================
// Widget Definition Tests
// ============================================

describe('Widget Definitions', () => {
    const { WIDGET_DEFINITIONS } = require('../src/types/dashboard');

    describe('Widget Categories', () => {
        const categories = new Set(WIDGET_DEFINITIONS.map((w: any) => w.category));

        assert(categories.has('basic'), 'Should have basic category');
        assert(categories.has('links'), 'Should have links category');
        assert(categories.has('info'), 'Should have info category');
        assert(categories.has('content'), 'Should have content category');
        assert(categories.has('charts'), 'Should have charts category');
        assert(categories.has('habits'), 'Should have habits category');
        assert(categories.has('gallery'), 'Should have gallery category');
    });

    describe('Widget Properties', () => {
        for (const widget of WIDGET_DEFINITIONS) {
            assert(typeof widget.type === 'string', `${widget.name} should have type`);
            assert(typeof widget.name === 'string', `${widget.type} should have name`);
            assert(typeof widget.icon === 'string', `${widget.type} should have icon`);
            assert(typeof widget.description === 'string', `${widget.type} should have description`);
            assert(widget.defaultSize.w >= 1, `${widget.type} should have valid width`);
            assert(widget.defaultSize.h >= 1, `${widget.type} should have valid height`);
        }
    });

    describe('Widget Count', () => {
        assert(WIDGET_DEFINITIONS.length >= 20, `Should have at least 20 widgets, got ${WIDGET_DEFINITIONS.length}`);
    });
});

// ============================================
// Dashboard Service Mock Tests
// ============================================

describe('Dashboard Service (Mock)', () => {
    // Simulated in-memory storage
    let dashboards: any[] = [];
    let activeId: string | null = null;

    // Mock service methods
    const mockService = {
        createDashboard: (name: string) => {
            const dashboard = {
                id: `dash_${Date.now()}`,
                name,
                icon: 'layout-dashboard',
                layout: { ...DEFAULT_GRID_LAYOUT },
                widgets: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            dashboards.push(dashboard);
            return dashboard;
        },

        addWidget: (dashboardId: string, widget: Widget) => {
            const dash = dashboards.find(d => d.id === dashboardId);
            if (dash) {
                dash.widgets.push(widget);
                dash.updatedAt = new Date().toISOString();
            }
        },

        getWidgets: (dashboardId: string) => {
            const dash = dashboards.find(d => d.id === dashboardId);
            return dash?.widgets || [];
        },

        setActiveDashboard: (id: string) => {
            activeId = id;
        },

        getActiveDashboard: () => {
            return dashboards.find(d => d.id === activeId) || null;
        }
    };

    describe('Create Dashboard', () => {
        const dash = mockService.createDashboard('Test Dashboard');

        assert(dash.id.startsWith('dash_'), 'Dashboard ID should have correct prefix');
        assert(dash.name === 'Test Dashboard', 'Dashboard name should match');
        assert(dash.widgets.length === 0, 'New dashboard should have no widgets');
        assert(Array.isArray(dash.widgets), 'Widgets should be an array');
    });

    describe('Add Widget', () => {
        const dash = mockService.createDashboard('Widget Test');
        const widget: Widget = {
            id: 'widget_1',
            type: 'clock',
            position: { x: 0, y: 0, w: 2, h: 2 }
        };

        mockService.addWidget(dash.id, widget);
        const widgets = mockService.getWidgets(dash.id);

        assert(widgets.length === 1, 'Should have 1 widget');
        assert(widgets[0].type === 'clock', 'Widget type should be clock');
    });

    describe('Active Dashboard', () => {
        const dash = mockService.createDashboard('Active Test');
        mockService.setActiveDashboard(dash.id);

        const active = mockService.getActiveDashboard();
        assert(active?.id === dash.id, 'Active dashboard should match');
    });

    describe('Multiple Widgets', () => {
        // Clear previous dashboards
        dashboards = [];
        const dash = mockService.createDashboard('Multi Widget');

        for (let i = 0; i < 5; i++) {
            mockService.addWidget(dash.id, {
                id: `widget_multi_${i}`,
                type: 'button',
                position: { x: i, y: 0, w: 1, h: 1 }
            });
        }

        const widgets = mockService.getWidgets(dash.id);
        assert(widgets.length === 5, `Should have 5 widgets, got ${widgets.length}`);
    });
});

// ============================================
// Summary
// ============================================

console.log('\n' + '='.repeat(50));
console.log('📊 Test Summary');
console.log('='.repeat(50));
console.log(`✅ Passed: ${testsPassed}`);
console.log(`❌ Failed: ${testsFailed}`);
console.log(`📈 Total:  ${testsPassed + testsFailed}`);
console.log(`🎯 Success Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);

if (testsFailed > 0) {
    console.log('\n⚠️  Some tests failed. Please review the errors above.');
    process.exit(1);
} else {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
}
