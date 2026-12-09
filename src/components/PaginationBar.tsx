import type { RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  listTopRef?: RefObject<HTMLDivElement | null>;
}

export function PaginationBar({
  currentPage,
  totalItems,
  pageSize = 5,
  onPageChange,
  listTopRef,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const goTo = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage) return;
    onPageChange(clamped);
    requestAnimationFrame(() => {
      if (listTopRef?.current) {
        listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  return (
    <div
      className="flex items-center justify-between gap-3 pt-4 mt-4 border-t min-w-0"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <span
        className="text-xs font-mono-nums truncate min-w-0"
        style={{ color: 'var(--text-muted)' }}
      >
        Página {currentPage}/{totalPages} · {totalItems} itens
      </span>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => goTo(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Página anterior"
          title="Página anterior"
          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-opacity disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => goTo(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Próxima página"
          title="Próxima página"
          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-opacity disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
