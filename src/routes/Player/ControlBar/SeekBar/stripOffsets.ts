// Copyright (C) 2017-2026 Smart code 203358507

// Keyboard / remote seek strip, Netflix style: two scenes before and two after
// the current one, in screen order. Steps are the seek step.
export const STRIP_OFFSETS = [-2, -1, 1, 2];

// Loading order: the scenes next to the current one first.
export const STRIP_PREFETCH_OFFSETS = [-1, 1, -2, 2];
