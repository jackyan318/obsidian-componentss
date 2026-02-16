// Habit Service - 习惯追踪服务

import { App, Plugin, Notice } from 'obsidian';
import { Habit, HabitRecord, HabitStats, HabitState, DEFAULT_HABIT_COLOR } from '../types/habits';

const HABITS_FILE = 'habits.json';
const RECORDS_FILE = 'habit-records.json';

export class HabitService {
    private app: App;
    private plugin: Plugin;
    private state: HabitState;
    private dataPath: string;
    private saveTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor(app: App, plugin: Plugin) {
        this.app = app;
        this.plugin = plugin;
        this.dataPath = plugin.manifest.dir || '';
        this.state = {
            habits: [],
            records: []
        };
    }

    async initialize(): Promise<void> {
        await this.load();
    }

    private async load(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;
            const habitsPath = `${this.dataPath}/${HABITS_FILE}`;
            const recordsPath = `${this.dataPath}/${RECORDS_FILE}`;

            // Load habits
            if (await adapter.exists(habitsPath)) {
                const content = await adapter.read(habitsPath);
                const data = JSON.parse(content);
                this.state.habits = data.habits || [];
            }

            // Load records
            if (await adapter.exists(recordsPath)) {
                const content = await adapter.read(recordsPath);
                const data = JSON.parse(content);
                this.state.records = data.records || [];
            }
        } catch (e) {
            console.error('Failed to load habits:', e);
            this.state = { habits: [], records: [] };
        }
    }

    private async save(): Promise<void> {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
        }
        this.saveTimeout = setTimeout(() => this._saveNow(), 500);
    }

    private async _saveNow(): Promise<void> {
        try {
            const adapter = this.app.vault.adapter;

            await adapter.write(
                `${this.dataPath}/${HABITS_FILE}`,
                JSON.stringify({ habits: this.state.habits }, null, 2)
            );

            await adapter.write(
                `${this.dataPath}/${RECORDS_FILE}`,
                JSON.stringify({ records: this.state.records }, null, 2)
            );
        } catch (e) {
            console.error('Failed to save habits:', e);
        }
    }

    // === Habit CRUD ===

    getHabits(includeArchived: boolean = false): Habit[] {
        return includeArchived
            ? this.state.habits
            : this.state.habits.filter(h => !h.archived);
    }

    getHabit(id: string): Habit | undefined {
        return this.state.habits.find(h => h.id === id);
    }

    createHabit(data: Partial<Habit>): Habit {
        const now = new Date().toISOString();
        const habit: Habit = {
            id: `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: data.name || 'New Habit',
            description: data.description,
            icon: data.icon || '🎯',
            color: data.color || DEFAULT_HABIT_COLOR,
            frequency: data.frequency || 'daily',
            customDays: data.customDays,
            target: data.target || 1,
            unit: data.unit,
            reminder: data.reminder,
            startDate: data.startDate || new Date().toISOString().split('T')[0],
            archived: false,
            order: this.state.habits.length,
            createdAt: now
        };

        this.state.habits.push(habit);
        this.save();
        return habit;
    }

    updateHabit(id: string, updates: Partial<Habit>): Habit | undefined {
        const index = this.state.habits.findIndex(h => h.id === id);
        if (index !== -1) {
            this.state.habits[index] = {
                ...this.state.habits[index],
                ...updates
            };
            this.save();
            return this.state.habits[index];
        }
        return undefined;
    }

    deleteHabit(id: string): boolean {
        const index = this.state.habits.findIndex(h => h.id === id);
        if (index !== -1) {
            this.state.habits.splice(index, 1);
            // Also delete related records
            this.state.records = this.state.records.filter(r => r.habitId !== id);
            this.save();
            return true;
        }
        return false;
    }

    archiveHabit(id: string): void {
        this.updateHabit(id, { archived: true });
    }

    unarchiveHabit(id: string): void {
        this.updateHabit(id, { archived: false });
    }

    reorderHabits(habitIds: string[]): void {
        for (let i = 0; i < habitIds.length; i++) {
            const habit = this.state.habits.find(h => h.id === habitIds[i]);
            if (habit) {
                habit.order = i;
            }
        }
        this.save();
    }

    // === Record Operations ===

    getRecords(habitId?: string, date?: string): HabitRecord[] {
        let records = this.state.records;

        if (habitId) {
            records = records.filter(r => r.habitId === habitId);
        }
        if (date) {
            records = records.filter(r => r.date === date);
        }

        return records;
    }

    getRecord(habitId: string, date: string): HabitRecord | undefined {
        return this.state.records.find(r => r.habitId === habitId && r.date === date);
    }

    getTodayRecords(): HabitRecord[] {
        const today = new Date().toISOString().split('T')[0];
        return this.getRecords(undefined, today);
    }

    logHabit(habitId: string, value: number = 1, note?: string): HabitRecord {
        const today = new Date().toISOString().split('T')[0];
        const habit = this.getHabit(habitId);

        // Check if record already exists
        let record = this.getRecord(habitId, today);

        if (record) {
            // Update existing record
            record.value = value;
            record.completed = habit ? value >= habit.target : value > 0;
            record.note = note;
            record.timestamp = new Date().toISOString();
        } else {
            // Create new record
            record = {
                id: `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                habitId,
                date: today,
                value,
                completed: habit ? value >= habit.target : value > 0,
                note,
                timestamp: new Date().toISOString()
            };
            this.state.records.push(record);
        }

        this.save();
        return record;
    }

    incrementHabit(habitId: string, delta: number = 1): HabitRecord {
        const today = new Date().toISOString().split('T')[0];
        const current = this.getRecord(habitId, today);
        const newValue = (current?.value || 0) + delta;
        return this.logHabit(habitId, Math.max(0, newValue), current?.note);
    }

    toggleHabit(habitId: string): HabitRecord {
        const today = new Date().toISOString().split('T')[0];
        const current = this.getRecord(habitId, today);

        if (current?.completed) {
            return this.logHabit(habitId, 0);
        } else {
            const habit = this.getHabit(habitId);
            return this.logHabit(habitId, habit?.target || 1);
        }
    }

    deleteRecord(recordId: string): void {
        this.state.records = this.state.records.filter(r => r.id !== recordId);
        this.save();
    }

    // === Statistics ===

    getStats(habitId: string): HabitStats {
        const habit = this.getHabit(habitId);
        const records = this.getRecords(habitId).sort((a, b) =>
            new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        // Calculate streaks
        let currentStreak = 0;
        let longestStreak = 0;
        let tempStreak = 0;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Sort records by date descending for current streak
        const sortedRecords = [...records].sort((a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );

        // Current streak
        for (let i = 0; i < sortedRecords.length; i++) {
            const record = sortedRecords[i];
            const recordDate = new Date(record.date);
            recordDate.setHours(0, 0, 0, 0);

            const expectedDate = new Date(today);
            expectedDate.setDate(expectedDate.getDate() - i);

            if (record.completed && recordDate.getTime() === expectedDate.getTime()) {
                currentStreak++;
            } else if (!record.completed && i === 0) {
                // Today not completed, check yesterday
                continue;
            } else {
                break;
            }
        }

        // Longest streak
        for (const record of records) {
            if (record.completed) {
                tempStreak++;
                longestStreak = Math.max(longestStreak, tempStreak);
            } else {
                tempStreak = 0;
            }
        }

        // Total completed and completion rate
        const totalCompleted = records.filter(r => r.completed).length;
        const totalDays = records.length;
        const completionRate = totalDays > 0 ? (totalCompleted / totalDays) * 100 : 0;

        // Last completed
        const lastCompleted = sortedRecords.find(r => r.completed)?.date;

        return {
            habitId,
            currentStreak,
            longestStreak,
            totalCompleted,
            totalDays,
            completionRate,
            lastCompleted
        };
    }

    getAllStats(): Map<string, HabitStats> {
        const stats = new Map<string, HabitStats>();
        for (const habit of this.state.habits) {
            stats.set(habit.id, this.getStats(habit.id));
        }
        return stats;
    }

    // === Date Helpers ===

    getRecordsForMonth(habitId: string, year: number, month: number): Map<string, HabitRecord> {
        const records = new Map<string, HabitRecord>();
        const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;

        for (const record of this.state.records) {
            if (record.habitId === habitId && record.date.startsWith(prefix)) {
                records.set(record.date, record);
            }
        }

        return records;
    }

    getRecordsForWeek(habitId: string, date?: Date): HabitRecord[] {
        const targetDate = date || new Date();
        const dayOfWeek = targetDate.getDay();
        const startOfWeek = new Date(targetDate);
        startOfWeek.setDate(targetDate.getDate() - dayOfWeek);

        const records: HabitRecord[] = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const record = this.getRecord(habitId, dateStr);
            if (record) {
                records.push(record);
            }
        }

        return records;
    }

    // === Export ===

    exportData(): string {
        return JSON.stringify(this.state, null, 2);
    }

    async importData(json: string): Promise<boolean> {
        try {
            const data = JSON.parse(json);
            if (data.habits && Array.isArray(data.habits)) {
                this.state.habits = data.habits;
            }
            if (data.records && Array.isArray(data.records)) {
                this.state.records = data.records;
            }
            await this._saveNow();
            return true;
        } catch (e) {
            console.error('Failed to import habit data:', e);
            return false;
        }
    }
}
