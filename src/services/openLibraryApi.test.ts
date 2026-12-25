import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWorkDetail, searchBooks } from "./openLibraryApi";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("openLibraryApi", () => {
  it("returns empty list without calling fetch when query is blank", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const result = await searchBooks("   ");
    expect(result).toEqual({ total: 0, books: [] });
    expect(spy).not.toHaveBeenCalled();
  });

  it("maps Open Library search response into BookSummary list", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          numFound: 42,
          docs: [
            {
              key: "/works/OL100W",
              title: "Memórias Póstumas de Brás Cubas",
              author_name: ["Machado de Assis"],
              first_publish_year: 1881,
              cover_i: 888,
              language: ["por"],
              edition_count: 90
            },
            {
              title: "Sem key deve ser ignorado"
            }
          ]
        }),
        { status: 200 }
      )
    );

    const res = await searchBooks("Machado de Assis");
    expect(res.total).toBe(42);
    expect(res.books).toHaveLength(1);
    expect(res.books[0].workId).toBe("OL100W");
    expect(res.books[0].coverId).toBe(888);
  });

  it("throws descriptive error when search endpoint fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("Error", { status: 503 }));
    await expect(searchBooks("React")).rejects.toThrow(/503/);
  });

  it("fetches work detail with object description and subjects", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          title: "Dom Casmurro",
          description: { value: "Narrativa de Bentinho e Capitu." },
          subjects: ["Literatura brasileira", "Romance", "Realismo"],
          first_publish_date: "1899"
        }),
        { status: 200 }
      )
    );

    const detail = await fetchWorkDetail("/works/OL1W");
    expect(detail.workId).toBe("OL1W");
    expect(detail.description).toBe("Narrativa de Bentinho e Capitu.");
    expect(detail.subjects).toContain("Realismo");
  });

  it("fetches work detail with string description and handles missing description", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ title: "O Alienista", description: "Novela satírica." }), {
        status: 200
      })
    );
    const detail = await fetchWorkDetail("OL2W");
    expect(detail.description).toBe("Novela satírica.");
  });

  it("throws descriptive error when work detail fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("Not found", { status: 404 }));
    await expect(fetchWorkDetail("OL404W")).rejects.toThrow(/404/);
  });
});
