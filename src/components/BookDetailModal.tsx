import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, X } from "lucide-react";
import { fetchWorkDetail } from "../services/openLibraryApi";
import type { BookDetail, BookSummary, ReadingStatus } from "../types/book";
import { getLanguageLabel, READING_STATUS_LABELS } from "../utils/bookHelpers";
import { BookCover } from "./BookCover";

interface BookDetailModalProps {
  book: BookSummary;
  savedStatus?: ReadingStatus;
  onClose: () => void;
  onSetStatus: (book: BookSummary, status: ReadingStatus) => void;
  onRemoveSaved: (workId: string) => void;
}

const STATUSES: ReadingStatus[] = ["quero-ler", "lendo", "lido"];

export function BookDetailModal({
  book,
  savedStatus,
  onClose,
  onSetStatus,
  onRemoveSaved
}: BookDetailModalProps) {
  const [detail, setDetail] = useState<BookDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWorkDetail(book.workId);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar detalhes do livro.");
    } finally {
      setLoading(false);
    }
  }, [book.workId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-book-title"
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">Detalhes da obra</span>
            <h2 id="modal-book-title">{book.title}</h2>
            <p className="modal-author">{book.authors.join(", ")}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar detalhes"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-cover">
            <BookCover coverId={book.coverId} title={book.title} size="L" />
          </div>

          <div className="modal-info">
            <div className="modal-stats">
              <div className="stat-box">
                <span>1ª publicação</span>
                <strong>{book.firstPublishYear ?? detail?.firstPublishDate ?? "Não informado"}</strong>
              </div>
              <div className="stat-box">
                <span>Edições</span>
                <strong>{book.editionCount}</strong>
              </div>
              <div className="stat-box">
                <span>Idiomas</span>
                <strong>
                  {book.languages.length > 0
                    ? book.languages.slice(0, 3).map(getLanguageLabel).join(", ")
                    : "Não informado"}
                </strong>
              </div>
            </div>

            <div className="modal-shelf-controls">
              <span className="detail-label">Minha lista de leitura</span>
              <div className="status-pills-row">
                {STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip-btn ${savedStatus === status ? "is-active" : ""}`}
                    onClick={() => onSetStatus(book, status)}
                  >
                    {READING_STATUS_LABELS[status]}
                  </button>
                ))}
                {savedStatus && (
                  <button
                    type="button"
                    className="chip-btn chip-danger"
                    onClick={() => onRemoveSaved(book.workId)}
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <div className="modal-synopsis">
              <span className="detail-label">Sinopse</span>
              {loading ? (
                <div className="inline-status" role="status">
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                  <span>Buscando sinopse na Open Library...</span>
                </div>
              ) : error ? (
                <div className="inline-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{error}</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={loadDetail}>
                    <RefreshCw size={13} aria-hidden="true" />
                    Tentar novamente
                  </button>
                </div>
              ) : (
                <p>
                  {detail?.description ??
                    "Esta obra ainda não possui sinopse cadastrada na Open Library."}
                </p>
              )}
            </div>

            {detail && detail.subjects.length > 0 && (
              <div className="modal-subjects">
                <span className="detail-label">Assuntos</span>
                <div className="subjects-wrap">
                  {detail.subjects.map((subject) => (
                    <span key={subject} className="subject-tag">
                      {subject}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
