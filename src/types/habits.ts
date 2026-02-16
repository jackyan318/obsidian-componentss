// Habit Types - 习惯追踪数据模型

export interface Habit {
    id: string;
    name: string;
    description?: string;
    icon: string;
    color: string;
    frequency: 'daily' | 'weekly' | 'custom';
    customDays?: number[];  // 0=Sunday, 6=Saturday
    target: number;         // Target count per period
    unit?: string;
    reminder?: {
        enabled: boolean;
        time: string;       // HH:mm format
    };
    startDate: string;
    archived: boolean;
    order: number;
    createdAt: string;
}

export interface HabitRecord {
    id: string;
    habitId: string;
    date: string;           // YYYY-MM-DD
    value: number;
    completed: boolean;
    note?: string;
    timestamp: string;
}

export interface HabitStats {
    habitId: string;
    currentStreak: number;
    longestStreak: number;
    totalCompleted: number;
    totalDays: number;
    completionRate: number;
    lastCompleted?: string;
}

export interface HabitState {
    habits: Habit[];
    records: HabitRecord[];
}

// Default values
export const DEFAULT_HABIT_COLOR = '#7C3AED';

export const HABIT_ICONS = [
    { icon: '🏃', name: '运动' },
    { icon: '📚', name: '阅读' },
    { icon: '🧘', name: '冥想' },
    { icon: '💧', name: '喝水' },
    { icon: '🥗', name: '健康饮食' },
    { icon: '💤', name: '睡眠' },
    { icon: '✍️', name: '写作' },
    { icon: '🎯', name: '目标' },
    { icon: '💪', name: '锻炼' },
    { icon: '🧠', name: '学习' },
    { icon: '🌿', name: '自然' },
    { icon: '🎨', name: '创作' },
    { icon: '🎵', name: '音乐' },
    { icon: '💻', name: '编程' },
    { icon: '📱', name: '数字排毒' },
];

export const HABIT_COLORS = [
    '#7C3AED', // Purple
    '#3B82F6', // Blue
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#EF4444', // Red
    '#EC4899', // Pink
    '#06B6D4', // Cyan
    '#8B5CF6', // Violet
    '#F97316', // Orange
    '#14B8A6', // Teal
];
