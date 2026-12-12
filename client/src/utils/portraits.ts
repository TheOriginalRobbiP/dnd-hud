/**
 * Resolve a portrait for a crawler.
 * The official app uses the portrait uploaded/generated during intake.
 */
export function getCrawlerPortrait(_crawlerName: string, dbPortrait?: string | null): string | null {
  return dbPortrait ?? null
}
