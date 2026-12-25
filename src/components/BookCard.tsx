import { Bookmark, Eye, Trash2 } from "lucide-react";
import type { BookSummary, ReadingStatus } from "../types/book";
import { getLanguageLabel, READING_STATUS_LABELS } from "../utils/bookHelpers";
import { BookCover } from "./BookCover";

interface BookCardProps {
  book: BookSummary;
  savedStatus?: ReadingStatus;
  onOpenDetail: (book: BookSummary) => void;
  onSetStatus: (book: BookSummary, status: ReadingStatus) => void;
  onRemoveSaved: (workId: string) => void;
}

export function BookCard({
  book,
  savedStatus,
  onOpenDetail,
  onSetStatus,
  onRemoveSaved
}: BookCardProps) {
  return (
    <article className="book-card">
      <div className="book-cover-wrap">
        <BookCover coverId={book.coverId} title={book.title} />
        {savedStatus && (
          <span className={`shelf-pill status-${savedStatus}`}>
            <Bookmark size={12} aria-hidden="true" />
            {READING_STATUS_LABELS[savedStatus]}
          </span>
        )}
      </div>

      <div className="book-body">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">{book.authors.slice(0, 2).join(", ")}</p>

        <div className="book-meta-row">
          <span>{book.firstPublishYear ?? "Ano n/d"}</span>
          <span>•</span>
          <span>{book.editionCount} ed.</span>
          {book.languages[0] && (
            <>
              <span>•</span>
              <span>{getLanguageLabel(book.languages[0])}</span>
            </>
          )}
        </div>

        <div className="book-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onOpenDetail(book)}
          >
            <Eye size={14} aria-hidden="true" />
            Detalhes
          </button>

          <select
            aria-label={`Status de leitura para ${book.title}`}
            className="status-select"
            value={savedStatus ?? ""}
            onChange={(e) => {
              const val = e.target.value as ReadingStatus | "";
              if (!val) {
                onRemoveSaved(book.workId);
              } else {
                onSetStatus(book, val);
              }
            }}
          >
            <option value="">+ Estante</option>
            <option value="quero-ler">Quero ler</option>
            <option value="lendo">Lendo</option>
            <option value="lido">Lido</option>
          </select>

          {savedStatus && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onRemoveSaved(book.workId)}
              aria-label={`Remover ${book.title} da estante`}
              title="Remover da estante"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
