// Utility functions

export function createElement(tag: string, className?: string, attributes?: Record<string, string>): HTMLElement {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (attributes) {
        for (const [key, value] of Object.entries(attributes)) {
            el.setAttribute(key, value);
        }
    }
    return el;
}

export function formatDateTime(date: Date): string {
    return date.toLocaleString();
}

export function formatDate(date: Date): string {
    return date.toLocaleDateString();
}

export function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): (...args: Parameters<T>) => void {
    let timeout: ReturnType<typeof setTimeout>;
    return (...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), delay);
    };
}

export function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

export function generateId(prefix: string = 'id'): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// CSS variable helper for theme compatibility
export function getCssVar(name: string): string {
    return getComputedStyle(document.body).getPropertyValue(name).trim();
}

export function setCssVar(name: string, value: string): void {
    document.body.style.setProperty(name, value);
}

// Event helpers
export function on<K extends keyof HTMLElementEventMap>(
    el: HTMLElement,
    event: K,
    handler: (e: HTMLElementEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions
): void {
    el.addEventListener(event, handler, options);
}

export function off<K extends keyof HTMLElementEventMap>(
    el: HTMLElement,
    event: K,
    handler: (e: HTMLElementEventMap[K]) => void,
    options?: boolean | EventListenerOptions
): void {
    el.removeEventListener(event, handler, options);
}

// Color utilities
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

export function rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}
