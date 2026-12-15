import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView, KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { rhFromDewPoint } from './src/humidity';
import {
  loadNotes,
  loadSensitivities,
  saveNotes,
  saveSensitivities,
  type Note,
  type NoteCategory,
  type Sensitivities,
} from './src/storage';
import { FREQUENCIES, GRAVITY, SQRT2, vibrationResult } from './src/vibration';

// ---------- 공통 UI ----------

const num = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : NaN;
};
const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');

function Field(props: {
  label: string;
  unit?: string;
  value: string;
  onChange: (s: string) => void;
  /** 양수만 입력하는 칸은 숫자 키패드 사용 */
  numeric?: boolean;
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{props.label}</Text>
      <View style={s.inputRow}>
        <TextInput
          style={s.input}
          value={props.value}
          onChangeText={props.onChange}
          keyboardType={props.numeric ? 'decimal-pad' : 'numbers-and-punctuation'}
          placeholder="0"
          placeholderTextColor="#9aa4b2"
        />
        {props.unit ? <Text style={s.unit}>{props.unit}</Text> : null}
      </View>
    </View>
  );
}

function Result(props: { label: string; value: string; unit?: string; big?: boolean }) {
  return (
    <View style={s.resultRow}>
      <Text style={s.resultLabel}>{props.label}</Text>
      <Text style={props.big ? s.resultBig : s.resultValue}>
        {props.value}
        {props.unit ? <Text style={s.resultUnit}> {props.unit}</Text> : null}
      </Text>
    </View>
  );
}

function Card(props: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>{props.title}</Text>
      {props.children}
      {props.note ? <Text style={s.note}>{props.note}</Text> : null}
    </View>
  );
}

// ---------- 습도 ----------

function HumidityScreen() {
  const [t, setT] = useState('');
  const [dp, setDp] = useState('');
  const rh = rhFromDewPoint(num(t), num(dp));
  return (
    <>
      <Card title="입력">
        <Field label="온도" unit="°C" value={t} onChange={setT} />
        <Field label="DP (노점)" unit="°C" value={dp} onChange={setDp} />
      </Card>
      <Card title="결과">
        <Result big label="상대습도" value={fmt(rh, 2)} unit="%RH" />
      </Card>
    </>
  );
}

// ---------- 진동 ----------

