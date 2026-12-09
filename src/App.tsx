import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  FileCheck2,
  X,
} from 'lucide-react';
import { AiTopicModal } from './components/AiTopicModal';
import { DailyStudyTab } from './components/DailyStudyTab';
import { DashboardTab } from './components/DashboardTab';
import { ManualQuestionModal } from './components/ManualQuestionModal';
import { QuestionBankTab } from './components/QuestionBankTab';
import { SimuladosTab } from './components/SimuladosTab';
import { APP_VERSION, createInitialAppState } from './data/seed';
import {
  generateDailyQuestionsAI,
  generateEditalSimuladoAI,
  generateTopicQuestionsAI,
} from './services/ai';
import { loadAppState, mergeAppStates, saveAppState } from './services/storage';
import type {
  AppState,
  AttemptRecord,
  DailySession,
  MockExam,
  PreferredFormat,
  Question,
  TabId,
  ThemeId,
  ToastMessage,
} from './types';
import { generateId, getLocalDateKey, getLocalISOString } from './utils/dates';

const NAV_TABS: Array<{ id: TabId; label: string; icon: typeof CalendarCheck }> = [
  { id: 'diario', label: 'Diário', icon: CalendarCheck },
  { id: 'simulados', label: 'Simulados', icon: FileCheck2 },
  { id: 'banco', label: 'Banco', icon: BookOpen },
  { id: 'painel', label: 'Painel', icon: BarChart3 },
];

