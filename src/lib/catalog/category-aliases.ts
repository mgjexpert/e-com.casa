/**
 * Storefront category aliases.
 * The header/footer menu uses English slugs (e.g. `wall-panels`, `lighting`) while the
 * catalogue stores Portuguese partner slugs. A query for an alias matches every slug it covers.
 */
const CATEGORY_ALIASES: Record<string, readonly string[]> = {
  'wall-panels': ['painel-ripado', 'paineis-acusticos', 'paineis-exterior'],
  lighting: ['lighting', 'iluminacao'],
  iluminacao: ['lighting', 'iluminacao'],
};

export function categorySlugsFor(category: string): string[] {
  return [...(CATEGORY_ALIASES[category] ?? [category])];
}

export function categoryMatches(productCategorySlug: string, queryCategory: string): boolean {
  return categorySlugsFor(queryCategory).includes(productCategorySlug);
}
