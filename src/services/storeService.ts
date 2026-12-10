import { SRSData } from '../lib/srs';
import { MODULES } from '../constants';

const TOTAL_LESSONS = MODULES.reduce((acc, m) => acc + m.lessons.length, 0);

function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeReadinessScore(progress: any): number {
  const completedCount = (progress.completedLessons || []).length;
  const lessonScore = Math.min(60, Math.round((completedCount / Math.max(1, TOTAL_LESSONS)) * 60));
  const examScore = (progress.examCount || 0) > 0
    ? Math.round(((progress.avgQuizScore || 0) / 100) * 25)
    : 0;
  const flashcardScore = Math.min(15, (progress.cardsMastered || 0) * 3);
  return Math.min(100, lessonScore + examScore + flashcardScore);
}

export const saveUserProgress = async (progress: any) => {
  const current = await getUserProgress() || {};
  const merged = { ...current, ...progress };
  merged.readinessScore = computeReadinessScore(merged);
  
  await fetch('/api/db/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(merged)
  });
};

export const getUserProgress = async () => {
  try {
    const response = await fetch('/api/db/progress');
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error("Error getting progress:", error);
    return null;
  }
};

export const addCompletedLesson = async (lessonTitle: string) => {
  const progress = await getUserProgress() || { completedLessons: [] };
  const completedLessons = [...(progress.completedLessons || [])];
  if (!completedLessons.includes(lessonTitle)) {
    completedLessons.push(lessonTitle);
  }

  const today = getTodayKey();
  const dailyActivity = { ...(progress.dailyActivity || {}) };
  const prevToday = dailyActivity[today] || { estudo: 0, revisao: 0 };
  dailyActivity[today] = {
    ...prevToday,
    estudo: prevToday.estudo + 20
  };

  await saveUserProgress({ completedLessons, dailyActivity });
};

export const saveFlashcard = async (card: { front: string, back: string, lessonId: string, srsData: SRSData }) => {
  const newCard = {
    ...card,
    id: (card as any).id || crypto.randomUUID()
  };

  await fetch('/api/db/flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newCard)
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-flashcards-updated'));
  }

  return newCard.id;
};

export const deleteFlashcard = async (id: string) => {
  await fetch(`/api/db/flashcards/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-flashcards-updated'));
  }
};

export const getAllFlashcards = async () => {
  try {
    const response = await fetch('/api/db/flashcards');
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error("Error getting all flashcards:", error);
    return [];
  }
};

export const getFlashcardsToReview = async () => {
  const allCards = await getAllFlashcards();
  const now = Date.now();
  return allCards.filter((f: any) => f.srsData.nextReview <= now);
};

export const updateCardSRSData = async (cardId: string, srsData: SRSData) => {
  const allCards = await getAllFlashcards();
  const card = allCards.find((f: any) => f.id === cardId);
  
  if (card) {
    const updatedCard = {
      ...card,
      srsData,
      lastReviewDate: Date.now()
    };
    await saveFlashcard(updatedCard as any);

    const updatedCards = allCards.map((c: any) => (c.id === cardId ? updatedCard : c));
    const cardsMastered = updatedCards.filter((c: any) => (c.srsData?.repetitions || 0) >= 2).length;

    const progress = await getUserProgress() || {};
    const today = getTodayKey();
    const dailyActivity = { ...(progress.dailyActivity || {}) };
    const prevToday = dailyActivity[today] || { estudo: 0, revisao: 0 };
    dailyActivity[today] = {
      ...prevToday,
      revisao: prevToday.revisao + 2
    };

    await saveUserProgress({ cardsMastered, dailyActivity });
  }
};

export const recordExamResult = async (score: number) => {
  const progress = await getUserProgress() || {};
  const prevCount = progress.examCount || 0;
  const prevAvg = progress.avgQuizScore || 0;
  const newCount = prevCount + 1;
  const newAvg = Math.round(((prevAvg * prevCount) + score) / newCount);

  const today = getTodayKey();
  const dailyActivity = { ...(progress.dailyActivity || {}) };
  const prevToday = dailyActivity[today] || { estudo: 0, revisao: 0 };
  dailyActivity[today] = {
    ...prevToday,
    estudo: prevToday.estudo + 15
  };

  await saveUserProgress({
    examCount: newCount,
    avgQuizScore: newAvg,
    lastExamScore: Math.round(score),
    dailyActivity
  });
};

export const logTutorInteraction = async (lessonTitle: string, question: string, answer: string) => {
  await fetch('/api/db/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonTitle, question, answer })
  });
};

export interface StudyNote {
  id: string;
  lessonTopic: string;
  sectionSubtitle: string;
  title: string;
  content: string;
  kind: 'note' | 'scratchpad';
  createdAt: number;
  updatedAt: number;
}

export interface StudyReminder {
  id: string;
  title: string;
  lessonTopic: string;
  dueDate: string;
  done: boolean;
  createdAt: number;
  updatedAt: number;
}

const SCRATCHPAD_ID = 'global-scratchpad';

function notifyNotesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-notes-updated'));
  }
}

function notifyRemindersUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-reminders-updated'));
  }
}

export const getStudyNotes = async (topic?: string): Promise<StudyNote[]> => {
  try {
    const params = new URLSearchParams({ kind: 'note' });
    if (topic) params.set('topic', topic);
    const res = await fetch(`/api/db/notes?${params.toString()}`);
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error('Erro ao buscar anotações:', err);
    return [];
  }
};

export const saveStudyNote = async (
  note: Partial<StudyNote> & { title: string; content: string }
): Promise<StudyNote> => {
  const res = await fetch('/api/db/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...note, kind: note.kind || 'note' }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Falha ao salvar anotação.');
  }
  const saved = await res.json();
  notifyNotesUpdated();
  return saved;
};

export const deleteStudyNote = async (id: string): Promise<void> => {
  const res = await fetch(`/api/db/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Falha ao excluir anotação.');
  notifyNotesUpdated();
};

export const getScratchpad = async (): Promise<string> => {
  try {
    const res = await fetch('/api/db/notes?kind=scratchpad');
    if (!res.ok) return '';
    const rows: StudyNote[] = await res.json();
    const pad = Array.isArray(rows) ? rows.find((r) => r.id === SCRATCHPAD_ID) || rows[0] : null;
    return pad?.content || '';
  } catch {
    return '';
  }
};

export const saveScratchpad = async (content: string): Promise<void> => {
  await fetch('/api/db/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: SCRATCHPAD_ID,
      title: 'Rascunho Livre',
      content,
      kind: 'scratchpad',
      lessonTopic: '',
      sectionSubtitle: '',
    }),
  });
  notifyNotesUpdated();
};

export const getStudyReminders = async (): Promise<StudyReminder[]> => {
  try {
    const res = await fetch('/api/db/reminders');
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error('Erro ao buscar lembretes:', err);
    return [];
  }
};

export const saveStudyReminder = async (
  reminder: Partial<StudyReminder> & { title: string }
): Promise<StudyReminder> => {
  const res = await fetch('/api/db/reminders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reminder),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Falha ao salvar lembrete.');
  }
  const saved = await res.json();
  notifyRemindersUpdated();
  return saved;
};

export const deleteStudyReminder = async (id: string): Promise<void> => {
  const res = await fetch(`/api/db/reminders/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Falha ao excluir lembrete.');
  notifyRemindersUpdated();
};
