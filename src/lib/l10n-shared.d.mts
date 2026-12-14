export const TRANSLATABLE_KEYS: Set<string>
export const SKIP_KEYS: Set<string>
export function walk(node: unknown, visit: (s: string, key: string) => void, key?: string): void
export function collectStrings(node: unknown, into: Set<string>): Set<string>
export function translateTree(node: unknown, dict: Record<string, string>, key?: string): unknown
export function splitSentences(s: string): string[]
export function translateString(s: string, dict: Record<string, string>): string
