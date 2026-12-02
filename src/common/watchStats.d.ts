type WatchStatsType = { titles: number, hours: number };
type WatchStats = {
    titles: number,
    completed: number,
    hours: number,
    thisYear: number,
    byType: Record<string, WatchStatsType>,
    months: { key: string, date: Date, titles: number, hours: number }[],
    top: { id: string, name: string, type: string, hours: number }[],
};
export function readItems(storage?: Storage): LibraryItem[];
export function computeStats(items: LibraryItem[], now?: Date): WatchStats;
export function formatHours(hours: number): string;
