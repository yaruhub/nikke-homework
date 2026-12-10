import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'vibration.sensitivities.v1';

/** 주파수(Hz) → 기준기 감도 (입력 문자열 그대로 저장) */
export type Sensitivities = Record<string, string>;

export async function loadSensitivities(): Promise<Sensitivities> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveSensitivities(v: Sensitivities): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(v));
}

// ---------- 메모 ----------

const NOTES_KEY = 'notes.v1';

export type NoteCategory = 'device' | 'vendor';

/** category가 없는 예전 메모는 기기 메모로 취급 */
export type Note = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
  category?: NoteCategory;
};

export async function loadNotes(): Promise<Note[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveNotes(notes: Note[]): Promise<void> {
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}
