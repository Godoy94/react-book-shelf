import type { BookDetail, BookSummary } from "../types/book";
import { extractWorkId, normalizeDescription } from "../utils/bookHelpers";

const BASE_URL = "https://openlibrary.org";

interface OpenLibrarySearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  language?: string[];
  edition_count?: number;
}

interface OpenLibrarySearchResponse {
  numFound?: number;
  docs?: OpenLibrarySearchDoc[];
}

interface OpenLibraryWorkResponse {
  title?: string;
  description?: string | { value?: string };
  subjects?: string[];
  first_publish_date?: string;
}

export async function searchBooks(
  query: string,
  limit = 20
): Promise<{ total: number; books: BookSummary[] }> {
  const cleaned = query.trim();
  if (!cleaned) {
    return { total: 0, books: [] };
  }

  const params = new URLSearchParams({
    q: cleaned,
    limit: String(limit)
  });

  const response = await fetch(`${BASE_URL}/search.json?${params.toString()}`, {
    headers: { Accept: "application/json" }
  });

  if (!response.ok) {
    throw new Error(`Não foi possível consultar a Open Library (${response.status}).`);
  }

  const data = (await response.json()) as OpenLibrarySearchResponse;
  const books: BookSummary[] = (data.docs ?? [])
    .filter((doc): doc is OpenLibrarySearchDoc & { key: string; title: string } =>
      Boolean(doc.key && doc.title)
    )
    .map((doc) => ({
      key: doc.key,
      workId: extractWorkId(doc.key),
      title: doc.title,
      authors: doc.author_name ?? ["Autor desconhecido"],
      firstPublishYear: doc.first_publish_year ?? null,
      coverId: doc.cover_i ?? null,
      languages: doc.language ?? [],
      editionCount: doc.edition_count ?? 1
    }));

  return {
    total: data.numFound ?? books.length,
    books
  };
}

export async function fetchWorkDetail(workId: string): Promise<BookDetail> {
  const cleanId = extractWorkId(workId);
  const response = await fetch(`${BASE_URL}/works/${cleanId}.json`, {
    headers: { Accept: "application/json" }
  });

  if (!response.ok) {
    throw new Error(`Não foi possível carregar os detalhes da obra (${response.status}).`);
  }

  const data = (await response.json()) as OpenLibraryWorkResponse;
  return {
    workId: cleanId,
    title: data.title ?? "Obra sem título",
    description: normalizeDescription(data.description),
    subjects: (data.subjects ?? []).slice(0, 10),
    firstPublishDate: data.first_publish_date ?? null
  };
}
