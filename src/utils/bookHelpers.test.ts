import { describe, expect, it } from "vitest";
import {
  extractWorkId,
  filterAndSortBooks,
  getCoverUrl,
  getLanguageLabel,
  matchesYearFilter,
  normalizeDescription
} from "./bookHelpers";
import type { BookSummary } from "../types/book";

const SAMPLE_BOOKS: BookSummary[] = [
  {
    key: "/works/OL1W",
    workId: "OL1W",
    title: "Dom Casmurro",
    authors: ["Machado de Assis"],
    firstPublishYear: 1899,
    coverId: 101,
    languages: ["por", "eng"],
    editionCount: 150
  },
  {
    key: "/works/OL2W",
    workId: "OL2W",
    title: "Clean Code",
    authors: ["Robert C. Martin"],
    firstPublishYear: 2008,
    coverId: 202,
    languages: ["eng"],
    editionCount: 45
  },
  {
    key: "/works/OL3W",
    workId: "OL3W",
    title: "Arquitetura Moderna",
    authors: ["Ana Silva"],
    firstPublishYear: 2022,
    coverId: null,
    languages: ["por"],
    editionCount: 12
  }
];

describe("bookHelpers", () => {
  it("extracts workId from Open Library key", () => {
    expect(extractWorkId("/works/OL45804W")).toBe("OL45804W");
    expect(extractWorkId("OL45804W")).toBe("OL45804W");
  });

  it("builds cover URL or returns null when coverId is absent", () => {
    expect(getCoverUrl(12345, "M")).toBe("https://covers.openlibrary.org/b/id/12345-M.jpg");
    expect(getCoverUrl(12345, "L")).toBe("https://covers.openlibrary.org/b/id/12345-L.jpg");
    expect(getCoverUrl(null)).toBeNull();
  });

  it("maps known ISO-639-2 language codes to Portuguese labels", () => {
    expect(getLanguageLabel("por")).toBe("Português");
    expect(getLanguageLabel("eng")).toBe("Inglês");
    expect(getLanguageLabel("jpn")).toBe("JPN");
  });

  it("normalizes string and object descriptions from Open Library", () => {
    expect(normalizeDescription("  Uma sinopse clássica.  ")).toBe("Uma sinopse clássica.");
    expect(normalizeDescription({ value: "Texto no formato objeto." })).toBe(
      "Texto no formato objeto."
    );
    expect(normalizeDescription({ value: "   " })).toBeNull();
    expect(normalizeDescription(null)).toBeNull();
  });

  it("matches year periods accurately", () => {
    expect(matchesYearFilter(1899, "classic")).toBe(true);
    expect(matchesYearFilter(1995, "classic")).toBe(false);
    expect(matchesYearFilter(2008, "modern")).toBe(true);
    expect(matchesYearFilter(2022, "recent")).toBe(true);
    expect(matchesYearFilter(null, "recent")).toBe(false);
    expect(matchesYearFilter(null, "all")).toBe(true);
  });

  it("filters by year and language", () => {
    const porOnly = filterAndSortBooks(SAMPLE_BOOKS, "all", "por", "relevance");
    expect(porOnly).toHaveLength(2);

    const recentPor = filterAndSortBooks(SAMPLE_BOOKS, "recent", "por", "relevance");
    expect(recentPor).toHaveLength(1);
    expect(recentPor[0].title).toBe("Arquitetura Moderna");
  });

  it("sorts by newest, oldest and editions", () => {
    const newest = filterAndSortBooks(SAMPLE_BOOKS, "all", "all", "newest");
    expect(newest[0].title).toBe("Arquitetura Moderna");

    const oldest = filterAndSortBooks(SAMPLE_BOOKS, "all", "all", "oldest");
    expect(oldest[0].title).toBe("Dom Casmurro");

    const editions = filterAndSortBooks(SAMPLE_BOOKS, "all", "all", "editions");
    expect(editions[0].editionCount).toBe(150);
  });
});
