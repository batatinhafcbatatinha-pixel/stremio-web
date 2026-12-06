// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useMemo, useRef } from 'react';
import getVisibleChildrenRange from './getVisibleChildrenRange';
import { useRouteActive } from './useRouteFocused';

const debounce: (callback: () => void, wait: number) => { (): void, cancel: () => void } = require('lodash.debounce');

type Props = {
    catalogs: NonNullable<CatalogsWithExtra['catalogs']>,
    loadRange: (range: { start: number, end: number }) => void,
    leadingRows?: number,
    preloadRows?: number,
};

const useVisibleCatalogs = ({ catalogs, loadRange, leadingRows = 0, preloadRows = 0 }: Props) => {
    const active = useRouteActive();
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const catalogRows = useMemo(() => catalogs
        .map((catalog, index) => ({ catalog, index }))
        .filter(({ catalog }) => catalog.content?.type !== 'Err' || catalog.content.content !== 'EmptyContent'), [catalogs]);

    const measure = useCallback(() => {
        if (!active || !scrollContainerRef.current || catalogRows.length === 0) return;

        const range = getVisibleChildrenRange(scrollContainerRef.current);
        if (range === null) return;

        const maxRow = catalogRows.length - 1;
        const firstRow = catalogRows[Math.min(maxRow, Math.max(0, range.start - leadingRows))];
        const lastIndex = Math.min(maxRow, range.end - leadingRows);
        const lastRowIndex = lastIndex < 0 ? firstRow.index - 1 : catalogRows[lastIndex].index;
        const start = Math.max(0, firstRow.index - preloadRows);
        const end = Math.min(catalogs.length - 1, lastRowIndex + preloadRows);
        if (end >= start) loadRange({ start, end });
    }, [active, catalogRows, catalogs.length, leadingRows, preloadRows, loadRange]);

    const onScroll = useMemo(() => debounce(measure, 250), [measure]);

    // After the frame is drawn: measuring here, before the paint, forced the
    // layout of the whole Home again each time it came back (~0.6 s on the
    // Samsung TV); a frame later the layout is already done and reading it is free.
    useEffect(() => {
        let timeout = 0;
        const frame = requestAnimationFrame(() => {
            timeout = window.setTimeout(measure, 0);
        });
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(timeout);
            onScroll.cancel();
        };
    }, [measure, onScroll]);

    return { catalogRows, scrollContainerRef, onScroll };
};

export default useVisibleCatalogs;