function VibrationScreen() {
  const [sens, setSens] = useState<Sensitivities>({});
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Sensitivities>({});
  const [freq, setFreq] = useState<number>(FREQUENCIES[0]);
  const [ind, setInd] = useState('');
  const sensRefs = useRef<({ focus: () => void } | null)[]>([]);

  useEffect(() => {
    loadSensitivities().then((v) => {
      setSens(v);
      setLoaded(true);
    });
  }, []);

  const startEdit = () => {
    setDraft({ ...sens });
    setEditing(true);
  };
  const save = async () => {
    await saveSensitivities(draft);
    setSens(draft);
    setEditing(false);
  };

  if (editing) {
    return (
      <Card title="기준기 감도 설정">
        {FREQUENCIES.map((f, i) => {
          const last = i === FREQUENCIES.length - 1;
          return (
            <View key={f} style={s.sensRow}>
              <Text style={s.sensFreq}>{f} Hz</Text>
              <TextInput
                ref={(el) => {
                  sensRefs.current[i] = el;
                }}
                style={[s.input, s.sensInput]}
                value={draft[f] ?? ''}
                onChangeText={(v) => setDraft((d) => ({ ...d, [f]: v }))}
                keyboardType="decimal-pad"
                returnKeyType={last ? 'done' : 'next'}
                submitBehavior={last ? 'blurAndSubmit' : 'submit'}
                onSubmitEditing={() => sensRefs.current[i + 1]?.focus()}
                placeholder="감도"
                placeholderTextColor="#9aa4b2"
              />
            </View>
          );
        })}
        <View style={s.btnRow}>
          <Pressable style={[s.btn, s.btnGhost, s.grow]} onPress={() => setEditing(false)}>
            <Text style={s.btnGhostText}>취소</Text>
          </Pressable>
          <Pressable style={[s.btn, s.grow]} onPress={save}>
            <Text style={s.btnText}>저장</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  const S = num(sens[freq] ?? '');
  const result = vibrationResult(num(ind), S);

  return (
    <>
      <Card title="주파수 (Hz)">
        <View style={s.chips}>
          {FREQUENCIES.map((f) => (
            <Pressable
              key={f}
              onPress={() => setFreq(f)}
              style={[s.chip, freq === f && s.chipOn, !sens[f] && loaded && s.chipEmpty]}
            >
              <Text style={[s.chipText, freq === f && s.chipTextOn]}>{f}</Text>
            </Pressable>
          ))}
        </View>
      </Card>
      <Card title="입력">
        <Field label="지시값" value={ind} onChange={setInd} numeric />
        <Result label={`기준기 감도 @ ${freq} Hz`} value={Number.isFinite(S) ? String(sens[freq]) : '미설정'} />
      </Card>
      <Card title="결과" note={`지시값 ÷ 기준기 감도 × ${SQRT2} ÷ ${GRAVITY}`}>
        <Result big label="결과" value={fmt(result, 4)} unit="g (peak)" />
      </Card>
      <Pressable style={[s.btn, s.btnGhost]} onPress={startEdit}>
        <Text style={s.btnGhostText}>기준기 감도 설정</Text>
      </Pressable>
    </>
  );
}

// ---------- 메모 ----------

const NOTE_CATS: { key: NoteCategory; label: string }[] = [
  { key: 'device', label: '기기 메모' },
  { key: 'vendor', label: '업체 메모' },
];

function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<NoteCategory>('device');
  const [editing, setEditing] = useState<Note | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    loadNotes().then(setNotes);
  }, []);

  const persist = async (next: Note[]) => {
    setNotes(next);
    await saveNotes(next);
  };

  const open = (n: Note | null) => {
    setConfirmDelete(false);
    setEditing(n ?? { id: String(Date.now()), title: '', body: '', updatedAt: 0, category: cat });
  };

  const save = async () => {
    if (!editing) return;
    const n = { ...editing, title: editing.title.trim() || '제목 없음', updatedAt: Date.now() };
    await persist([n, ...notes.filter((x) => x.id !== n.id)]);
    setEditing(null);
  };

  const remove = async () => {
    if (!editing) return;
    if (!confirmDelete) return setConfirmDelete(true);
    await persist(notes.filter((x) => x.id !== editing.id));
    setEditing(null);
  };

  if (editing) {
    const isNew = !notes.some((x) => x.id === editing.id);
    return (
      <View style={s.card}>
        <TextInput
          style={[s.input, s.noteTitleInput]}
          value={editing.title}
          onChangeText={(title) => setEditing({ ...editing, title })}
          placeholder={editing.category === 'vendor' ? '제목 (예: 업체명)' : '제목 (예: 장비명 / 모델명)'}
          placeholderTextColor="#9aa4b2"
        />
        <TextInput
          style={[s.input, s.noteBodyInput]}
          value={editing.body}
          onChangeText={(body) => setEditing({ ...editing, body })}
          placeholder="내용"
          placeholderTextColor="#9aa4b2"
          multiline
        />
        <View style={s.btnRow}>
          <Pressable style={[s.btn, s.btnGhost, s.grow]} onPress={() => setEditing(null)}>
            <Text style={s.btnGhostText}>취소</Text>
          </Pressable>
          <Pressable style={[s.btn, s.grow]} onPress={save}>
            <Text style={s.btnText}>저장</Text>
          </Pressable>
        </View>
        {!isNew && (
          <Pressable style={[s.btn, s.btnDanger, { marginTop: 10 }]} onPress={remove}>
            <Text style={s.btnText}>{confirmDelete ? '정말 삭제할까요? 한 번 더 누르세요' : '삭제'}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const q = query.trim().toLowerCase();
  const inCat = notes.filter((n) => (n.category ?? 'device') === cat);
  const shown = inCat.filter(
    (n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q),
  );

  return (
    <>
      <View style={s.seg}>
        {NOTE_CATS.map((c) => (
          <Pressable
            key={c.key}
            onPress={() => setCat(c.key)}
            style={[s.segItem, cat === c.key && s.segItemOn]}
          >
            <Text style={[s.segText, cat === c.key && s.segTextOn]}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.notesTop}>
        <TextInput
          style={[s.input, { fontSize: 16, minWidth: 0 }]}
          value={query}
          onChangeText={setQuery}
          placeholder="검색"
          placeholderTextColor="#9aa4b2"
        />
        <Pressable style={[s.btn, s.newBtn]} onPress={() => open(null)}>
          <Text style={s.btnText}>+ 새 메모</Text>
        </Pressable>
      </View>
      {shown.length === 0 && (
        <Text style={s.empty}>{inCat.length === 0 ? '메모가 없습니다.' : '검색 결과가 없습니다.'}</Text>
      )}
      {shown.map((n) => (
        <Pressable key={n.id} style={s.card} onPress={() => open(n)}>
          <Text style={s.noteTitle} numberOfLines={1}>{n.title}</Text>
          {n.body ? <Text style={s.notePreview} numberOfLines={2}>{n.body}</Text> : null}
        </Pressable>
      ))}
    </>
  );
}

// ---------- 앱 ----------

const TABS = [
  { key: 'hum', label: '습도', Screen: HumidityScreen },
  { key: 'vib', label: '진동', Screen: VibrationScreen },
  { key: 'notes', label: '메모', Screen: NotesScreen },
] as const;

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <Main />
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('hum');
  const Current = TABS.find((t) => t.key === tab)!.Screen;
  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.title}>교정 계산기</Text>
      </View>
      <KeyboardAwareScrollView
        style={{ flex: 1, backgroundColor: C.bg }}
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <Current />
      </KeyboardAwareScrollView>
      <View style={[s.tabbar, { paddingBottom: insets.bottom }]}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={s.tab} onPress={() => setTab(t.key)}>
            <Text style={[s.tabText, tab === t.key && s.tabTextOn]}>{t.label}</Text>
            {tab === t.key && <View style={s.tabDot} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const C = { bg: '#f3f5f8', ink: '#0f172a', sub: '#64748b', line: '#e2e8f0', accent: '#1d4ed8' };

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.ink },
  header: { backgroundColor: C.ink, paddingHorizontal: 20, paddingVertical: 14 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  body: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 10, letterSpacing: 0.3 },
  note: { fontSize: 12, color: C.sub, marginTop: 10, lineHeight: 17 },
  field: { marginBottom: 10 },
  label: { fontSize: 13, color: C.sub, marginBottom: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12,
    paddingVertical: 10, fontSize: 18, color: C.ink, backgroundColor: '#f8fafc',
  },
  unit: { marginLeft: 8, width: 48, fontSize: 15, color: C.sub },
  resultRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#f1f5f9',
  },
  resultLabel: { fontSize: 14, color: C.sub },
  resultValue: { fontSize: 16, color: C.ink, fontVariant: ['tabular-nums'] },
  resultBig: { fontSize: 28, fontWeight: '700', color: C.accent, fontVariant: ['tabular-nums'] },
  resultUnit: { fontSize: 14, color: C.sub, fontWeight: '400' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minWidth: 58, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 9, alignItems: 'center',
    backgroundColor: '#eef2f7', borderWidth: 1, borderColor: '#eef2f7',
  },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipEmpty: { borderColor: '#fca5a5', borderStyle: 'dashed' },
  chipText: { fontSize: 15, color: C.ink, fontVariant: ['tabular-nums'] },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  sensRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  sensFreq: { width: 96, flexShrink: 0, fontSize: 15, color: C.ink, fontVariant: ['tabular-nums'] },
  sensInput: { paddingVertical: 8, fontSize: 16, minWidth: 0 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  grow: { flex: 1 },
  btn: { backgroundColor: C.accent, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  btnGhostText: { color: C.ink, fontSize: 16, fontWeight: '600' },
  btnDanger: { backgroundColor: '#b91c1c' },
  notesTop: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 4 },
  seg: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 12, padding: 4, marginTop: 4 },
  segItem: { flex: 1, paddingVertical: 11, borderRadius: 9, alignItems: 'center' },
  segItemOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  segText: { fontSize: 15, color: C.sub },
  segTextOn: { color: C.ink, fontWeight: '700' },
  newBtn: { paddingHorizontal: 16, flexShrink: 0 },
  empty: { textAlign: 'center', color: C.sub, marginTop: 24, fontSize: 15 },
  noteTitle: { fontSize: 17, fontWeight: '700', color: C.ink },
  notePreview: { fontSize: 14, color: C.sub, marginTop: 4, lineHeight: 20 },
  noteTitleInput: { flex: 0, fontSize: 18, fontWeight: '700', marginBottom: 10 },
  noteBodyInput: { flex: 0, minHeight: 320, fontSize: 16, lineHeight: 23, textAlignVertical: 'top' },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabText: { fontSize: 15, color: C.sub },
  tabTextOn: { color: C.accent, fontWeight: '700' },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.accent, marginTop: 4 },
});
