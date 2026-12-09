import { useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Moon,
  Palette,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { AppState, ThemeId } from '../types';
import { buildBackupJson, copyTextFallback, exportReportCsvFile, exportStateJsonFile } from '../services/export';
import { formatPercent, parseAndValidateBackupJson } from '../utils/validation';
import { PaginationBar } from './PaginationBar';
import { PerformanceChart } from './PerformanceChart';

interface DashboardTabProps {
  state: AppState;
  onChangeTheme: (theme: ThemeId) => void;
  onImportState: (incoming: AppState, mode: 'merge' | 'replace') => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PAGE_SIZE = 5;

const THEMES: Array<{ id: ThemeId; name: string; desc: string; preview: [string, string, string] }> = [
  {
    id: 'dark',
    name: 'Escuro',
    desc: '#090D14 · Esmeralda',
    preview: ['#090D14', '#121824', '#10B981'],
  },
  {
    id: 'light',
    name: 'Claro',
    desc: 'Editorial · Alto contraste',
    preview: ['#F4F7FA', '#FFFFFF', '#059669'],
  },
  {
    id: 'colorful',
    name: 'Colorido',
    desc: 'Índigo · Turquesa & Âmbar',
    preview: ['#0D1025', '#171B3A', '#F59E0B'],
  },
];

export function DashboardTab({
  state,
  onChangeTheme,
  onImportState,
  onNotify,
}: DashboardTabProps) {
  const [subjectPage, setSubjectPage] = useState(1);
  const subjectTopRef = useRef<HTMLDivElement>(null);

  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [jsonTextBuffer, setJsonTextBuffer] = useState('');
  const [pendingReplaceState, setPendingReplaceState] = useState<AppState | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);

  const totalAttempts = state.attempts.length;
  const totalCorrect = useMemo(
    () => state.attempts.filter((a) => a.isCorrect).length,
    [state.attempts]
  );
  const overallAccuracy = formatPercent(totalCorrect, totalAttempts);
  const finishedSimulados = useMemo(
    () => state.mockExams.filter((m) => m.status === 'concluido').length,
    [state.mockExams]
  );

  const subjectStats = useMemo(() => {
    const map = new Map<string, { total: number; correct: number }>();
    for (const a of state.attempts) {
      const cur = map.get(a.subject) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (a.isCorrect) cur.correct += 1;
      map.set(a.subject, cur);
    }
    return Array.from(map.entries())
      .map(([subject, stat]) => ({
        subject,
        total: stat.total,
        correct: stat.correct,
        accuracy: formatPercent(stat.correct, stat.total),
      }))
      .sort((a, b) => b.total - a.total);
  }, [state.attempts]);

  const paginatedSubjects = useMemo(() => {
    const start = (subjectPage - 1) * PAGE_SIZE;
    return subjectStats.slice(start, start + PAGE_SIZE);
  }, [subjectStats, subjectPage]);

  const handleExportJson = async () => {
    try {
      const method = await exportStateJsonFile(state);
      onNotify(
        'success',
        method === 'native_share'
          ? 'Backup JSON pronto para compartilhar.'
          : 'Arquivo JSON de backup baixado.'
      );
    } catch {
      onNotify('error', 'Falha ao exportar arquivo. Use a opção de copiar JSON em texto.');
    }
  };

  const handleExportCsv = async () => {
    if (state.attempts.length === 0) {
      onNotify('info', 'Responda pelo menos uma questão antes de exportar o relatório CSV.');
      return;
    }
    try {
      const method = await exportReportCsvFile(state);
      onNotify(
        'success',
        method === 'native_share'
          ? 'Relatório CSV pronto para compartilhar.'
          : 'Relatório CSV baixado com sucesso.'
      );
    } catch {
      onNotify('error', 'Não foi possível exportar o relatório CSV.');
    }
  };

  const processImportedJsonString = (raw: string) => {
    const { state: parsed, error } = parseAndValidateBackupJson(raw);
    if (error || !parsed) {
      onNotify('error', error ?? 'Backup inválido.');
      return;
    }

    if (importMode === 'replace') {
      setPendingReplaceState(parsed);
      return;
    }

    onImportState(parsed, 'merge');
    setJsonTextBuffer('');
    setShowTextFallback(false);
  };

  const handleJsonFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      processImportedJsonString(text);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCopyBackupText = async () => {
    const json = buildBackupJson(state);
    setJsonTextBuffer(json);
    const copied = await copyTextFallback(json);
    onNotify(
      copied ? 'success' : 'info',
      copied
        ? 'Backup JSON copiado para a área de transferência.'
        : 'Backup gerado na caixa abaixo para cópia manual.'
    );
  };

  return (
    <div className="pt-8 pb-6 space-y-6 min-w-0">
      {/* KPIs Principais */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        {[
          { label: 'Questões feitas', value: String(totalAttempts), accent: false },
          { label: 'Total de acertos', value: String(totalCorrect), accent: true },
          { label: 'Aproveitamento', value: `${overallAccuracy}%`, accent: true },
          { label: 'Simulados', value: String(finishedSimulados), accent: false },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border p-4 min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="text-xs truncate mb-1" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </p>
            <p
              className="text-2xl sm:text-3xl font-bold font-mono-nums"
              style={{ color: kpi.accent ? 'var(--accent)' : 'var(--text-primary)' }}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </section>

      {/* Gráfico Destaque: Total de Questões vs Acertos */}
      <PerformanceChart attempts={state.attempts} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0 items-start">
        {/* Desempenho por Disciplina (paginado 5) */}
        <section
          ref={subjectTopRef}
          className="lg:col-span-6 rounded-2xl border p-4 sm:p-6 min-w-0 scroll-mt-24"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
            <h2 className="text-base font-semibold truncate">Desempenho por Disciplina</h2>
            <span className="text-xs font-mono-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
              {subjectStats.length} matérias
            </span>
          </div>

          {subjectStats.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: 'var(--text-muted)' }}>
              Suas estatísticas por disciplina aparecerão aqui conforme responder questões.
            </p>
          ) : (
            <div className="space-y-3.5 min-w-0">
              {paginatedSubjects.map((item) => (
                <div key={item.subject} className="min-w-0">
                  <div className="flex items-center justify-between gap-2 text-sm mb-1.5 min-w-0">
                    <span className="font-medium truncate">{item.subject}</span>
                    <span className="text-xs font-mono-nums shrink-0" style={{ color: 'var(--text-secondary)' }}>
                      {item.correct}/{item.total} ·{' '}
                      <strong style={{ color: 'var(--accent)' }}>{item.accuracy}%</strong>
                    </span>
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.accuracy}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <PaginationBar
            currentPage={subjectPage}
            totalItems={subjectStats.length}
            pageSize={PAGE_SIZE}
            onPageChange={setSubjectPage}
            listTopRef={subjectTopRef}
          />
        </section>

        {/* Temas + Portabilidade Offline/WebView */}
        <div className="lg:col-span-6 space-y-6 min-w-0">
          {/* Seletor dos 3 Temas */}
          <section
            className="rounded-2xl border p-4 sm:p-6 min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h2 className="text-base font-semibold mb-3">Aparência (3 Temas)</h2>
            <div className="grid grid-cols-3 gap-2.5 min-w-0">
              {THEMES.map((t) => {
                const active = state.settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    className="min-h-[76px] rounded-xl border p-3 text-left flex flex-col justify-between gap-2 transition-colors min-w-0 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <span style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}>
                        {t.id === 'dark' ? (
                          <Moon className="w-4 h-4" />
                        ) : t.id === 'light' ? (
                          <Sun className="w-4 h-4" />
                        ) : (
                          <Palette className="w-4 h-4" />
                        )}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {t.preview.map((hex, i) => (
                          <span
                            key={i}
                            className="w-2.5 h-2.5 rounded-full border border-white/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{t.name}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Portabilidade de Dados (JSON + CSV + Fallback WebView) */}
          <section
            className="rounded-2xl border p-4 sm:p-6 space-y-4 min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Portabilidade de Dados</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Backup offline em JSON (mesclar ou substituir) e relatório em CSV.
              </p>
            </div>

            {/* Modo de importação */}
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-xl border min-w-0"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {(
                [
                  { id: 'merge', label: 'Mesclar dados' },
                  { id: 'replace', label: 'Substituir tudo' },
                ] as const
              ).map((opt) => {
                const active = importMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setImportMode(opt.id)}
                    className="min-h-[44px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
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

            {/* Botões de ação */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-0">
              <button
                type="button"
                onClick={handleExportJson}
                aria-label="Exportar backup JSON"
                className="min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>JSON</span>
              </button>

              <input
                ref={jsonFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => jsonFileInputRef.current?.click()}
                aria-label="Importar backup JSON"
                className="min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Importar</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                aria-label="Exportar relatório CSV"
                className="min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTextFallback((v) => !v)}
                aria-label="Copiar ou colar JSON em texto"
                className="min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: showTextFallback ? 'var(--accent-soft)' : 'var(--bg-input)',
                  borderColor: showTextFallback ? 'var(--accent)' : 'var(--border-hairline)',
                  color: showTextFallback ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <ClipboardCopy className="w-4 h-4 shrink-0" />
                <span>Texto</span>
              </button>
            </div>

            {/* Confirmação inline para Substituir Tudo */}
            {pendingReplaceState && (
              <div
                className="rounded-xl border p-3.5 flex items-center justify-between gap-3 min-w-0"
                style={{
                  backgroundColor: 'var(--danger-soft)',
                  borderColor: 'var(--danger)',
                }}
              >
                <p className="text-xs font-medium min-w-0" style={{ color: 'var(--text-primary)' }}>
                  Substituir todos os dados atuais por este backup ({pendingReplaceState.questions.length} questões)?
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onImportState(pendingReplaceState, 'replace');
                      setPendingReplaceState(null);
                      setJsonTextBuffer('');
                      setShowTextFallback(false);
                    }}
                    aria-label="Confirmar substituição total"
                    className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--danger)', color: '#FFFFFF' }}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingReplaceState(null)}
                    aria-label="Cancelar substituição"
                    className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Fallback Texto JSON para WebViews restritos */}
            {showTextFallback && (
              <div className="space-y-2.5 pt-2 border-t min-w-0" style={{ borderColor: 'var(--border-hairline)' }}>
                <textarea
                  rows={5}
                  value={jsonTextBuffer}
                  onChange={(e) => setJsonTextBuffer(e.target.value)}
                  placeholder="Cole aqui o JSON de backup ou clique em Copiar para gerar o texto atual..."
                  className="w-full rounded-xl border p-3 text-xs font-mono-nums"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={handleCopyBackupText}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Copiar JSON atual
                  </button>
                  <button
                    type="button"
                    disabled={!jsonTextBuffer.trim()}
                    onClick={() => processImportedJsonString(jsonTextBuffer)}
                    className="flex-1 min-h-[44px] px-3 rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    Aplicar JSON ({importMode === 'merge' ? 'Mesclar' : 'Substituir'})
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
