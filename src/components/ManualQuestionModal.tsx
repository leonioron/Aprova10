import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Question, QuestionFormat } from '../types';
import { generateId, getLocalISOString } from '../utils/dates';
import { optionLabel, validateQuestionForm } from '../utils/validation';

interface ManualQuestionModalProps {
  initialQuestion?: Question | null;
  availableSubjects: string[];
  onClose: () => void;
  onSave: (question: Question, isEdit: boolean) => void;
}

export function ManualQuestionModal({
  initialQuestion,
  availableSubjects,
  onClose,
  onSave,
}: ManualQuestionModalProps) {
  const isEdit = Boolean(initialQuestion);
  const [format, setFormat] = useState<QuestionFormat>(
    initialQuestion?.format ?? 'multipla_escolha'
  );
  const [subject, setSubject] = useState(
    initialQuestion?.subject ?? availableSubjects[0] ?? 'Direito Constitucional'
  );
  const [topic, setTopic] = useState(initialQuestion?.topic ?? '');
  const [board, setBoard] = useState(initialQuestion?.board ?? 'Autoral');
  const [year, setYear] = useState(initialQuestion?.year ?? new Date().getFullYear());
  const [statement, setStatement] = useState(initialQuestion?.statement ?? '');
  const [options, setOptions] = useState<string[]>(() => {
    if (initialQuestion) {
      return initialQuestion.format === 'certo_errado'
        ? ['Certo', 'Errado']
        : [...initialQuestion.options, '', '', '', '', ''].slice(0, 5);
    }
    return ['', '', '', '', ''];
  });
  const [correctIndex, setCorrectIndex] = useState(initialQuestion?.correctIndex ?? 0);
  const [explanation, setExplanation] = useState(initialQuestion?.explanation ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleFormatSwitch = (next: QuestionFormat) => {
    setFormat(next);
    if (next === 'certo_errado') {
      setOptions(['Certo', 'Errado']);
      setCorrectIndex((cur) => (cur === 1 ? 1 : 0));
    } else {
      setOptions((prev) => (prev.length === 5 ? prev : ['', '', '', '', '']));
      setCorrectIndex((cur) => Math.min(4, cur));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeOptions = format === 'certo_errado' ? ['Certo', 'Errado'] : options;
    const validationErr = validateQuestionForm({
      subject,
      topic,
      board,
      year,
      format,
      statement,
      options: activeOptions,
      correctIndex,
      explanation,
    });

    if (validationErr) {
      setError(validationErr);
      return;
    }

    const saved: Question = {
      id: initialQuestion?.id ?? generateId('q_man'),
      subject: subject.trim(),
      topic: topic.trim(),
      board: board.trim() || 'Autoral',
      year: Number(year) || new Date().getFullYear(),
      format,
      statement: statement.trim(),
      options: activeOptions.map((o) => o.trim()),
      correctIndex,
      explanation: explanation.trim(),
      source: initialQuestion?.source ?? 'manual',
      createdAt: initialQuestion?.createdAt ?? getLocalISOString(),
    };

    onSave(saved, isEdit);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs pt-safe-top px-3 pb-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Editar questão' : 'Nova questão manual'}
    >
      <div
        className="w-full max-w-full sm:max-w-xl rounded-2xl border overflow-hidden min-w-0 my-auto max-h-[88vh] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Cabeçalho do modal com botão X shrink-0 */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between gap-3 min-w-0 shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="text-base font-bold truncate min-w-0">
            {isEdit ? 'Editar Questão' : 'Nova Questão Manual'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto min-w-0 flex-1">
          {/* Formato */}
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-xl border min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {(
              [
                { id: 'multipla_escolha', label: 'Múltipla Escolha (A–E)' },
                { id: 'certo_errado', label: 'Certo / Errado' },
              ] as const
            ).map((opt) => {
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleFormatSwitch(opt.id)}
                  className="min-h-[44px] px-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Disciplina
              </label>
              <input
                type="text"
                list="aprova10-subjects"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex.: Direito Constitucional"
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <datalist id="aprova10-subjects">
                {availableSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Tema específico
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex.: Atos Administrativos"
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Banca
              </label>
              <input
                type="text"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                placeholder="FGV, Cebraspe, Autoral..."
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Ano
              </label>
              <input
                type="number"
                min={2000}
                max={2035}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full h-[44px] px-3 rounded-xl border text-sm font-mono-nums"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Enunciado
            </label>
            <textarea
              rows={4}
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Digite ou cole o enunciado completo da questão..."
              className="w-full rounded-xl border p-3 text-sm"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Alternativas e escolha do gabarito */}
          <div className="space-y-2.5 min-w-0">
            <span className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Alternativas (toque na letra para marcar o gabarito)
            </span>
            {(format === 'certo_errado' ? ['Certo', 'Errado'] : options).map((opt, idx) => {
              const isCorrect = correctIndex === idx;
              return (
                <div key={idx} className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    aria-label={`Definir ${optionLabel(format, idx)} como gabarito`}
                    className="min-h-[44px] min-w-[44px] rounded-xl border font-mono-nums text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: isCorrect ? 'var(--accent)' : 'var(--bg-elevated)',
                      borderColor: isCorrect ? 'var(--accent)' : 'var(--border-hairline)',
                      color: isCorrect ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {optionLabel(format, idx)}
                  </button>
                  <input
                    type="text"
                    readOnly={format === 'certo_errado'}
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Alternativa ${optionLabel(format, idx)}`}
                    className="flex-1 min-w-0 w-0 h-[44px] px-3 rounded-xl border text-sm"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: isCorrect ? 'var(--accent)' : 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Comentário / Justificativa do Gabarito
            </label>
            <textarea
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explique brevemente o artigo de lei, regra ou cálculo da resposta..."
              className="w-full rounded-xl border p-3 text-sm"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Check className="w-4 h-4" />
              <span>Salvar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
