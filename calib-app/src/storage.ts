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
