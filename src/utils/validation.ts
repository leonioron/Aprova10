import type { AppState, BackupPayload, Question, QuestionFormat } from '../types';

export interface QuestionFormValues {
  subject: string;
  topic: string;
  board: string;
  year: number;
  format: QuestionFormat;
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function validateQuestionForm(values: QuestionFormValues): string | null {
  if (!values.subject.trim()) return 'Informe a disciplina da questão.';
  if (!values.topic.trim()) return 'Informe o tema específico.';
  if (!values.statement.trim() || values.statement.trim().length < 12) {
    return 'O enunciado precisa ter pelo menos 12 caracteres.';
  }

  const requiredCount = values.format === 'certo_errado' ? 2 : 5;
  if (values.options.length < requiredCount) {
    return `Preencha todas as ${requiredCount} alternativas.`;
  }

  for (let i = 0; i < requiredCount; i++) {
    if (!values.options[i] || !values.options[i].trim()) {
      return `Preencha a alternativa ${values.format === 'certo_errado' ? (i === 0 ? 'Certo' : 'Errado') : String.fromCharCode(65 + i)}.`;
    }
  }

  if (values.correctIndex < 0 || values.correctIndex >= requiredCount) {
    return 'Selecione o gabarito correto.';
  }

  if (!values.explanation.trim()) {
    return 'Adicione um comentário breve explicando o gabarito.';
  }

  return null;
}

export function validateTopicName(name: string, existingNames: string[]): string | null {
  const cleaned = name.trim();
  if (cleaned.length < 2) return 'Digite um nome de tema com pelo menos 2 caracteres.';
  if (cleaned.length > 80) return 'O nome do tema deve ter no máximo 80 caracteres.';
  const exists = existingNames.some((n) => n.trim().toLowerCase() === cleaned.toLowerCase());
  if (exists) return 'Esse tema já está cadastrado na sua lista.';
  return null;
}

export function parseAndValidateBackupJson(rawText: string): { state?: AppState; error?: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload> | Partial<AppState>;
    const candidate =
      parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data
        ? (parsed.data as Partial<AppState>)
        : (parsed as Partial<AppState>);

    if (!candidate || typeof candidate !== 'object') {
      return { error: 'Arquivo JSON inválido.' };
    }

    if (!Array.isArray(candidate.questions) || !Array.isArray(candidate.topics)) {
      return { error: 'O JSON não contém a estrutura esperada do Aprova10 (temas e questões).' };
    }

    const sanitizedQuestions: Question[] = candidate.questions.filter(
      (q): q is Question =>
        Boolean(
          q &&
            typeof q.id === 'string' &&
            typeof q.statement === 'string' &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            typeof q.correctIndex === 'number'
        )
    );

    const state: AppState = {
      topics: candidate.topics,
      questions: sanitizedQuestions,
      attempts: Array.isArray(candidate.attempts) ? candidate.attempts : [],
      dailySessions:
        candidate.dailySessions && typeof candidate.dailySessions === 'object'
          ? candidate.dailySessions
          : {},
      mockExams: Array.isArray(candidate.mockExams) ? candidate.mockExams : [],
      settings: {
        theme:
          candidate.settings?.theme === 'light' || candidate.settings?.theme === 'colorful'
            ? candidate.settings.theme
            : 'dark',
        defaultFormat:
          candidate.settings?.defaultFormat === 'certo_errado' ||
          candidate.settings?.defaultFormat === 'misto'
            ? candidate.settings.defaultFormat
            : 'multipla_escolha',
        defaultSimuladoSize:
          typeof candidate.settings?.defaultSimuladoSize === 'number' &&
          candidate.settings.defaultSimuladoSize >= 5 &&
          candidate.settings.defaultSimuladoSize <= 40
            ? candidate.settings.defaultSimuladoSize
            : 15,
        schemaVersion: 1,
      },
    };

    return { state };
  } catch {
    return { error: 'Não foi possível ler o JSON. Verifique se o conteúdo está completo e válido.' };
  }
}

export function optionLabel(format: QuestionFormat, index: number): string {
  if (format === 'certo_errado') {
    return index === 0 ? 'C' : 'E';
  }
  return String.fromCharCode(65 + index);
}

export function formatPercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
