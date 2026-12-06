// Copyright (C) 2017-2026 Smart code 203358507

import React, { useLayoutEffect, useState } from 'react';

const useScrolledPast = (sentinelRef: React.RefObject<HTMLElement>, scrollRef: React.RefObject<HTMLElement>, enabled: boolean) => {
    const [scrolled, setScrolled] = useState(false);

    useLayoutEffect(() => {
        const sentinel = sentinelRef.current;
        const root = scrollRef.current;
        if (!enabled || !sentinel || !root) {
            return;
        }

        // Compares the two rects directly: under the TV zoom on older engines
        // IntersectionObserver mixes zoomed and unzoomed pixels and never
        // reported the highlight as scrolled past (the top bar stayed
        // see-through over the rows).
        let frame = 0;
        const update = () => {
            frame = 0;
            setScrolled(sentinel.getBoundingClientRect().top < root.getBoundingClientRect().top);
        };
        const onScroll = () => {
            if (frame === 0) frame = requestAnimationFrame(update);
        };
        update();
        root.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            root.removeEventListener('scroll', onScroll);
            cancelAnimationFrame(frame);
        };
    }, [sentinelRef, scrollRef, enabled]);

    return enabled && scrolled;
};

export default useScrolledPast;
