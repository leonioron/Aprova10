import { useMemo, useState } from 'react';
import type { AttemptRecord } from '../types';
import { formatDateKeyShort, getRecentLocalDateKeys } from '../utils/dates';
import { formatPercent } from '../utils/validation';

interface PerformanceChartProps {
  attempts: AttemptRecord[];
}

type ChartMode = '7d' | '14d' | 'subjects';

interface ChartBarDatum {
  key: string;
  label: string;
  fullLabel: string;
  total: number;
  correct: number;
}

export function PerformanceChart({ attempts }: PerformanceChartProps) {
  const [mode, setMode] = useState<ChartMode>('7d');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const data: ChartBarDatum[] = useMemo(() => {
    if (mode === 'subjects') {
      const map = new Map<string, { total: number; correct: number }>();
      for (const att of attempts) {
        const cur = map.get(att.subject) ?? { total: 0, correct: 0 };
        cur.total += 1;
        if (att.isCorrect) cur.correct += 1;
        map.set(att.subject, cur);
      }
      return Array.from(map.entries())
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 7)
        .map(([subject, stat]) => ({
          key: subject,
          label: subject.length > 10 ? `${subject.slice(0, 9)}…` : subject,
          fullLabel: subject,
          total: stat.total,
          correct: stat.correct,
        }));
    }

    const days = mode === '14d' ? 14 : 7;
    const keys = getRecentLocalDateKeys(days);
    const byDate = new Map<string, { total: number; correct: number }>();
    for (const att of attempts) {
      const cur = byDate.get(att.dateKey) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (att.isCorrect) cur.correct += 1;
      byDate.set(att.dateKey, cur);
    }

    return keys.map((k) => {
      const stat = byDate.get(k) ?? { total: 0, correct: 0 };
      const short = formatDateKeyShort(k);
      return {
        key: k,
        label: days === 14 ? short.slice(0, 2) : short,
        fullLabel: short,
        total: stat.total,
        correct: stat.correct,
      };
    });
  }, [attempts, mode]);

  const maxValue = useMemo(() => {
    const max = data.reduce((acc, d) => Math.max(acc, d.total), 0);
    return Math.max(10, Math.ceil(max / 5) * 5);
  }, [data]);

  const totalSum = useMemo(() => data.reduce((s, d) => s + d.total, 0), [data]);
  const correctSum = useMemo(() => data.reduce((s, d) => s + d.correct, 0), [data]);

  const activeDatum = useMemo(() => {
    if (!selectedKey) return null;
    return data.find((d) => d.key === selectedKey) ?? null;
  }, [data, selectedKey]);

  const chartWidth = 640;
  const chartHeight = 230;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 22;
  const padBottom = 36;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <section
      className="rounded-2xl border p-4 sm:p-6 min-w-0"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 min-w-0">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold tracking-tight">
            Total de Questões vs. Acertos
          </h2>
          <p className="text-xs font-mono-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {activeDatum
              ? `${activeDatum.fullLabel}: ${activeDatum.total} questões · ${activeDatum.correct} acertos (${formatPercent(activeDatum.correct, activeDatum.total)}%)`
              : `No período: ${totalSum} questões · ${correctSum} acertos (${formatPercent(correctSum, totalSum)}%)`}
          </p>
        </div>

        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border shrink-0"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {(
            [
              { id: '7d', label: '7 dias' },
              { id: '14d', label: '14 dias' },
              { id: 'subjects', label: 'Matérias' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setSelectedKey(null);
                }}
                className="min-h-[44px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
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
      </div>

      {/* Legenda clara (cor + texto) */}
      <div className="flex flex-wrap items-center gap-4 text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>
        <span className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-sm inline-block"
            style={{ backgroundColor: 'var(--chart-total)' }}
          />
          <span>Total de questões</span>
        </span>
        <span className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-sm inline-block"
            style={{ backgroundColor: 'var(--chart-correct)' }}
          />
          <span>Acertos</span>
        </span>
      </div>

      {data.length === 0 ? (
        <div
          className="rounded-xl border py-10 px-4 text-center text-sm"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          Responda questões na aba Diário, Simulados ou Banco para visualizar seu gráfico.
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-hidden">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Gráfico comparativo de total de questões e acertos"
          >
            {/* Linhas de grade horizontais */}
            {gridTicks.map((ratio) => {
              const y = padTop + innerH - ratio * innerH;
              const val = Math.round(maxValue * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Grupos de barras (Total vs Acertos) */}
            {data.map((d, idx) => {
              const slotW = innerW / data.length;
              const centerX = padLeft + idx * slotW + slotW / 2;
              const barGap = 3;
              const barW = Math.min(20, Math.max(7, (slotW - 14) / 2));

              const totalH = (d.total / maxValue) * innerH;
              const correctH = (d.correct / maxValue) * innerH;
              const totalY = padTop + innerH - totalH;
              const correctY = padTop + innerH - correctH;
              const isSelected = selectedKey === d.key;

              return (
                <g
                  key={d.key}
                  onClick={() => setSelectedKey((cur) => (cur === d.key ? null : d.key))}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Área clicável invisível */}
                  <rect
                    x={padLeft + idx * slotW}
                    y={padTop}
                    width={slotW}
                    height={innerH + padBottom}
                    fill={isSelected ? 'var(--accent-soft)' : 'transparent'}
                    rx="6"
                  />

                  {/* Barra Total de Questões */}
                  <rect
                    x={centerX - barW - barGap / 2}
                    y={totalY}
                    width={barW}
                    height={Math.max(d.total > 0 ? 3 : 0, totalH)}
                    rx="4"
                    fill="var(--chart-total)"
                  />

                  {/* Barra Acertos */}
                  <rect
                    x={centerX + barGap / 2}
                    y={correctY}
                    width={barW}
                    height={Math.max(d.correct > 0 ? 3 : 0, correctH)}
                    rx="4"
                    fill="var(--chart-correct)"
                  />

                  {/* Valores numéricos acima das barras quando houver dados */}
                  {d.total > 0 && (
                    <text
                      x={centerX}
                      y={Math.min(totalY, correctY) - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--text-secondary)"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {d.correct}/{d.total}
                    </text>
                  )}

                  {/* Rótulo do eixo X */}
                  <text
                    x={centerX}
                    y={chartHeight - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fill={isSelected ? 'var(--accent)' : 'var(--text-muted)'}
                    fontWeight={isSelected ? '700' : '500'}
                    fontFamily="DM Sans, sans-serif"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