const THEME_META_COLOR: Record<ThemeId, string> = {
  dark: '#090D14',
  light: '#F4F7FA',
  colorful: '#0D1025',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => createInitialAppState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('diario');
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [manualModalState, setManualModalState] = useState<{
    open: boolean;
    editing: Question | null;
  }>({ open: false, editing: null });
  const [aiTopicModalOpen, setAiTopicModalOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = generateId('toast');
    setToast({ id, type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 4200);
  }, []);

  // Carrega estado persistido (IndexedDB -> localStorage -> seed)
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Salva automaticamente após hidratação
  useEffect(() => {
    if (!hydrated) return;
    void saveAppState(state);
  }, [state, hydrated]);

  // Aplica tema selecionado no HTML e na meta theme-color
  useEffect(() => {
    const theme = state.settings.theme;
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    if (theme === 'light') {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLOR[theme]);
    }
  }, [state.settings.theme]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    state.topics.forEach((t) => set.add(t.name));
    state.questions.forEach((q) => set.add(q.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [state.topics, state.questions]);

  const handleToggleTopic = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === id ? { ...t, active: !t.active } : t)),
    }));
  }, []);

  const handleAddTopic = useCallback(
    (name: string) => {
      const newTopic = {
        id: generateId('topic'),
        name,
        category: 'Personalizado',
        active: true,
        createdAt: getLocalISOString(),
      };
      setState((prev) => ({
        ...prev,
        topics: [newTopic, ...prev.topics],
      }));
      notify('success', `Tema "${name}" adicionado e ativado.`);
    },
    [notify]
  );

  const handleChangeFormat = useCallback((format: PreferredFormat) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, defaultFormat: format },
    }));
  }, []);

  const handleChangeTheme = useCallback((theme: ThemeId) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  const handleGenerateDailyAI = useCallback(
    async (format: PreferredFormat) => {
      const activeNames = state.topics.filter((t) => t.active).map((t) => t.name);
      if (activeNames.length === 0) {
        notify('error', 'Ative pelo menos um tema antes de gerar a bateria.');
        return;
      }

      setIsGenerating(true);
      try {
        const generated = await generateDailyQuestionsAI({
          topics: activeNames,
          format,
          count: 10,
        });

        const dateKey = getLocalDateKey();
        const now = getLocalISOString();
        const session: DailySession = {
          dateKey,
          questionIds: generated.map((q) => q.id),
          answers: {},
          topicsUsed: activeNames,
          formatUsed: format,
          completed: false,
          createdAt: now,
          updatedAt: now,
        };

        setState((prev) => ({
          ...prev,
          questions: [...generated, ...prev.questions],
          dailySessions: {
            ...prev.dailySessions,
            [dateKey]: session,
          },
        }));
        notify('success', `Bateria diária com ${generated.length} questões gerada pela IA.`);
      } catch (err) {
        notify(
          'error',
          err instanceof Error ? err.message : 'Não foi possível gerar a bateria via IA.'
        );
      } finally {
        setIsGenerating(false);
      }
    },
    [state.topics, notify]
  );

  const handleBuildDailyOffline = useCallback(
    (format: PreferredFormat) => {
      const activeNames = state.topics.filter((t) => t.active).map((t) => t.name.toLowerCase());
      const matchesFormat = (q: Question) =>
        format === 'misto' ? true : q.format === format;

      const prioritized = state.questions.filter(
        (q) =>
          matchesFormat(q) &&
          (activeNames.length === 0 || activeNames.includes(q.subject.toLowerCase()))
      );
      const secondary = state.questions.filter(
        (q) => matchesFormat(q) && !prioritized.some((p) => p.id === q.id)
      );
      const remainder = state.questions.filter(
        (q) => !prioritized.some((p) => p.id === q.id) && !secondary.some((s) => s.id === q.id)
      );

      const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);
      const chosen = [...shuffle(prioritized), ...shuffle(secondary), ...shuffle(remainder)].slice(
        0,
        10
      );

      if (chosen.length === 0) {
        notify('error', 'Seu banco de questões está vazio. Adicione questões primeiro.');
        return;
      }

      const dateKey = getLocalDateKey();
      const now = getLocalISOString();
      const session: DailySession = {
        dateKey,
        questionIds: chosen.map((q) => q.id),
        answers: {},
        topicsUsed: Array.from(new Set(chosen.map((q) => q.subject))),
        formatUsed: format,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        dailySessions: {
          ...prev.dailySessions,
          [dateKey]: session,
        },
      }));
      notify('success', `Bateria offline montada com ${chosen.length} questões.`);
    },
    [state.topics, state.questions, notify]
  );

  const handleAnswerDaily = useCallback(
    (dateKey: string, questionId: string, selectedIndex: number) => {
      setState((prev) => {
        const session = prev.dailySessions[dateKey];
        const question = prev.questions.find((q) => q.id === questionId);
        if (!session || !question) return prev;
        if (typeof session.answers[questionId] === 'number') return prev;

        const nextAnswers = { ...session.answers, [questionId]: selectedIndex };
        const completed = Object.keys(nextAnswers).length >= session.questionIds.length;
        const now = getLocalISOString();

        const attempt: AttemptRecord = {
          id: generateId('att'),
          questionId: question.id,
          subject: question.subject,
          dateKey,
          selectedIndex,
          isCorrect: selectedIndex === question.correctIndex,
          context: 'diario',
          answeredAt: now,
        };

        return {
          ...prev,
          attempts: [attempt, ...prev.attempts],
          dailySessions: {
            ...prev.dailySessions,
            [dateKey]: {
              ...session,
              answers: nextAnswers,
              completed,
              updatedAt: now,
            },
          },
        };
      });
    },
    []
  );

  const handleGenerateTopicAI = useCallback(
    async (params: {
      subject: string;
      topic: string;
      sourceContent: string;
      board: string;
      format: PreferredFormat;
      count: number;
    }): Promise<boolean> => {
      setIsGenerating(true);
      try {
        const generated = await generateTopicQuestionsAI(params);
        setState((prev) => ({
          ...prev,
          questions: [...generated, ...prev.questions],
        }));
        notify('success', `${generated.length} questões geradas e adicionadas ao banco.`);
        return true;
      } catch (err) {
        notify(
          'error',
          err instanceof Error ? err.message : 'Erro ao gerar questões por conteúdo.'
        );
        return false;
      } finally {
        setIsGenerating(false);
      }
    },
    [notify]
  );

  const handleSaveManualQuestion = useCallback(
    (question: Question, isEdit: boolean) => {
      setState((prev) => ({
        ...prev,
        questions: isEdit
          ? prev.questions.map((q) => (q.id === question.id ? question : q))
          : [question, ...prev.questions],
      }));
      setManualModalState({ open: false, editing: null });
      notify('success', isEdit ? 'Questão atualizada.' : 'Questão adicionada ao banco.');
    },
    [notify]
  );

  const handleDeleteQuestion = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        questions: prev.questions.filter((q) => q.id !== id),
      }));
      notify('info', 'Questão removida do banco.');
    },
    [notify]
  );

  const handlePracticeAnswer = useCallback((question: Question, selectedIndex: number) => {
    const attempt: AttemptRecord = {
      id: generateId('att'),
      questionId: question.id,
      subject: question.subject,
      dateKey: getLocalDateKey(),
      selectedIndex,
      isCorrect: selectedIndex === question.correctIndex,
      context: 'avulsa',
      answeredAt: getLocalISOString(),
    };
    setState((prev) => ({
      ...prev,
      attempts: [attempt, ...prev.attempts],
    }));
  }, []);

  const handleGenerateEditalSimulado = useCallback(
    async (params: {
      editalText: string;
      fileBase64?: string;
      fileMimeType?: string;
      fileName?: string;
      questionCount: number;
      format: PreferredFormat;
      boardOverride?: string;
    }): Promise<string | null> => {
      setIsGenerating(true);
      try {
        const result = await generateEditalSimuladoAI(params);
        const now = getLocalISOString();
        const examId = generateId('sim');
        const newExam: MockExam = {
          id: examId,
          title: result.title,
          board: result.board,
          role: result.role,
          format: params.format,
          editalSummary: result.editalSummary,
          distribution: result.distribution,
          questionIds: result.questions.map((q) => q.id),
          answers: {},
          durationMinutes: result.durationMinutes,
          elapsedSeconds: 0,
          status: 'em_andamento',
          correctCount: 0,
          totalCount: result.questions.length,
          dateKey: getLocalDateKey(),
          createdAt: now,
        };

        setState((prev) => ({
          ...prev,
          questions: [...result.questions, ...prev.questions],
          mockExams: [newExam, ...prev.mockExams],
        }));
        notify('success', `Simulado "${result.title}" criado com ${result.questions.length} questões.`);
        return examId;
      } catch (err) {
        notify(
          'error',
          err instanceof Error ? err.message : 'Não foi possível gerar o simulado do edital.'
        );
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [notify]
  );

  const handleBuildOfflineSimulado = useCallback(
    (questionCount: number, title: string): string | null => {
      const shuffled = [...state.questions].sort(() => Math.random() - 0.5);
      const chosen = shuffled.slice(0, Math.max(1, questionCount));
      if (chosen.length === 0) {
        notify('error', 'Não há questões no banco local para montar o simulado.');
        return null;
      }

      const bySubject = new Map<string, Set<string>>();
      const counts = new Map<string, number>();
      chosen.forEach((q) => {
        counts.set(q.subject, (counts.get(q.subject) ?? 0) + 1);
        const set = bySubject.get(q.subject) ?? new Set<string>();
        set.add(q.topic);
        bySubject.set(q.subject, set);
      });

      const examId = generateId('sim');
      const newExam: MockExam = {
        id: examId,
        title,
        board: 'Banco Local',
        role: 'Treino Offline',
        format: 'misto',
        editalSummary: 'Simulado montado instantaneamente com questões armazenadas offline.',
        distribution: Array.from(counts.entries()).map(([subject, qCount]) => ({
          subject,
          topics: Array.from(bySubject.get(subject) ?? []),
          questionCount: qCount,
        })),
        questionIds: chosen.map((q) => q.id),
        answers: {},
        durationMinutes: Math.max(15, chosen.length * 3),
        elapsedSeconds: 0,
        status: 'em_andamento',
        correctCount: 0,
        totalCount: chosen.length,
        dateKey: getLocalDateKey(),
        createdAt: getLocalISOString(),
      };

      setState((prev) => ({
        ...prev,
        mockExams: [newExam, ...prev.mockExams],
      }));
      notify('success', `Simulado offline iniciado com ${chosen.length} questões.`);
      return examId;
    },
    [state.questions, notify]
  );

  const handleAnswerExamQuestion = useCallback(
    (examId: string, questionId: string, selectedIndex: number) => {
      setState((prev) => ({
        ...prev,
        mockExams: prev.mockExams.map((m) =>
          m.id === examId && m.status === 'em_andamento'
            ? { ...m, answers: { ...m.answers, [questionId]: selectedIndex } }
            : m
        ),
      }));
    },
    []
  );

  const handleUpdateExamElapsed = useCallback((examId: string, elapsedSeconds: number) => {
    setState((prev) => ({
      ...prev,
      mockExams: prev.mockExams.map((m) =>
        m.id === examId && m.status === 'em_andamento' ? { ...m, elapsedSeconds } : m
      ),
    }));
  }, []);

  const handleFinishExam = useCallback(
    (examId: string) => {
      let summaryText = 'Simulado finalizado.';
      setState((prev) => {
        const exam = prev.mockExams.find((m) => m.id === examId);
        if (!exam || exam.status === 'concluido') return prev;

        const qMap = new Map(prev.questions.map((q) => [q.id, q]));
        const now = getLocalISOString();
        const dateKey = getLocalDateKey();
        const newAttempts: AttemptRecord[] = [];
        let correctCount = 0;

        for (const qId of exam.questionIds) {
          const q = qMap.get(qId);
          if (!q) continue;
          const selected = exam.answers[qId];
          if (typeof selected === 'number') {
            const isCorrect = selected === q.correctIndex;
            if (isCorrect) correctCount += 1;
            newAttempts.push({
              id: generateId('att'),
              questionId: q.id,
              subject: q.subject,
              dateKey,
              selectedIndex: selected,
              isCorrect,
              context: 'simulado',
              answeredAt: now,
            });
          }
        }

        summaryText = `Simulado entregue: ${correctCount}/${exam.questionIds.length} acertos.`;

        return {
          ...prev,
          attempts: [...newAttempts, ...prev.attempts],
          mockExams: prev.mockExams.map((m) =>
            m.id === examId
              ? {
                  ...m,
                  status: 'concluido',
                  correctCount,
                  totalCount: exam.questionIds.length,
                  finishedAt: now,
                }
              : m
          ),
        };
      });
      notify('success', summaryText);
    },
    [notify]
  );

  const handleDeleteExam = useCallback(
    (examId: string) => {
      setState((prev) => ({
        ...prev,
        mockExams: prev.mockExams.filter((m) => m.id !== examId),
      }));
      notify('info', 'Simulado excluído do histórico.');
    },
    [notify]
  );

  const handleImportState = useCallback(
    (incoming: AppState, mode: 'merge' | 'replace') => {
      setState((prev) => (mode === 'merge' ? mergeAppStates(prev, incoming) : incoming));
      notify(
        'success',
        mode === 'merge'
          ? 'Backup mesclado ao banco local com sucesso.'
          : 'Dados restaurados com sucesso.'
      );
    },
    [notify]
  );

  return (
    <div
      className="min-h-screen flex flex-col min-w-0"
      style={{
        overflowX: 'clip',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Faixa fixa de proteção superior (Android status bar >= 32px) */}
      <div
        className="fixed top-0 left-0 right-0 z-50 h-safe-top pointer-events-none"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
        aria-hidden="true"
      />

      {/* Espaçador do safe-top para o fluxo do documento */}
      <div className="h-safe-top shrink-0" aria-hidden="true" />

      {/* Cabeçalho sticky posicionado abaixo da faixa safe-top: apenas logo + versão (e nav desktop) */}
      <header
        className="sticky top-safe-top z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6 min-w-0">
          {/* Logo + versão 1.0.0 */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <img
              src="/icon.svg"
              alt="Logo Aprova10"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="font-display text-base font-extrabold tracking-tight">
              Aprova10
            </span>
            <span
              className="text-xs font-mono-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {APP_VERSION}
            </span>
          </div>

          {/* Navegação superior no Desktop */}
          <nav className="hidden md:flex items-center gap-2 shrink-0" aria-label="Navegação principal">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pb-24 md:pb-12 min-w-0">
        {activeTab === 'diario' && (
          <DailyStudyTab
            topics={state.topics}
            questions={state.questions}
            dailySessions={state.dailySessions}
            defaultFormat={state.settings.defaultFormat}
            isGenerating={isGenerating}
            onToggleTopic={handleToggleTopic}
            onAddTopic={handleAddTopic}
            onChangeFormat={handleChangeFormat}
            onGenerateDailyAI={handleGenerateDailyAI}
            onBuildDailyOffline={handleBuildDailyOffline}
            onAnswerDaily={handleAnswerDaily}
          />
        )}

        {activeTab === 'simulados' && (
          <SimuladosTab
            mockExams={state.mockExams}
            questions={state.questions}
            defaultSimuladoSize={state.settings.defaultSimuladoSize}
            isGenerating={isGenerating}
            onGenerateEditalSimulado={handleGenerateEditalSimulado}
            onBuildOfflineSimulado={handleBuildOfflineSimulado}
            onAnswerExamQuestion={handleAnswerExamQuestion}
            onUpdateExamElapsed={handleUpdateExamElapsed}
            onFinishExam={handleFinishExam}
            onDeleteExam={handleDeleteExam}
          />
        )}

        {activeTab === 'banco' && (
          <QuestionBankTab
            questions={state.questions}
            onOpenManualModal={(q) => setManualModalState({ open: true, editing: q ?? null })}
            onOpenAiTopicModal={() => setAiTopicModalOpen(true)}
            onDeleteQuestion={handleDeleteQuestion}
            onPracticeAnswer={handlePracticeAnswer}
          />
        )}

        {activeTab === 'painel' && (
          <DashboardTab
            state={state}
            onChangeTheme={handleChangeTheme}
            onImportState={handleImportState}
            onNotify={notify}
          />
        )}
      </main>

      {/* Barra de navegação fixa na base no Mobile (4 abas) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t backdrop-blur-md pb-safe-bottom"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 95%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="Navegação inferior"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Global de Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 rounded-xl border px-4 py-3 shadow-lg flex items-center justify-between gap-3 min-w-0"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor:
              toast.type === 'error'
                ? 'var(--danger)'
                : toast.type === 'success'
                ? 'var(--accent)'
                : 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="text-xs sm:text-sm leading-snug min-w-0 break-words">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fechar aviso"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Modais Dedicados */}
      {manualModalState.open && (
        <ManualQuestionModal
          initialQuestion={manualModalState.editing}
          availableSubjects={availableSubjects}
          onClose={() => setManualModalState({ open: false, editing: null })}
          onSave={handleSaveManualQuestion}
        />
      )}

      {aiTopicModalOpen && (
        <AiTopicModal
          availableSubjects={availableSubjects}
          defaultFormat={state.settings.defaultFormat}
          isGenerating={isGenerating}
          onClose={() => setAiTopicModalOpen(false)}
          onGenerate={handleGenerateTopicAI}
        />
      )}
    </div>
  );
}
