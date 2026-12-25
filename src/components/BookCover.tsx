import { useState } from "react";
import { BookOpen } from "lucide-react";
import { getCoverUrl } from "../utils/bookHelpers";

interface BookCoverProps {
  coverId: number | null;
  title: string;
  size?: "M" | "L";
}

export function BookCover({ coverId, title, size = "M" }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const url = getCoverUrl(coverId, size);

  if (!url || failed) {
    return (
      <div className="cover-placeholder" aria-label={`Capa indisponível para ${title}`}>
        <BookOpen size={28} aria-hidden="true" />
        <span>{title.slice(0, 32)}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={`Capa do livro ${title}`}
      className="book-cover-img"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
