// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useLiveRef } from 'stremio/common';

type DebouncedCallback = (() => void) & {
    cancel: () => void,
    flush: () => void,
};

type Props = {
    time: number | null,
    duration: number | null,
    minimum?: number | null,
    onSeek: (time: number) => void,
    setSeeking: (seeking: boolean) => void,
    // The target stays on screen until OK / Enter (confirm) or Back / Escape
    // (cancel) instead of seeking when the arrow is released.
    manual?: boolean,
    // Where the chosen time takes the video: the moment of its picture.
    landing?: (time: number) => number,
};

const debounce = require('lodash.debounce') as (callback: () => void, wait: number) => DebouncedCallback;
const DEBOUNCE_TIME = 300;
const PREVIEW_TIME = 1500;
const HOLD_ACCELERATION = 1.05;
const MAX_HOLD_STEP = 0.1;

const useKeyboardSeek = ({ time, duration, minimum = 0, onSeek, setSeeking, manual = false, landing }: Props) => {
    const [target, setTarget] = useState<number | null>(null);
    const targetRef = useRef<number | null>(null);
    const pendingRef = useRef(false);
    const holdStepRef = useRef<number | null>(null);
    const timeRef = useLiveRef(time);
    const durationRef = useLiveRef(duration);
    const minimumRef = useLiveRef(minimum ?? 0);
    const onSeekRef = useLiveRef(onSeek);
    const setSeekingRef = useLiveRef(setSeeking);
    const manualRef = useLiveRef(manual);
    const landingRef = useLiveRef(landing);

    const stopHold = useCallback(() => {
        holdStepRef.current = null;
    }, []);
    const move = useCallback((offset: number) => {
        if (timeRef.current === null) return;

        const currentTime = targetRef.current ?? timeRef.current;
        const target = Math.max(currentTime + offset, minimumRef.current ?? 0);
        const clampedTarget = durationRef.current !== null && !isNaN(durationRef.current) ?
            Math.min(target, durationRef.current)
            :
            target;
        targetRef.current = clampedTarget;
        pendingRef.current = true;
        setTarget(clampedTarget);
        setSeekingRef.current(true);
    }, []);

    const reset = useCallback(debounce(() => {
        targetRef.current = null;
        pendingRef.current = false;
        setTarget(null);
    }, PREVIEW_TIME), []);
    const commit = useCallback(debounce(() => {
        if (pendingRef.current && targetRef.current !== null) {
            pendingRef.current = false;
            onSeekRef.current(targetRef.current);
            setSeekingRef.current(false);
            reset();
        }
    }, DEBOUNCE_TIME), []);
    const cancel = useCallback(() => {
        const active = pendingRef.current;
        stopHold();
        commit.cancel();
        reset.cancel();
        targetRef.current = null;
        pendingRef.current = false;
        setTarget(null);
        if (active) {
            setSeekingRef.current(false);
        }
    }, []);
    const flush = useCallback(() => {
        stopHold();
        // The window lost the focus: the strip waits for its OK.
        if (manualRef.current && pendingRef.current) return;
        if (pendingRef.current) {
            commit();
        }
        commit.flush();
        setSeekingRef.current(false);
    }, []);
    const release = useCallback(() => {
        stopHold();
        if (pendingRef.current && !manualRef.current) {
            commit();
            requestAnimationFrame(commit.flush);
        }
    }, []);
    // Seeks to the target now and closes the preview; false when there was none.
    const confirm = useCallback(() => {
        stopHold();
        commit.cancel();
        reset.cancel();
        const target = pendingRef.current ? targetRef.current : null;
        targetRef.current = null;
        pendingRef.current = false;
        setTarget(null);
        if (target === null) return false;
        onSeekRef.current(landingRef.current?.(target) ?? target);
        setSeekingRef.current(false);
        return true;
    }, []);
    const seekTo = useCallback((time: number) => {
        cancel();
        onSeekRef.current(time);
    }, []);
    const seekBy = useCallback((offset: number) => {
        if (timeRef.current === null) return;

        reset.cancel();
        commit.cancel();

        if (holdStepRef.current === null) {
            holdStepRef.current = offset;
        } else if (Math.sign(holdStepRef.current) === Math.sign(offset)) {
            const duration = durationRef.current;
            if (duration !== null && !isNaN(duration) && duration > 0) {
                holdStepRef.current = Math.sign(holdStepRef.current) * Math.min(Math.abs(holdStepRef.current) * HOLD_ACCELERATION, (duration - (minimumRef.current ?? 0)) * MAX_HOLD_STEP);
            }
        } else {
            return;
        }

        move(holdStepRef.current);
    }, []);

    useLayoutEffect(() => {
        return () => {
            stopHold();
            commit.cancel();
            reset.cancel();
        };
    }, []);

    return {
        time: target,
        seekBy,
        seekTo,
        cancel,
        confirm,
        flush,
        release,
    };
};

export default useKeyboardSeek;
