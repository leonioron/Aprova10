import { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { DailySession, PreferredFormat, Question, StudyTopic } from '../types';
import { formatDateKeyFull, formatDateKeyShort, getLocalDateKey } from '../utils/dates';
import { formatPercent, validateTopicName } from '../utils/validation';
import { PaginationBar } from './PaginationBar';
import { QuestionCard } from './QuestionCard';

interface DailyStudyTabProps {
  topics: StudyTopic[];
  questions: Question[];
  dailySessions: Record<string, DailySession>;
  defaultFormat: PreferredFormat;
  isGenerating: boolean;
  onToggleTopic: (id: string) => void;
  onAddTopic: (name: string) => void;
  onChangeFormat: (format: PreferredFormat) => void;
  onGenerateDailyAI: (format: PreferredFormat) => Promise<void>;
  onBuildDailyOffline: (format: PreferredFormat) => void;
  onAnswerDaily: (dateKey: string, questionId: string, selectedIndex: number) => void;
}

const PAGE_SIZE = 5;

export function DailyStudyTab({
  topics,
  questions,
  dailySessions,
  defaultFormat,
  isGenerating,
  onToggleTopic,
  onAddTopic,
  onChangeFormat,
  onGenerateDailyAI,
  onBuildDailyOffline,
  onAnswerDaily,
}: DailyStudyTabProps) {
  const todayKey = getLocalDateKey();
  const todaySession = dailySessions[todayKey];

  const [activeIndex, setActiveIndex] = useState(0);
  const [newTopicText, setNewTopicText] = useState('');
  const [topicError, setTopicError] = useState<string | null>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);

  const [topicsPage, setTopicsPage] = useState(1);
  const topicsTopRef = useRef<HTMLDivElement>(null);

  const [historyPage, setHistoryPage] = useState(1);
  const historyTopRef = useRef<HTMLDivElement>(null);

  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const activeTopics = useMemo(() => topics.filter((t) => t.active), [topics]);

  const sessionQuestions = useMemo(() => {
    if (!todaySession) return [];
    return todaySession.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [todaySession, questionMap]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, sessionQuestions.length - 1));
  const currentQuestion = sessionQuestions[safeActiveIndex];

  const answeredCount = useMemo(() => {
    if (!todaySession) return 0;
    return sessionQuestions.filter((q) => typeof todaySession.answers[q.id] === 'number').length;
  }, [todaySession, sessionQuestions]);

  const correctCount = useMemo(() => {
    if (!todaySession) return 0;
    return sessionQuestions.filter((q) => todaySession.answers[q.id] === q.correctIndex).length;
  }, [todaySession, sessionQuestions]);

  const totalGoal = sessionQuestions.length || 10;
  const progressPct = Math.min(100, Math.round((answeredCount / totalGoal) * 100));

  const paginatedTopics = useMemo(() => {
    const start = (topicsPage - 1) * PAGE_SIZE;
    return topics.slice(start, start + PAGE_SIZE);
  }, [topics, topicsPage]);

  const pastSessions = useMemo(() => {
    return Object.values(dailySessions)
      .filter((s) => s.questionIds.length > 0)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [dailySessions]);

  const paginatedHistory = useMemo(() => {
    const start = (historyPage - 1) * PAGE_SIZE;
    return pastSessions.slice(start, start + PAGE_SIZE);
  }, [pastSessions, historyPage]);

  const handleQuickAddTopic = () => {
    const err = validateTopicName(
      newTopicText,
      topics.map((t) => t.name)
    );
    if (err) {
      setTopicError(err);
      return;
    }
    setTopicError(null);
    onAddTopic(newTopicText.trim());
    setNewTopicText('');
  };

  return (
    <div className="pt-8 pb-6 space-y-6 min-w-0">
      {/* Cabeçalho da Meta Diária */}
      <section
        className="rounded-2xl border p-4 sm:p-6 min-w-0"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-start justify-between gap-4 mb-4 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-mono-nums mb-1" style={{ color: 'var(--text-muted)' }}>
              {formatDateKeyFull(todayKey)} · Meta diária
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Bateria de 10 Questões
            </h1>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl sm:text-3xl font-bold font-mono-nums" style={{ color: 'var(--accent)' }}>
              {answeredCount}/{totalGoal}
            </div>
            <p className="text-xs font-mono-nums" style={{ color: 'var(--text-muted)' }}>
              {correctCount} acertos ({formatPercent(correctCount, answeredCount)}%)
            </p>
          </div>
        </div>

        {/* Barra de Progresso */}
        <div
          className="h-2 rounded-full overflow-hidden mb-5"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${progressPct}%`,
              backgroundColor: 'var(--accent)',
            }}
          />
        </div>

        {/* Formato + Ações da Bateria */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-xl border min-w-0"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {(
              [
                { id: 'multipla_escolha', label: 'A–E' },
                { id: 'certo_errado', label: 'C/E' },
                { id: 'misto', label: 'Misto' },
              ] as const
            ).map((opt) => {
              const active = defaultFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFormat(opt.id)}
                  className="min-h-[44px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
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

          <div className="flex items-center gap-2 min-w-0">
            {!todaySession || confirmRegen ? (
              <>
                <button
                  type="button"
                  disabled={isGenerating || activeTopics.length === 0}
                  onClick={async () => {
                    setConfirmRegen(false);
                    setActiveIndex(0);
                    await onGenerateDailyAI(defaultFormat);
                  }}
                  aria-label="Gerar 10 questões com IA"
                  className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-opacity disabled:opacity-45 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  )}
                  <span>{isGenerating ? 'Gerando...' : 'IA (10)'}</span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating || questions.length === 0}
                  onClick={() => {
                    setConfirmRegen(false);
                    setActiveIndex(0);
                    onBuildDailyOffline(defaultFormat);
                  }}
                  aria-label="Montar 10 questões do banco offline"
                  title="Montar 10 questões do banco offline"
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl border font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Database className="w-4 h-4 shrink-0" />
                  <span>Offline</span>
                </button>

                {confirmRegen && (
                  <button
                    type="button"
                    onClick={() => setConfirmRegen(false)}
                    aria-label="Cancelar nova bateria"
                    title="Cancelar"
                    className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRegen(true)}
                aria-label="Gerar nova bateria diária"
                title="Gerar nova bateria diária"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Nova</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Layout Principal em 2 colunas no Desktop, empilhado no Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0 items-start">
        {/* Coluna Principal: Resolução das 10 Questões */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {todaySession && currentQuestion ? (
            <>
              {/* Navegador compacto das 10 questões */}
              <div
                className="rounded-2xl border p-3 min-w-0"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 min-w-0">
                  {sessionQuestions.map((q, idx) => {
                    const ans = todaySession.answers[q.id];
                    const answered = typeof ans === 'number';
                    const right = answered && ans === q.correctIndex;
                    const isCurrent = idx === safeActiveIndex;

                    let bg = 'var(--bg-input)';
                    let color = 'var(--text-secondary)';
                    let border = 'var(--border-hairline)';

                    if (answered) {
                      bg = right ? 'var(--accent-soft)' : 'var(--danger-soft)';
                      color = right ? 'var(--accent)' : 'var(--danger)';
                      border = right ? 'var(--accent)' : 'var(--danger)';
                    }
                    if (isCurrent) {
                      border = 'var(--text-primary)';
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Ir para questão ${idx + 1}`}
                        className="min-h-[44px] rounded-xl border font-mono-nums text-xs font-bold flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                        style={{
                          backgroundColor: bg,
                          color,
                          borderColor: border,
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cartão da Questão Atual */}
              <QuestionCard
                question={currentQuestion}
                questionNumber={safeActiveIndex + 1}
                totalQuestions={sessionQuestions.length}
                selectedIndex={todaySession.answers[currentQuestion.id]}
                revealAnswer={typeof todaySession.answers[currentQuestion.id] === 'number'}
                disabled={typeof todaySession.answers[currentQuestion.id] === 'number'}
                onSelect={(optIdx) => onAnswerDaily(todayKey, currentQuestion.id, optIdx)}
              />

              {/* Controles de Anterior / Próxima */}
              <div className="flex items-center justify-between gap-3 min-w-0">
                <button
                  type="button"
                  disabled={safeActiveIndex <= 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  aria-label="Questão anterior"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                <span className="text-xs font-mono-nums" style={{ color: 'var(--text-muted)' }}>
                  {safeActiveIndex + 1} / {sessionQuestions.length}
                </span>

                <button
                  type="button"
                  disabled={safeActiveIndex >= sessionQuestions.length - 1}
                  onClick={() =>
                    setActiveIndex((i) => Math.min(sessionQuestions.length - 1, i + 1))
                  }
                  aria-label="Próxima questão"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="hidden sm:inline">Próxima</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div
              className="rounded-2xl border p-6 sm:p-8 text-center min-w-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <h2 className="text-lg font-semibold mb-2">
                Nenhuma bateria iniciada hoje
              </h2>
              <p className="text-sm max-w-md mx-auto mb-5" style={{ color: 'var(--text-muted)' }}>
                Selecione seus temas de estudo ao lado e gere 10 questões inéditas com IA ou monte
                uma bateria instantânea com o banco local offline.
              </p>
              {activeTopics.length === 0 && (
                <p className="text-xs font-medium mb-4" style={{ color: 'var(--warning)' }}>
                  Ative pelo menos um tema para liberar a geração com IA.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={isGenerating || activeTopics.length === 0}
                  onClick={() => onGenerateDailyAI(defaultFormat)}
                  className="min-h-[44px] px-5 rounded-xl font-semibold text-sm flex items-center gap-2 disabled:opacity-45 cursor-pointer"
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
                  <span>Gerar 10 com IA</span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating || questions.length === 0}
                  onClick={() => onBuildDailyOffline(defaultFormat)}
                  className="min-h-[44px] px-5 rounded-xl border text-sm font-medium flex items-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Database className="w-4 h-4" />
                  <span>Usar Banco Offline</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Coluna Lateral: Temas Ativos (paginado 5) + Histórico Diário (paginado 5) */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          {/* Temas Escolhidos */}
          <section
            ref={topicsTopRef}
            className="rounded-2xl border p-4 sm:p-5 min-w-0 scroll-mt-24"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-3 min-w-0">
              <h2 className="text-base font-semibold truncate">Temas da Meta Diária</h2>
              <span className="text-xs font-mono-nums shrink-0" style={{ color: 'var(--accent)' }}>
                {activeTopics.length} ativos
              </span>
            </div>

            {/* Adicionar tema rápido */}
            <div className="flex items-center gap-2 mb-3 min-w-0">
              <input
                type="text"
                value={newTopicText}
                onChange={(e) => {
                  setNewTopicText(e.target.value);
                  if (topicError) setTopicError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleQuickAddTopic();
                }}
                placeholder="Novo tema (ex.: Direito Penal)"
                className="flex-1 min-w-0 w-0 h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={handleQuickAddTopic}
                aria-label="Adicionar tema"
                title="Adicionar tema"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {topicError && (
              <p className="text-xs mb-3" style={{ color: 'var(--danger)' }}>
                {topicError}
              </p>
            )}

            <div className="divide-y min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
              {paginatedTopics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onToggleTopic(topic.id)}
                  className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left min-w-0 cursor-pointer"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {topic.name}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {topic.category}
                    </p>
                  </div>
                  <span
                    className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: topic.active ? 'var(--accent)' : 'var(--bg-input)',
                      borderColor: topic.active ? 'var(--accent)' : 'var(--border-strong)',
                      color: topic.active ? 'var(--accent-fg)' : 'transparent',
                    }}
                  >
                    <Check className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>

            <PaginationBar
              currentPage={topicsPage}
              totalItems={topics.length}
              pageSize={PAGE_SIZE}
              onPageChange={setTopicsPage}
              listTopRef={topicsTopRef}
            />
          </section>

          {/* Histórico das Baterias Diárias (paginado 5) */}
          {pastSessions.length > 0 && (
            <section
              ref={historyTopRef}
              className="rounded-2xl border p-4 sm:p-5 min-w-0 scroll-mt-24"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <h2 className="text-base font-semibold mb-3">Histórico Diário</h2>
              <div className="divide-y min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
                {paginatedHistory.map((sess) => {
                  const qs = sess.questionIds
                    .map((id) => questionMap.get(id))
                    .filter((q): q is Question => Boolean(q));
                  const ans = qs.filter((q) => typeof sess.answers[q.id] === 'number').length;
                  const ok = qs.filter((q) => sess.answers[q.id] === q.correctIndex).length;
                  const pct = formatPercent(ok, ans);
                  return (
                    <div
                      key={sess.dateKey}
                      className="py-3 flex items-center justify-between gap-3 min-w-0"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium font-mono-nums">
                          {formatDateKeyShort(sess.dateKey)}
                          {sess.dateKey === todayKey ? ' · Hoje' : ''}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                          {sess.topicsUsed.slice(0, 2).join(', ') || 'Temas variados'}
                        </p>
                      </div>
                      <div className="text-right shrink-0 font-mono-nums">
                        <p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                          {ok}/{ans || qs.length}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {pct}%
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                currentPage={historyPage}
                totalItems={pastSessions.length}
                pageSize={PAGE_SIZE}
                onPageChange={setHistoryPage}
                listTopRef={historyTopRef}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
