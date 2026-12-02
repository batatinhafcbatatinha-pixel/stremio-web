type CustomListEntry = { id: string, type: string, name: string, poster: string | null, addedAt: number };
type CustomLists = Record<string, CustomListEntry[]>;
export const LISTS: string[];
export const EVENT: string;
export function load(): CustomLists;
export function isInList(lists: CustomLists, list: string, id: string): boolean;
export function toggle(list: string, meta: { id: string, type: string, name: string, poster?: string | null }): CustomLists;
export function abandonedIds(): Set<string>;
export function toBoardItem(entry: CustomListEntry): object;
