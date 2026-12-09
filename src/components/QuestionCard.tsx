import { CheckCircle2, XCircle, BookOpen } from 'lucide-react';
import type { Question } from '../types';
import { optionLabel } from '../utils/validation';

interface QuestionCardProps {
  question: Question;
  questionNumber?: number;
  totalQuestions?: number;
  selectedIndex?: number;
  revealAnswer: boolean;
  disabled?: boolean;
  onSelect: (index: number) => void;
}

const SOURCE_LABEL: Record<Question['source'], string> = {
  ia: 'IA',
  manual: 'Manual',
  edital: 'Edital',
  base: 'Base',
};

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedIndex,
  revealAnswer,
  disabled = false,
  onSelect,
}: QuestionCardProps) {
  const hasAnswered = typeof selectedIndex === 'number';
  const isCorrect = hasAnswered && selectedIndex === question.correctIndex;

  return (
    <article
      className="rounded-2xl border p-4 sm:p-6 min-w-0"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Metadados limpos sem pílulas */}
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-3 min-w-0"
        style={{ color: 'var(--text-muted)' }}
      >
        {typeof questionNumber === 'number' && typeof totalQuestions === 'number' && (
          <>
            <span
              className="font-mono-nums font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Q{String(questionNumber).padStart(2, '0')}/{String(totalQuestions).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className="font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
          {question.subject}
        </span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{question.topic}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-nums">
          {question.board} {question.year}
        </span>
        <span aria-hidden="true">·</span>
        <span>{SOURCE_LABEL[question.source]}</span>
      </div>

      {/* Enunciado */}
      <p
        className="text-[15px] sm:text-base leading-relaxed whitespace-pre-line mb-5 break-words"
        style={{ color: 'var(--text-primary)' }}
      >
        {question.statement}
      </p>

      {/* Alternativas com área de toque >= 44px */}
      <div className="space-y-2.5 min-w-0">
        {question.options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isRightOption = idx === question.correctIndex;

          let borderColor = 'var(--border-hairline)';
          let bgColor = 'var(--bg-input)';
          let badgeBg = 'var(--bg-elevated)';
          let badgeColor = 'var(--text-secondary)';

          if (revealAnswer) {
            if (isRightOption) {
              borderColor = 'var(--accent)';
              bgColor = 'var(--accent-soft)';
              badgeBg = 'var(--accent)';
              badgeColor = 'var(--accent-fg)';
            } else if (isSelected && !isRightOption) {
              borderColor = 'var(--danger)';
              bgColor = 'var(--danger-soft)';
              badgeBg = 'var(--danger)';
              badgeColor = '#FFFFFF';
            }
          } else if (isSelected) {
            borderColor = 'var(--accent)';
            bgColor = 'var(--accent-soft)';
            badgeBg = 'var(--accent)';
            badgeColor = 'var(--accent-fg)';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className="w-full min-h-[48px] text-left rounded-xl border p-3 flex items-start gap-3 transition-colors min-w-0 cursor-pointer disabled:cursor-default"
              style={{
                borderColor,
                backgroundColor: bgColor,
              }}
            >
              <span
                className="w-7 h-7 rounded-lg font-mono-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: badgeBg,
                  color: badgeColor,
                }}
              >
                {optionLabel(question.format, idx)}
              </span>

              <span
                className="flex-1 min-w-0 text-sm sm:text-[15px] leading-snug break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {opt}
              </span>

              {revealAnswer && isRightOption && (
                <CheckCircle2
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--accent)' }}
                  aria-label="Alternativa correta"
                />
              )}
              {revealAnswer && isSelected && !isRightOption && (
                <XCircle
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--danger)' }}
                  aria-label="Alternativa incorreta"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Resultado e Comentário (codificação dupla: cor + ícone + texto) */}
      {revealAnswer && (
        <div
          className="mt-5 rounded-xl border p-4 min-w-0"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2 mb-2 min-w-0">
            {hasAnswered ? (
              isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                    Resposta correta · Gabarito {optionLabel(question.format, question.correctIndex)}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--danger)' }} />
                  <span className="text-xs font-semibold" style={{ color: 'var(--danger)' }}>
                    Incorreta · Gabarito {optionLabel(question.format, question.correctIndex)}
                  </span>
                </>
              )
            ) : (
              <>
                <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  Gabarito {optionLabel(question.format, question.correctIndex)}
                </span>
              </>
            )}
          </div>
          <p className="text-sm leading-relaxed break-words" style={{ color: 'var(--text-secondary)' }}>
            {question.explanation}
          </p>
        </div>
      )}
    </article>
  );
}
