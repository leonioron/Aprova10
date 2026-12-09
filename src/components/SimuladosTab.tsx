import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Eye,
  FileText,
  FileUp,
  Flag,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SAMPLE_EDITAL_TEXT } from '../data/seed';
import type { MockExam, PreferredFormat, Question } from '../types';
import { formatDateKeyShort, formatSecondsClock } from '../utils/dates';
import { formatPercent } from '../utils/validation';
import { PaginationBar } from './PaginationBar';
import { QuestionCard } from './QuestionCard';

interface SimuladosTabProps {
  mockExams: MockExam[];
  questions: Question[];
  defaultSimuladoSize: number;
  isGenerating: boolean;
  onGenerateEditalSimulado: (params: {
    editalText: string;
    fileBase64?: string;
    fileMimeType?: string;
    fileName?: string;
    questionCount: number;
    format: PreferredFormat;
    boardOverride?: string;
  }) => Promise<string | null>;
  onBuildOfflineSimulado: (questionCount: number, title: string) => string | null;
  onAnswerExamQuestion: (examId: string, questionId: string, selectedIndex: number) => void;
  onUpdateExamElapsed: (examId: string, elapsedSeconds: number) => void;
  onFinishExam: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
}

const PAGE_SIZE = 5;

export function SimuladosTab({
  mockExams,
  questions,
  defaultSimuladoSize,
  isGenerating,
  onGenerateEditalSimulado,
  onBuildOfflineSimulado,
  onAnswerExamQuestion,
  onUpdateExamElapsed,
  onFinishExam,
  onDeleteExam,
}: SimuladosTabProps) {
  const [editalText, setEditalText] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    sizeKb: number;
  } | null>(null);
  const [questionCount, setQuestionCount] = useState(defaultSimuladoSize);
  const [format, setFormat] = useState<PreferredFormat>('misto');
  const [boardOverride, setBoardOverride] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [historyPage, setHistoryPage] = useState(1);
  const historyTopRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const activeExam = useMemo(
    () => mockExams.find((m) => m.id === activeExamId) ?? null,
    [mockExams, activeExamId]
  );

  const activeExamQuestions = useMemo(() => {
    if (!activeExam) return [];
    return activeExam.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeExam, questionMap]);

  // Cronômetro em tempo real apenas quando simulado está em andamento
  useEffect(() => {
    if (!activeExam || activeExam.status !== 'em_andamento' || !timerRunning) return;
    const interval = window.setInterval(() => {
      onUpdateExamElapsed(activeExam.id, activeExam.elapsedSeconds + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeExam, timerRunning, onUpdateExamElapsed]);

  const sortedExams = useMemo(
    () => [...mockExams].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [mockExams]
  );

  const paginatedExams = useMemo(() => {
    const start = (historyPage - 1) * PAGE_SIZE;
    return sortedExams.slice(start, start + PAGE_SIZE);
  }, [sortedExams, historyPage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    if (file.size > 12 * 1024 * 1024) {
      setFormError('O arquivo do edital deve ter no máximo 12 MB.');
      e.target.value = '';
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

    if (!isPdf && !isTxt) {
      setFormError('Envie um arquivo .pdf ou .txt, ou cole o texto do edital diretamente.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    if (isTxt) {
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setEditalText(text);
        setAttachedFile(null);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        setAttachedFile({
          name: file.name,
          mimeType: 'application/pdf',
          base64,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleGenerateSubmit = async () => {
    setFormError(null);
    if (!attachedFile && editalText.trim().length < 30) {
      setFormError('Cole o conteúdo do edital (mínimo 30 caracteres) ou anexe um arquivo PDF/TXT.');
      return;
    }
    const createdId = await onGenerateEditalSimulado({
      editalText: editalText.trim(),
      fileBase64: attachedFile?.base64,
      fileMimeType: attachedFile?.mimeType,
      fileName: attachedFile?.name,
      questionCount,
      format,
      boardOverride: boardOverride.trim(),
    });
    if (createdId) {
      setActiveExamId(createdId);
      setActiveQuestionIdx(0);
      setTimerRunning(true);
      setConfirmFinish(false);
    }
  };

  // Modo Prova Ativa / Revisão de Simulado
  if (activeExam) {
    const isFinished = activeExam.status === 'concluido';
    const safeIdx = Math.min(activeQuestionIdx, Math.max(0, activeExamQuestions.length - 1));
    const currentQ = activeExamQuestions[safeIdx];
    const answeredCount = activeExamQuestions.filter(
      (q) => typeof activeExam.answers[q.id] === 'number'
    ).length;

    const subjectBreakdown = isFinished
      ? Array.from(
          activeExamQuestions.reduce((acc, q) => {
            const cur = acc.get(q.subject) ?? { total: 0, correct: 0 };
            cur.total += 1;
            if (activeExam.answers[q.id] === q.correctIndex) cur.correct += 1;
            acc.set(q.subject, cur);
            return acc;
          }, new Map<string, { total: number; correct: number }>())
        )
      : [];

    return (
      <div className="pt-8 pb-6 space-y-5 min-w-0">
        {/* Barra de controle do simulado */}
        <section
          className="rounded-2xl border p-4 sm:p-5 min-w-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-start justify-between gap-3 mb-4 min-w-0">
            <div className="flex items-start gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setActiveExamId(null);
                  setConfirmFinish(false);
                }}
                aria-label="Voltar para simulados"
                title="Voltar"
                className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="min-w-0">
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {activeExam.board} · {activeExam.role}
                </p>
                <h1 className="text-base sm:text-lg font-bold break-words">
                  {activeExam.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isFinished && (
                <>
                  <div
                    className="h-[44px] px-3 rounded-xl border flex items-center gap-1.5 font-mono-nums text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span>{formatSecondsClock(activeExam.elapsedSeconds)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    aria-label={timerRunning ? 'Pausar cronômetro' : 'Retomar cronômetro'}
                    title={timerRunning ? 'Pausar' : 'Retomar'}
                    className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Resumo da prova / ação de finalizar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="text-xs font-mono-nums" style={{ color: 'var(--text-secondary)' }}>
              {isFinished ? (
                <>
                  Resultado:{' '}
                  <strong style={{ color: 'var(--accent)' }}>
                    {activeExam.correctCount}/{activeExam.totalCount} (
                    {formatPercent(activeExam.correctCount, activeExam.totalCount)}%)
                  </strong>{' '}
                  · Tempo {formatSecondsClock(activeExam.elapsedSeconds)}
                </>
              ) : (
                <>
                  Respondidas: <strong>{answeredCount}/{activeExamQuestions.length}</strong> · Meta{' '}
                  {activeExam.durationMinutes} min
                </>
              )}
            </div>

            {!isFinished && (
              <div className="flex items-center gap-2 shrink-0">
                {confirmFinish ? (
                  <>
                    <span className="text-xs font-medium" style={{ color: 'var(--warning)' }}>
                      Entregar?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setConfirmFinish(false);
                        onFinishExam(activeExam.id);
                      }}
                      aria-label="Confirmar entrega do simulado"
                      className="min-h-[44px] px-3 rounded-xl font-semibold text-xs flex items-center gap-1 cursor-pointer"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                    >
                      <Check className="w-4 h-4" />
                      <span>Sim</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmFinish(false)}
                      aria-label="Cancelar entrega"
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
                  <button
                    type="button"
                    onClick={() => setConfirmFinish(true)}
                    className="min-h-[44px] px-4 rounded-xl font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    <Flag className="w-4 h-4" />
                    <span>Finalizar</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Desempenho por disciplina após finalizar */}
          {isFinished && subjectBreakdown.length > 0 && (
            <div
              className="mt-4 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 min-w-0"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              {subjectBreakdown.map(([subj, stat]) => (
                <div
                  key={subj}
                  className="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 min-w-0"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <span className="text-xs font-medium truncate">{subj}</span>
                  <span className="text-xs font-mono-nums font-semibold shrink-0" style={{ color: 'var(--accent)' }}>
                    {stat.correct}/{stat.total} ({formatPercent(stat.correct, stat.total)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Distribuição fiel extraída do edital */}
        {activeExam.distribution.length > 0 && (
          <details
            className="rounded-2xl border p-4 min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <summary className="text-xs font-semibold cursor-pointer select-none flex items-center justify-between gap-2">
              <span>Estrutura fiel extraída do edital ({activeExam.distribution.length} disciplinas)</span>
              <span style={{ color: 'var(--text-muted)' }}>Detalhes</span>
            </summary>
            <p className="text-xs mt-2.5 mb-3 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {activeExam.editalSummary}
            </p>
            <div className="space-y-2 min-w-0">
              {activeExam.distribution.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-3 text-xs py-2 border-t min-w-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{item.subject}</p>
                    <p className="truncate" style={{ color: 'var(--text-muted)' }}>
                      {item.topics.join(' · ')}
                    </p>
                  </div>
                  <span className="font-mono-nums shrink-0" style={{ color: 'var(--accent)' }}>
                    {item.questionCount} q.
                  </span>
                </div>
              ))}
            </div>
          </details>
        )}

        {/* Cartão-Resposta navegável */}
        <div
          className="rounded-2xl border p-3 min-w-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 min-w-0">
            {activeExamQuestions.map((q, idx) => {
              const ans = activeExam.answers[q.id];
              const answered = typeof ans === 'number';
              const right = answered && ans === q.correctIndex;
              const isCur = idx === safeIdx;

              let bg = 'var(--bg-input)';
              let color = 'var(--text-secondary)';
              let border = 'var(--border-hairline)';

              if (isFinished) {
                bg = answered ? (right ? 'var(--accent-soft)' : 'var(--danger-soft)') : 'var(--bg-input)';
                color = answered ? (right ? 'var(--accent)' : 'var(--danger)') : 'var(--text-muted)';
                border = answered ? (right ? 'var(--accent)' : 'var(--danger)') : 'var(--border-hairline)';
              } else if (answered) {
                bg = 'var(--accent-soft)';
                color = 'var(--accent)';
                border = 'var(--accent)';
              }
              if (isCur) border = 'var(--text-primary)';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveQuestionIdx(idx)}
                  className="min-h-[44px] rounded-xl border font-mono-nums text-xs font-bold flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: bg, color, borderColor: border }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Questão Atual do Simulado */}
        {currentQ && (
          <QuestionCard
            question={currentQ}
            questionNumber={safeIdx + 1}
            totalQuestions={activeExamQuestions.length}
            selectedIndex={activeExam.answers[currentQ.id]}
            revealAnswer={isFinished}
            disabled={isFinished}
            onSelect={(optIdx) => onAnswerExamQuestion(activeExam.id, currentQ.id, optIdx)}
          />
        )}

        {/* Navegação Anterior / Próxima */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <button
            type="button"
            disabled={safeIdx <= 0}
            onClick={() => setActiveQuestionIdx((i) => Math.max(0, i - 1))}
            aria-label="Questão anterior do simulado"
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer"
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
            {safeIdx + 1} / {activeExamQuestions.length}
          </span>

          <button
            type="button"
            disabled={safeIdx >= activeExamQuestions.length - 1}
            onClick={() =>
              setActiveQuestionIdx((i) => Math.min(activeExamQuestions.length - 1, i + 1))
            }
            aria-label="Próxima questão do simulado"
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium disabled:opacity-35 cursor-pointer"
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
      </div>
    );
  }

  // Visão Padrão: Criar Simulado de Edital + Histórico Paginado (5 itens)
  return (
    <div className="pt-8 pb-6 space-y-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0 items-start">
        {/* Gerador de Simulado Fiel ao Edital */}
        <section
          className="lg:col-span-7 rounded-2xl border p-4 sm:p-6 space-y-4 min-w-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-start justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                Simulado fiel à banca e ao conteúdo programático
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Simulado por Edital
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Anexar arquivo PDF ou TXT do edital"
                title="Anexar PDF ou TXT"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileUp className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">PDF/TXT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditalText(SAMPLE_EDITAL_TEXT);
                  setAttachedFile(null);
                  setFormError(null);
                }}
                aria-label="Preencher com exemplo de edital"
                title="Usar exemplo de edital"
                className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <FileText className="w-4 h-4" />
              </button>
            </div>
          </div>

          {attachedFile && (
            <div
              className="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 min-w-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
              }}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--accent)' }}>
                  {attachedFile.name}
                </p>
                <p className="text-[11px] font-mono-nums" style={{ color: 'var(--text-secondary)' }}>
                  PDF anexado · {attachedFile.sizeKb} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                aria-label="Remover arquivo anexado"
                className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="min-w-0">
            <label htmlFor="edital-textarea" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Conteúdo do edital (disciplinas, banca, pesos e tópicos)
            </label>
            <textarea
              id="edital-textarea"
              rows={7}
              value={editalText}
              onChange={(e) => {
                setEditalText(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Cole aqui o texto completo do edital ou o conteúdo programático oficial..."
              className="w-full rounded-xl border p-3 text-sm leading-relaxed resize-y"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Configurações do Simulado com stepper flex-1 min-w-0 w-0 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
            <div className="min-w-0">
              <span className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Questões (5–30)
              </span>
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setQuestionCount((c) => Math.max(5, c - 5))}
                  aria-label="Diminuir questões"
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
                  min={5}
                  max={30}
                  value={questionCount}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) setQuestionCount(Math.max(5, Math.min(30, val)));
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
                  onClick={() => setQuestionCount((c) => Math.min(30, c + 5))}
                  aria-label="Aumentar questões"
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

            <div className="min-w-0">
              <label htmlFor="simulado-format" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Formato
              </label>
              <select
                id="simulado-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as PreferredFormat)}
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="misto">Fiel ao Edital</option>
                <option value="multipla_escolha">Múltipla Escolha (A–E)</option>
                <option value="certo_errado">Certo / Errado</option>
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="simulado-board" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Banca (opcional)
              </label>
              <input
                id="simulado-board"
                type="text"
                value={boardOverride}
                onChange={(e) => setBoardOverride(e.target.value)}
                placeholder="Auto (do edital)"
                className="w-full h-[44px] px-3 rounded-xl border text-sm"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1 min-w-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateSubmit}
              className="flex-1 sm:flex-none min-h-[44px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
              <span>{isGenerating ? 'Analisando edital...' : 'Gerar Simulado IA'}</span>
            </button>

            <button
              type="button"
              disabled={isGenerating || questions.length === 0}
              onClick={() => {
                const id = onBuildOfflineSimulado(
                  Math.min(questionCount, questions.length),
                  'Simulado Rápido Offline'
                );
                if (id) {
                  setActiveExamId(id);
                  setActiveQuestionIdx(0);
                  setTimerRunning(true);
                }
              }}
              aria-label="Montar simulado offline com questões do banco"
              title="Simulado offline"
              className="min-h-[44px] px-4 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span>Offline</span>
            </button>
          </div>
        </section>

        {/* Histórico de Simulados (paginado 5) */}
        <section
          ref={historyTopRef}
          className="lg:col-span-5 rounded-2xl border p-4 sm:p-6 min-w-0 scroll-mt-24"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
            <h2 className="text-base font-semibold truncate">Meus Simulados</h2>
            <span className="text-xs font-mono-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
              {sortedExams.length}
            </span>
          </div>

          {sortedExams.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              Envie um edital ao lado para gerar seu primeiro simulado fiel à prova.
            </p>
          ) : (
            <div className="divide-y min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
              {paginatedExams.map((exam) => {
                const pct = formatPercent(exam.correctCount, exam.totalCount);
                const isConfirmingDel = confirmDeleteId === exam.id;

                return (
                  <div
                    key={exam.id}
                    className="py-3.5 flex items-center justify-between gap-3 min-w-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{exam.title}</p>
                      <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {exam.board} · {formatDateKeyShort(exam.dateKey)} ·{' '}
                        {exam.status === 'concluido'
                          ? `${exam.correctCount}/${exam.totalCount} (${pct}%)`
                          : 'Em andamento'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isConfirmingDel ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteExam(exam.id);
                              setConfirmDeleteId(null);
                            }}
                            aria-label="Confirmar exclusão"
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
                            onClick={() => {
                              setActiveExamId(exam.id);
                              setActiveQuestionIdx(0);
                              setTimerRunning(exam.status === 'em_andamento');
                              setConfirmFinish(false);
                            }}
                            aria-label={exam.status === 'concluido' ? 'Revisar simulado' : 'Continuar simulado'}
                            title={exam.status === 'concluido' ? 'Revisar' : 'Continuar'}
                            className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--accent)',
                            }}
                          >
                            {exam.status === 'concluido' ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exam.id)}
                            aria-label="Excluir simulado"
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
                );
              })}
            </div>
          )}

          <PaginationBar
            currentPage={historyPage}
            totalItems={sortedExams.length}
            pageSize={PAGE_SIZE}
            onPageChange={setHistoryPage}
            listTopRef={historyTopRef}
          />
        </section>
      </div>
    </div>
  );
}
