import { useState } from 'react';
import { Loader2, Minus, Plus, Sparkles, X } from 'lucide-react';
import type { PreferredFormat } from '../types';

interface AiTopicModalProps {
  availableSubjects: string[];
  defaultFormat: PreferredFormat;
  isGenerating: boolean;
  onClose: () => void;
  onGenerate: (params: {
    subject: string;
    topic: string;
    sourceContent: string;
    board: string;
    format: PreferredFormat;
    count: number;
  }) => Promise<boolean>;
}

export function AiTopicModal({
  availableSubjects,
  defaultFormat,
  isGenerating,
  onClose,
  onGenerate,
}: AiTopicModalProps) {
  const [subject, setSubject] = useState(availableSubjects[0] ?? 'Direito Constitucional');
  const [topic, setTopic] = useState('');
  const [board, setBoard] = useState('FGV');
  const [format, setFormat] = useState<PreferredFormat>(defaultFormat);
  const [count, setCount] = useState(5);
  const [sourceContent, setSourceContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!subject.trim() && !sourceContent.trim()) {
      setError('Informe a disciplina ou cole um conteúdo base para gerar as questões.');
      return;
    }
    const ok = await onGenerate({
      subject: subject.trim(),
      topic: topic.trim(),
      sourceContent: sourceContent.trim(),
      board: board.trim() || 'FGV',
      format,
      count,
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs pt-safe-top px-3 pb-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Gerar questões com IA por tema ou conteúdo"
    >
      <div
        className="w-full max-w-full sm:max-w-lg rounded-2xl border overflow-hidden min-w-0 my-auto max-h-[88vh] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between gap-3 min-w-0 shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="text-base font-bold truncate min-w-0">Gerar Questões com IA</h2>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Disciplina
              </label>
              <input
                type="text"
                list="aprova10-ai-subjects"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex.: Direito Administrativo"
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <datalist id="aprova10-ai-subjects">
                {availableSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Assunto / Tema
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex.: Lei 14.133/2021"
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
                Banca de referência
              </label>
              <input
                type="text"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                placeholder="FGV, Cebraspe, FCC..."
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="min-w-0">
              <span className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Quantidade (1–15)
              </span>
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setCount((c) => Math.max(1, c - 1))}
                  aria-label="Diminuir quantidade"
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={count}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) setCount(Math.max(1, Math.min(15, n)));
                  }}
                  aria-label="Quantidade de questões"
                  className="flex-1 min-w-0 w-0 h-[44px] rounded-xl border text-center font-mono-nums text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setCount((c) => Math.min(15, c + 1))}
                  aria-label="Aumentar quantidade"
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Formato
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as PreferredFormat)}
              className="w-full h-[44px] px-3 rounded-xl border text-sm"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="multipla_escolha">Múltipla Escolha (A–E)</option>
              <option value="certo_errado">Certo / Errado</option>
              <option value="misto">Misto (A–E e C/E)</option>
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Conteúdo base (opcional — cole resumo, lei ou anotações)
            </label>
            <textarea
              rows={5}
              value={sourceContent}
              onChange={(e) => setSourceContent(e.target.value)}
              placeholder="Cole aqui o texto da lei, resumo ou apostila que a IA deve usar para elaborar as questões..."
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

          <div className="flex items-center justify-end gap-2 pt-1">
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
              disabled={isGenerating}
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isGenerating ? 'Gerando...' : 'Gerar'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
