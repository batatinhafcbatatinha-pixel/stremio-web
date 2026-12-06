// Copyright (C) 2017-2026 Smart code 203358507

import { parseHooks, type HookPass } from './mpvHooks';

// The same presets the desktop app gives mpv (stremio-shell-ng anime4k.rs).
export const MODE_SHADERS: Record<string, string[]> = {
    'a': ['Clamp_Highlights', 'Restore_CNN_VL', 'Upscale_CNN_x2_VL', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_M'],
    'b': ['Clamp_Highlights', 'Restore_CNN_Soft_VL', 'Upscale_CNN_x2_VL', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_M'],
    'c': ['Clamp_Highlights', 'Upscale_Denoise_CNN_x2_VL', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_M'],
    'a-fast': ['Clamp_Highlights', 'Restore_CNN_M', 'Upscale_CNN_x2_M', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_S'],
    'b-fast': ['Clamp_Highlights', 'Restore_CNN_Soft_M', 'Upscale_CNN_x2_M', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_S'],
    'c-fast': ['Clamp_Highlights', 'Upscale_Denoise_CNN_x2_M', 'AutoDownscalePre_x2', 'AutoDownscalePre_x4', 'Upscale_CNN_x2_S'],
};

// The shaders are big (the VL ones ~145 KB): each is its own chunk, fetched
// only when a mode that uses it is turned on.
const loadShader = (name: string): Promise<string> => import(
    /* webpackChunkName: "anime4k-[request]" */
    `./shaders/Anime4K_${name}.glsl`
).then((module) => (module.default ?? module) as string);

export const loadModePasses = async (mode: string): Promise<HookPass[]> => {
    const names = MODE_SHADERS[mode];
    if (!names) return [];
    const sources = await Promise.all(names.map(loadShader));
    return sources.flatMap(parseHooks);
};
