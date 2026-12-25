import type { BookSummary, ReadingStatus, SortOption, YearFilter } from "../types/book";

const LANGUAGE_LABELS: Record<string, string> = {
  por: "Português",
  eng: "Inglês",
  spa: "Espanhol",
  fre: "Francês",
  ger: "Alemão",
  ita: "Italiano"
};

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  "quero-ler": "Quero ler",
  lendo: "Lendo",
  lido: "Lido"
};

export function extractWorkId(key: string): string {
  return key.replace(/^\/works\//, "").trim();
}

export function getCoverUrl(coverId: number | null, size: "S" | "M" | "L" = "M"): string | null {
  if (!coverId) return null;
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

export function getLanguageLabel(code: string): string {
  return LANGUAGE_LABELS[code.toLowerCase()] ?? code.toUpperCase();
}

export function normalizeDescription(
  raw: string | { value?: string } | null | undefined
): string | null {
  if (!raw) return null;
  const text = typeof raw === "string" ? raw : raw.value ?? "";
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function matchesYearFilter(year: number | null, filter: YearFilter): boolean {
  if (filter === "all") return true;
  if (year === null) return false;
  if (filter === "classic") return year <= 1980;
  if (filter === "modern") return year >= 1981 && year <= 2010;
  return year >= 2011;
}

export function filterAndSortBooks(
  books: BookSummary[],
  yearFilter: YearFilter,
  languageFilter: string,
  sortBy: SortOption
): BookSummary[] {
  const filtered = books.filter((book) => {
    if (!matchesYearFilter(book.firstPublishYear, yearFilter)) return false;
    if (languageFilter !== "all" && !book.languages.includes(languageFilter)) return false;
    return true;
  });

  if (sortBy === "relevance") return filtered;

  return [...filtered].sort((a, b) => {
    if (sortBy === "newest") {
      return (b.firstPublishYear ?? -9999) - (a.firstPublishYear ?? -9999);
    }
    if (sortBy === "oldest") {
      return (a.firstPublishYear ?? 9999) - (b.firstPublishYear ?? 9999);
    }
    return b.editionCount - a.editionCount;
  });
}
