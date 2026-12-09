import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { APP_VERSION } from '../data/seed';
import type { AppState, BackupPayload } from '../types';
import { getLocalDateKey, getLocalISOString } from '../utils/dates';

export function buildBackupJson(state: AppState): string {
  const payload: BackupPayload = {
    app: 'Aprova10',
    appVersion: APP_VERSION,
    exportedAt: getLocalISOString(),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPerformanceCsv(state: AppState): string {
  const header = [
    'Data',
    'Contexto',
    'Disciplina',
    'Tema',
    'Banca',
    'Formato',
    'Resultado',
    'RespondidoEm',
  ];

  const questionIndex = new Map(state.questions.map((q) => [q.id, q]));

  const rows = state.attempts.map((a) => {
    const q = questionIndex.get(a.questionId);
    return [
      a.dateKey,
      a.context,
      a.subject,
      q?.topic ?? '-',
      q?.board ?? '-',
      q?.format === 'certo_errado' ? 'Certo/Errado' : 'Múltipla Escolha',
      a.isCorrect ? 'Acerto' : 'Erro',
      a.answeredAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // Adiciona BOM UTF-8 para abrir corretamente acentos no Excel/Planilhas
  return '\uFEFF' + [header.join(','), ...rows].join('\n');
}

async function deliverFile(
  fileName: string,
  content: string,
  mimeType: string,
  shareTitle: string
): Promise<'native_share' | 'web_download'> {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    await Share.share({
      title: shareTitle,
      text: `Arquivo exportado do Aprova10 (${fileName})`,
      url: saved.uri,
      dialogTitle: shareTitle,
    });
    return 'native_share';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'web_download';
}

export async function exportStateJsonFile(state: AppState): Promise<'native_share' | 'web_download'> {
  const dateKey = getLocalDateKey();
  const content = buildBackupJson(state);
  return deliverFile(
    `aprova10-backup-${dateKey}.json`,
    content,
    'application/json;charset=utf-8',
    'Exportar backup Aprova10 (JSON)'
  );
}

export async function exportReportCsvFile(state: AppState): Promise<'native_share' | 'web_download'> {
  const dateKey = getLocalDateKey();
  const content = buildPerformanceCsv(state);
  return deliverFile(
    `aprova10-relatorio-${dateKey}.csv`,
    content,
    'text/csv;charset=utf-8',
    'Exportar relatório Aprova10 (CSV)'
  );
}

export async function copyTextFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // continua para fallback textarea
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
