// Each production build references the exact JSON files it was built against.
// Development and unit tests continue to use public/data directly.
export function dataUrl(name: string): string {
  const versions: Record<string, string> | undefined = import.meta.env.WTTE_DATA
  return import.meta.env.BASE_URL + (versions?.[name] ?? 'data/' + name)
}
