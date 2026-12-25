import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Inbox,
  Library,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  Sun
} from "lucide-react";
import { searchBooks } from "./services/openLibraryApi";
import type {
  BookSummary,
  ReadingStatus,
  SavedBook,
  SortOption,
  ThemeMode,
  ViewMode,
  YearFilter
} from "./types/book";
import { filterAndSortBooks, READING_STATUS_LABELS } from "./utils/bookHelpers";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useDebounce } from "./hooks/useDebounce";
import { BookCard } from "./components/BookCard";
import { BookDetailModal } from "./components/BookDetailModal";
import "./App.css";

const FEATURED_QUERIES = [
  "Machado de Assis",
  "Clean Code",
  "Clarice Lispector",
  "Ficção Científica",
  "Design Patterns"
];

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("catalog");
  const [queryInput, setQueryInput] = useState("Machado de Assis");
  const debouncedQuery = useDebounce(queryInput, 350);

  const [books, setBooks] = useState<BookSummary[]>([]);
  const [totalFound, setTotalFound] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [yearFilter, setYearFilter] = useState<YearFilter>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("relevance");
  const [shelfFilter, setShelfFilter] = useState<ReadingStatus | "all">("all");
  const [selectedBook, setSelectedBook] = useState<BookSummary | null>(null);

  const [savedBooks, setSavedBooks] = useLocalStorage<SavedBook[]>("estante-aberta:shelf", []);
  const [theme, setTheme] = useLocalStorage<ThemeMode>("estante-aberta:theme", "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const runSearch = useCallback(async (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) {
      setBooks([]);
      setTotalFound(0);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await searchBooks(cleaned, 20);
      setBooks(result.books);
      setTotalFound(result.total);
    } catch (err) {
      setBooks([]);
      setError(err instanceof Error ? err.message : "Erro ao buscar livros na Open Library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runSearch(debouncedQuery);
  }, [debouncedQuery, runSearch]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch(queryInput);
  };

  const savedStatusMap = useMemo(() => {
    const map = new Map<string, ReadingStatus>();
    for (const item of savedBooks) {
      map.set(item.workId, item.status);
    }
    return map;
  }, [savedBooks]);

  const handleSetStatus = (book: BookSummary, status: ReadingStatus) => {
    setSavedBooks((prev) => {
      const existing = prev.find((item) => item.workId === book.workId);
      if (existing) {
        return prev.map((item) => (item.workId === book.workId ? { ...item, status } : item));
      }
      return [{ ...book, status, savedAt: new Date().toISOString() }, ...prev];
    });
  };

  const handleRemoveSaved = (workId: string) => {
    setSavedBooks((prev) => prev.filter((item) => item.workId !== workId));
  };

  const filteredCatalog = useMemo(
    () => filterAndSortBooks(books, yearFilter, languageFilter, sortBy),
    [books, yearFilter, languageFilter, sortBy]
  );

  const filteredShelf = useMemo(() => {
    if (shelfFilter === "all") return savedBooks;
    return savedBooks.filter((item) => item.status === shelfFilter);
  }, [savedBooks, shelfFilter]);

  const shelfCounts = useMemo(
    () => ({
      "quero-ler": savedBooks.filter((b) => b.status === "quero-ler").length,
      lendo: savedBooks.filter((b) => b.status === "lendo").length,
      lido: savedBooks.filter((b) => b.status === "lido").length
    }),
    [savedBooks]
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand-row">
            <div className="brand">
              <div className="brand-badge" aria-hidden="true">
                <Library size={22} />
              </div>
              <div>
                <h1>Estante Aberta</h1>
                <p className="brand-subtitle">
                  Explore livros e organize sua leitura com a <strong>Open Library API</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <span>{theme === "dark" ? "Claro" : "Escuro"}</span>
            </button>
          </div>

          <nav className="tabs-list" role="tablist" aria-label="Navegação da biblioteca">
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === "catalog"}
              className={`tab-btn ${viewMode === "catalog" ? "is-active" : ""}`}
              onClick={() => setViewMode("catalog")}
            >
              <BookOpen size={17} aria-hidden="true" />
              <span>Explorar Catálogo</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === "shelf"}
              className={`tab-btn ${viewMode === "shelf" ? "is-active" : ""}`}
              onClick={() => setViewMode("shelf")}
            >
              <BookMarked size={17} aria-hidden="true" />
              <span>Minha Estante ({savedBooks.length})</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="main-content">
        {viewMode === "catalog" ? (
          <section className="panel-section" aria-label="Catálogo de livros">
            <form className="search-bar" onSubmit={handleSearchSubmit}>
              <div className="search-field">
                <Search size={18} className="search-icon" aria-hidden="true" />
                <input
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Buscar por título, autor ou assunto..."
                  aria-label="Buscar livros por título, autor ou assunto"
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Pesquisar
              </button>
            </form>

            <div className="chips-group">
              <span className="chips-label">Sugestões:</span>
              {FEATURED_QUERIES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className={`chip-btn ${queryInput.toLowerCase() === term.toLowerCase() ? "is-active" : ""}`}
                  onClick={() => setQueryInput(term)}
                >
                  {term}
                </button>
              ))}
            </div>

            <div className="filters-bar">
              <label className="filter-group">
                <span>Período</span>
                <select
                  aria-label="Filtrar por período de publicação"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value as YearFilter)}
                >
                  <option value="all">Todos os anos</option>
                  <option value="classic">Clássicos (até 1980)</option>
                  <option value="modern">1981 a 2010</option>
                  <option value="recent">Recentes (2011+)</option>
                </select>
              </label>

              <label className="filter-group">
                <span>Idioma</span>
                <select
                  aria-label="Filtrar por idioma"
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                >
                  <option value="all">Todos os idiomas</option>
                  <option value="por">Português</option>
                  <option value="eng">Inglês</option>
                  <option value="spa">Espanhol</option>
                  <option value="fre">Francês</option>
                </select>
              </label>

              <label className="filter-group">
                <span>Ordenar</span>
                <select
                  aria-label="Ordenar livros"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  <option value="relevance">Relevância</option>
                  <option value="newest">Mais recentes</option>
                  <option value="oldest">Mais antigos</option>
                  <option value="editions">Mais edições</option>
                </select>
              </label>

              {!loading && !error && (
                <p className="results-counter">
                  Exibindo <strong>{filteredCatalog.length}</strong> obras ({totalFound.toLocaleString("pt-BR")} encontradas)
                </p>
              )}
            </div>

            {loading ? (
              <div className="state-box" role="status" aria-live="polite">
                <Loader2 size={28} className="state-icon spin" aria-hidden="true" />
                <p className="state-title">Pesquisando na Open Library...</p>
                <p className="state-subtitle">Buscando títulos, autores e capas disponíveis.</p>
              </div>
            ) : error ? (
              <div className="state-box state-error" role="alert">
                <AlertCircle size={28} className="state-icon" aria-hidden="true" />
                <p className="state-title">Erro ao consultar livros</p>
                <p className="state-subtitle">{error}</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void runSearch(queryInput)}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  Tentar novamente
                </button>
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="state-box">
                <Inbox size={28} className="state-icon" aria-hidden="true" />
                <p className="state-title">Nenhum livro encontrado</p>
                <p className="state-subtitle">
                  Tente ajustar os filtros de período/idioma ou pesquisar por outro título.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setYearFilter("all");
                    setLanguageFilter("all");
                    setSortBy("relevance");
                  }}
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="books-grid">
                {filteredCatalog.map((book) => (
                  <BookCard
                    key={book.workId}
                    book={book}
                    savedStatus={savedStatusMap.get(book.workId)}
                    onOpenDetail={setSelectedBook}
                    onSetStatus={handleSetStatus}
                    onRemoveSaved={handleRemoveSaved}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="panel-section" aria-label="Minha estante de leitura">
            <div className="shelf-header">
              <div>
                <h2>Minha Estante</h2>
                <p className="section-subtitle">
                  Seus livros salvos ficam armazenados localmente no navegador.
                </p>
              </div>

              <div className="chips-group">
                <button
                  type="button"
                  className={`chip-btn ${shelfFilter === "all" ? "is-active" : ""}`}
                  onClick={() => setShelfFilter("all")}
                >
                  Todos ({savedBooks.length})
                </button>
                {(["quero-ler", "lendo", "lido"] as ReadingStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip-btn ${shelfFilter === status ? "is-active" : ""}`}
                    onClick={() => setShelfFilter(status)}
                  >
                    {READING_STATUS_LABELS[status]} ({shelfCounts[status]})
                  </button>
                ))}
              </div>
            </div>

            {filteredShelf.length === 0 ? (
              <div className="state-box">
                <BookMarked size={28} className="state-icon" aria-hidden="true" />
                <p className="state-title">Sua estante está vazia neste filtro</p>
                <p className="state-subtitle">
                  Volte ao catálogo e marque livros como Quero ler, Lendo ou Lido.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setViewMode("catalog")}
                >
                  Explorar catálogo
                </button>
              </div>
            ) : (
              <div className="books-grid">
                {filteredShelf.map((book) => (
                  <BookCard
                    key={book.workId}
                    book={book}
                    savedStatus={book.status}
                    onOpenDetail={setSelectedBook}
                    onSetStatus={handleSetStatus}
                    onRemoveSaved={handleRemoveSaved}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          savedStatus={savedStatusMap.get(selectedBook.workId)}
          onClose={() => setSelectedBook(null)}
          onSetStatus={handleSetStatus}
          onRemoveSaved={handleRemoveSaved}
        />
      )}

      <footer className="app-footer">
        <p>
          Catálogo público sem chave via{" "}
          <a href="https://openlibrary.org/developers/api" target="_blank" rel="noreferrer">
            Open Library API
          </a>{" "}
          • Projeto de portfólio em React 19 + TypeScript.
        </p>
      </footer>
    </div>
  );
}

export default App;
