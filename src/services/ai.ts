import type { EditalDistributionItem, PreferredFormat, Question, QuestionSource } from '../types';
import { generateId, getLocalISOString } from '../utils/dates';

interface ApiQuestionPayload {
  subject: string;
  topic: string;
  board: string;
  year: number;
  format: 'multipla_escolha' | 'certo_errado';
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function hydrateQuestions(items: ApiQuestionPayload[], source: QuestionSource): Question[] {
  const now = getLocalISOString();
  return items.map((item) => ({
    id: generateId('q'),
    subject: item.subject,
    topic: item.topic,
    board: item.board,
    year: item.year,
    format: item.format,
    statement: item.statement,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
    source,
    createdAt: now,
  }));
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Sem conexão com o servidor de IA no momento. Você ainda pode estudar offline usando seu banco local ou criar questões manualmente.'
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Resposta inesperada do servidor (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Erro no servidor (HTTP ${response.status}).`;
    throw new Error(errMsg);
  }

  return data as T;
}

export async function generateDailyQuestionsAI(params: {
  topics: string[];
  format: PreferredFormat;
  count?: number;
  board?: string;
}): Promise<Question[]> {
  const data = await postJson<{ questions: ApiQuestionPayload[] }>('/api/ai/daily-questions', {
    topics: params.topics,
    format: params.format,
    count: params.count ?? 10,
    board: params.board ?? '',
  });
  return hydrateQuestions(data.questions, 'ia');
}

export async function generateTopicQuestionsAI(params: {
  subject: string;
  topic: string;
  sourceContent: string;
  board: string;
  format: PreferredFormat;
  count: number;
}): Promise<Question[]> {
  const data = await postJson<{ questions: ApiQuestionPayload[] }>('/api/ai/topic-questions', params);
  return hydrateQuestions(data.questions, 'ia');
}

export interface EditalSimuladoResponse {
  title: string;
  board: string;
  role: string;
  durationMinutes: number;
  editalSummary: string;
  distribution: EditalDistributionItem[];
  questions: Question[];
}

export async function generateEditalSimuladoAI(params: {
  editalText: string;
  fileBase64?: string;
  fileMimeType?: string;
  fileName?: string;
  questionCount: number;
  format: PreferredFormat;
  boardOverride?: string;
}): Promise<EditalSimuladoResponse> {
  const data = await postJson<{
    title: string;
    board: string;
    role: string;
    durationMinutes: number;
    editalSummary: string;
    distribution: EditalDistributionItem[];
    questions: ApiQuestionPayload[];
  }>('/api/ai/edital-simulado', params);

  return {
    title: data.title,
    board: data.board,
    role: data.role,
    durationMinutes: data.durationMinutes,
    editalSummary: data.editalSummary,
    distribution: data.distribution,
    questions: hydrateQuestions(data.questions, 'edital'),
  };
}
