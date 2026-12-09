import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Question, QuestionFormat, QuestionSource } from '../types';
import { PaginationBar } from './PaginationBar';
import { QuestionCard } from './QuestionCard';

interface QuestionBankTabProps {
  questions: Question[];
  onOpenManualModal: (questionToEdit?: Question) => void;
  onOpenAiTopicModal: () => void;
  onDeleteQuestion: (id: string) => void;
  onPracticeAnswer: (question: Question, selectedIndex: number) => void;
}

const PAGE_SIZE = 5;

const SOURCE_LABELS: Record<QuestionSource, string> = {
  ia: 'IA',
  manual: 'Manual',
  edital: 'Edital',
  base: 'Base',
};

export function QuestionBankTab({
  questions,
  onOpenManualModal,
  onOpenAiTopicModal,
  onDeleteQuestion,
  onPracticeAnswer,
}: QuestionBankTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | QuestionSource>('all');
  const [page, setPage] = useState(1);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [practiceSelections, setPracticeSelections] = useState<Record<string, number>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const listTopRef = useRef<HTMLDivElement>(null);

  const subjects = useMemo(() => {
    const set = new Set(questions.map((q) => q.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions
      .filter((item) => {
        if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;
        if (formatFilter !== 'all' && item.format !== formatFilter) return false;
        if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
        if (qLower) {
          const hay = `${item.subject} ${item.topic} ${item.board} ${item.statement}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [questions, searchQuery, subjectFilter, formatFilter, sourceFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedQuestions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  return (
    <div className="pt-8 pb-6 space-y-5 min-w-0">
      {/* Cabeçalho e barra de ações */}
      <section
        className="rounded-2xl border p-4 sm:p-6 space-y-4 min-w-0"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-mono-nums mb-0.5" style={{ color: 'var(--text-muted)' }}>
              {filteredQuestions.length} de {questions.length} questões
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
              Banco de Questões
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAiTopicModal}
              aria-label="Gerar questões por IA a partir de conteúdo ou tema"
              title="Gerar com IA"
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">IA</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenManualModal()}
              aria-label="Adicionar questão manualmente"
              title="Adicionar manualmente"
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl border font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Manual</span>
            </button>
          </div>
        </div>

        {/* Busca + Filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 min-w-0">
          <div className="sm:col-span-5 flex items-center gap-2 rounded-xl border px-3 h-[44px] min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar enunciado, tema ou banca..."
              className="flex-1 min-w-0 w-0 bg-transparent text-sm focus:outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                aria-label="Limpar busca"
                className="shrink-0 p-1 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrar por disciplina"
            className="sm:col-span-3 h-[44px] px-3 rounded-xl border text-sm min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">Todas disciplinas</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            value={formatFilter}
            onChange={(e) => {
              setFormatFilter(e.target.value as 'all' | QuestionFormat);
              setPage(1);
            }}
            aria-label="Filtrar por formato"
            className="sm:col-span-2 h-[44px] px-3 rounded-xl border text-sm min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">Formato</option>
            <option value="multipla_escolha">A–E</option>
            <option value="certo_errado">C/E</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value as 'all' | QuestionSource);
              setPage(1);
            }}
            aria-label="Filtrar por origem"
            className="sm:col-span-2 h-[44px] px-3 rounded-xl border text-sm min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">Origem</option>
            <option value="ia">IA</option>
            <option value="manual">Manual</option>
            <option value="edital">Edital</option>
            <option value="base">Base</option>
          </select>
        </div>
      </section>

      {/* Lista Paginada (máximo 5 por página, retorna ao topo ao trocar página) */}
      <div ref={listTopRef} className="space-y-3 min-w-0 scroll-mt-24">
        {paginatedQuestions.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
              Nenhuma questão encontrada para os filtros selecionados.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSubjectFilter('all');
                setFormatFilter('all');
                setSourceFilter('all');
                setPage(1);
              }}
              className="min-h-[44px] px-4 rounded-xl border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          paginatedQuestions.map((question) => {
            const isExpanded = expandedId === question.id;
            const selected = practiceSelections[question.id];
            const isConfirmingDel = confirmDeleteId === question.id;

            return (
              <div
                key={question.id}
                className="rounded-2xl border p-4 sm:p-5 min-w-0"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div
                      className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mb-1.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="font-medium" style={{ color: 'var(--accent)' }}>
                        {question.subject}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{question.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">
                        {question.board} {question.year}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{question.format === 'certo_errado' ? 'C/E' : 'A–E'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{SOURCE_LABELS[question.source]}</span>
                    </div>

                    <p
                      className={`text-sm sm:text-[15px] leading-snug break-words ${
                        isExpanded ? '' : 'line-clamp-2'
                      }`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {question.statement}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isConfirmingDel ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteQuestion(question.id);
                            setConfirmDeleteId(null);
                            if (expandedId === question.id) setExpandedId(null);
                          }}
                          aria-label="Confirmar exclusão da questão"
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer"
                          style={{ backgroundColor: 'var(--danger)', color: '#FFFFFF' }}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          aria-label="Cancelar exclusão"
                          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId((cur) => (cur === question.id ? null : question.id))
                          }
                          aria-label={isExpanded ? 'Fechar resolução' : 'Resolver questão'}
                          title={isExpanded ? 'Fechar' : 'Resolver'}
                          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: isExpanded ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                            borderColor: isExpanded ? 'var(--accent)' : 'var(--border-hairline)',
                            color: 'var(--accent)',
                          }}
                        >
                          {isExpanded ? <X className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenManualModal(question)}
                          aria-label="Editar questão"
                          title="Editar"
                          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(question.id)}
                          aria-label="Excluir questão"
                          title="Excluir"
                          className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
                    <QuestionCard
                      question={question}
                      selectedIndex={selected}
                      revealAnswer={typeof selected === 'number'}
                      disabled={typeof selected === 'number'}
                      onSelect={(optIdx) => {
                        setPracticeSelections((prev) => ({ ...prev, [question.id]: optIdx }));
                        onPracticeAnswer(question, optIdx);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}

        <PaginationBar
          currentPage={safePage}
          totalItems={filteredQuestions.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          listTopRef={listTopRef}
        />
      </div>
    </div>
  );
}
