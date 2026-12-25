export interface BookSummary {
  key: string;
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  coverId: number | null;
  languages: string[];
  editionCount: number;
}

export interface BookDetail {
  workId: string;
  title: string;
  description: string | null;
  subjects: string[];
  firstPublishDate: string | null;
}

export type ReadingStatus = "quero-ler" | "lendo" | "lido";

export interface SavedBook extends BookSummary {
  status: ReadingStatus;
  savedAt: string;
}

export type YearFilter = "all" | "classic" | "modern" | "recent";
export type SortOption = "relevance" | "newest" | "oldest" | "editions";
export type ViewMode = "catalog" | "shelf";
export type ThemeMode = "light" | "dark";
