export type ThemeId = 'dark' | 'light' | 'colorful';

export type QuestionFormat = 'multipla_escolha' | 'certo_errado';

export type PreferredFormat = 'multipla_escolha' | 'certo_errado' | 'misto';

export type QuestionSource = 'ia' | 'manual' | 'edital' | 'base';

export type TabId = 'diario' | 'simulados' | 'banco' | 'painel';

export interface StudyTopic {
  id: string;
  name: string;
  category: string;
  active: boolean;
  createdAt: string;
}

export interface Question {
  id: string;
  subject: string;
  topic: string;
  board: string;
  year: number;
  format: QuestionFormat;
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: QuestionSource;
  createdAt: string;
}

export interface AttemptRecord {
  id: string;
  questionId: string;
  subject: string;
  dateKey: string; // YYYY-MM-DD local
  selectedIndex: number;
  isCorrect: boolean;
  context: 'diario' | 'simulado' | 'avulsa';
  answeredAt: string;
}

export interface DailySession {
  dateKey: string; // YYYY-MM-DD local
  questionIds: string[];
  answers: Record<string, number>; // questionId -> selectedIndex
  topicsUsed: string[];
  formatUsed: PreferredFormat;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EditalDistributionItem {
  subject: string;
  topics: string[];
  questionCount: number;
  weightNote?: string;
}

export interface MockExam {
  id: string;
  title: string;
  board: string;
  role: string;
  format: PreferredFormat;
  editalSummary: string;
  distribution: EditalDistributionItem[];
  questionIds: string[];
  answers: Record<string, number>;
  durationMinutes: number;
  elapsedSeconds: number;
  status: 'em_andamento' | 'concluido';
  correctCount: number;
  totalCount: number;
  dateKey: string;
  createdAt: string;
  finishedAt?: string;
}

export interface AppSettings {
  theme: ThemeId;
  defaultFormat: PreferredFormat;
  defaultSimuladoSize: number;
  schemaVersion: number;
}

export interface AppState {
  topics: StudyTopic[];
  questions: Question[];
  attempts: AttemptRecord[];
  dailySessions: Record<string, DailySession>;
  mockExams: MockExam[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface BackupPayload {
  app: 'Aprova10';
  appVersion: string;
  exportedAt: string;
  data: AppState;
}
