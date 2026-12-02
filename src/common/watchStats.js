// Copyright (C) 2017-2026 Smart code 203358507

// Personal statistics from the library the core keeps on this device
// (`library` + `library_recent` buckets; items you watched but did not add
// are kept too, flagged temp). Watch time is the core's overallTimeWatched.

const BUCKETS = ['library', 'library_recent'];
const HOUR_MS = 60 * 60 * 1000;

const readItems = (storage = globalThis.localStorage) => {
    const byId = new Map();
    BUCKETS.forEach((key) => {
        try {
            const bucket = JSON.parse(storage?.getItem(key) ?? 'null');
            Object.values(bucket?.items ?? {}).forEach((item) => {
                if (!item || typeof item._id !== 'string') return;
                const known = byId.get(item._id);
                if (!known || Date.parse(item._mtime) > Date.parse(known._mtime)) byId.set(item._id, item);
            });
        } catch {
            // unreadable bucket
        }
    });
    return Array.from(byId.values());
};

const watchedMs = (item) => {
    const value = item?.state?.overallTimeWatched;
    return Number.isFinite(value) && value > 0 ? value : 0;
};

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const computeStats = (items, now = new Date()) => {
    const watched = items.filter((item) => watchedMs(item) > 0 || item?.state?.timesWatched > 0 || item?.state?.flaggedWatched > 0);
    const byType = {};
    watched.forEach((item) => {
        const type = ['movie', 'series', 'tv'].includes(item.type) ? item.type : 'other';
        byType[type] = byType[type] ?? { titles: 0, hours: 0 };
        byType[type].titles += 1;
        byType[type].hours += watchedMs(item) / HOUR_MS;
    });

    // Last 12 months, by the month each title was last watched.
    const months = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
        return { key: monthKey(date), date, titles: 0, hours: 0 };
    });
    const year = now.getFullYear();
    let thisYear = 0;
    watched.forEach((item) => {
        const last = new Date(item.state?.lastWatched);
        if (Number.isNaN(last.getTime())) return;
        if (last.getFullYear() === year) thisYear += 1;
        const month = months.find(({ key }) => key === monthKey(last));
        if (month) {
            month.titles += 1;
            month.hours += watchedMs(item) / HOUR_MS;
        }
    });

    const top = watched
        .filter((item) => watchedMs(item) > 0)
        .sort((a, b) => watchedMs(b) - watchedMs(a))
        .slice(0, 10)
        .map((item) => ({ id: item._id, name: item.name, type: item.type, hours: watchedMs(item) / HOUR_MS }));

    return {
        titles: watched.length,
        completed: watched.filter((item) => item.state?.timesWatched > 0 || item.state?.flaggedWatched > 0).length,
        hours: watched.reduce((sum, item) => sum + watchedMs(item), 0) / HOUR_MS,
        thisYear,
        byType,
        months,
        top,
    };
};

const formatHours = (hours) => {
    if (hours >= 10) return `${Math.round(hours)} h`;
    if (hours >= 1) return `${hours.toFixed(1)} h`;
    return `${Math.round(hours * 60)} min`;
};

module.exports = { readItems, computeStats, formatHours };
