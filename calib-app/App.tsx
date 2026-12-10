import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as H from './src/humidity';
import { describe, errorOf, interpolate, parseList } from './src/stats';

// ---------- 공통 UI ----------

const num = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : NaN;
};
const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');

function Field(props: { label: string; unit?: string; value: string; onChange: (s: string) => void }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{props.label}</Text>
      <View style={s.inputRow}>
        <TextInput
          style={s.input}
          value={props.value}
          onChangeText={props.onChange}
          keyboardType="numbers-and-punctuation"
          placeholder="0"
          placeholderTextColor="#9aa4b2"
          selectTextOnFocus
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

function Segmented<T extends string>(props: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (k: T) => void;
}) {
  return (
    <View style={s.seg}>
      {props.options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => props.onChange(o.key)}
          style={[s.segItem, props.value === o.key && s.segItemOn]}
        >
          <Text style={[s.segText, props.value === o.key && s.segTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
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

type HumMode = 'rh' | 'td' | 't';

function HumidityScreen() {
  const [mode, setMode] = useState<HumMode>('rh');
  const [kind, setKind] = useState<H.PointKind>('dew');
  const [t, setT] = useState('25');
  const [td, setTd] = useState('15');
  const [rh, setRh] = useState('50');
  const [p, setP] = useState('1013.25');

  const T = num(t), TD = num(td), RH = num(rh), P = num(p) * 100;

  let rhOut = NaN, tdOut = NaN, tfOut = NaN, tOut = NaN, e = NaN, temp = NaN;
  if (mode === 'rh') {
    rhOut = H.rhFromDewPoint(T, TD, kind);
    e = H.vaporPressure(TD, kind);
    temp = T;
  } else if (mode === 'td') {
    tdOut = H.dewPointFromRh(T, RH);
    tfOut = H.frostPointFromRh(T, RH);
    e = (RH / 100) * H.svpWater(T);
    temp = T;
  } else {
    tOut = H.tempFromRhDewPoint(RH, TD, kind);
    e = H.vaporPressure(TD, kind);
    temp = tOut;
  }
  const pointLabel = kind === 'dew' ? '노점 Td' : '상점 Tf';

  return (
    <>
      <Card title="무엇을 계산할까요?">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { key: 'rh', label: '습도 (T+Td)' },
            { key: 'td', label: '노점 (T+RH)' },
            { key: 't', label: '온도 (RH+Td)' },
          ]}
        />
        {mode !== 'td' && (
          <>
            <Text style={[s.label, { marginTop: 12 }]}>0 °C 이하 입력값의 의미</Text>
            <Segmented
              value={kind}
              onChange={setKind}
              options={[
                { key: 'dew', label: '노점 (과냉각 물)' },
                { key: 'frost', label: '상점 (얼음)' },
              ]}
            />
          </>
        )}
      </Card>

      <Card title="입력">
        {mode !== 't' && <Field label="온도 T" unit="°C" value={t} onChange={setT} />}
        {mode !== 'td' && <Field label={pointLabel} unit="°C" value={td} onChange={setTd} />}
        {mode !== 'rh' && <Field label="상대습도 RH" unit="%RH" value={rh} onChange={setRh} />}
        <Field label="대기압 (혼합비 계산용)" unit="hPa" value={p} onChange={setP} />
      </Card>

      <Card
        title="결과"
        note="Hardy(1998) ITS-90 포화수증기압 식 사용. RH는 WMO 관례대로 물 기준. 적용 범위 −100 ~ +100 °C."
      >
        {mode === 'rh' && <Result big label="상대습도" value={fmt(rhOut, 2)} unit="%RH" />}
        {mode === 'td' && (
          <>
            <Result big label="노점 (물)" value={fmt(tdOut, 2)} unit="°C" />
            {Number.isFinite(tfOut) && <Result label="상점 (얼음)" value={fmt(tfOut, 2)} unit="°C" />}
          </>
        )}
        {mode === 't' && <Result big label="온도" value={fmt(tOut, 2)} unit="°C" />}
        <Result label="수증기압 e" value={fmt(e / 100, 3)} unit="hPa" />
        <Result label="포화수증기압 ew(T)" value={fmt(H.svpWater(temp) / 100, 3)} unit="hPa" />
        <Result label="절대습도" value={fmt(H.absoluteHumidity(temp, e), 3)} unit="g/m³" />
        <Result label="혼합비" value={fmt(H.mixingRatio(e, P), 3)} unit="g/kg" />
      </Card>
    </>
  );
}

// ---------- 오차 / 보정 ----------

function ErrorScreen() {
  const [ind, setInd] = useState('');
  const [ref, setRef] = useState('');
  const [span, setSpan] = useState('');
  const [tol, setTol] = useState('');
  const r = errorOf(num(ind), num(ref));
  const SPAN = num(span), TOL = num(tol);
  const pass = Number.isFinite(TOL) && Number.isFinite(r.error) ? Math.abs(r.error) <= TOL : null;

  return (
    <>
      <Card title="입력">
        <Field label="지시값 (UUC)" value={ind} onChange={setInd} />
        <Field label="기준값 (STD)" value={ref} onChange={setRef} />
        <Field label="스팬 (선택, %FS 계산)" value={span} onChange={setSpan} />
        <Field label="허용오차 ± (선택)" value={tol} onChange={setTol} />
      </Card>
      <Card title="결과" note="오차 = 지시값 − 기준값,  보정값 = 기준값 − 지시값">
        <Result big label="오차" value={fmt(r.error, 4)} />
        <Result label="보정값" value={fmt(r.correction, 4)} />
        <Result label="%Reading" value={fmt(r.percentOfReading, 3)} unit="%" />
        <Result label="%FS" value={fmt((r.error / SPAN) * 100, 3)} unit="%" />
        {pass !== null && (
          <Text style={[s.verdict, { color: pass ? '#15803d' : '#b91c1c' }]}>
            {pass ? '합격 (허용오차 이내)' : '불합격 (허용오차 초과)'}
          </Text>
        )}
      </Card>
    </>
  );
}

// ---------- 반복 측정 통계 ----------

function StatsScreen() {
  const [text, setText] = useState('');
  const d = describe(parseList(text));
  return (
    <>
      <Card title="측정값 입력" note="쉼표, 공백, 줄바꿈으로 구분">
        <TextInput
          style={[s.input, s.multiline]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder={'25.01, 25.03, 24.99\n25.02 25.00'}
          placeholderTextColor="#9aa4b2"
          keyboardType="numbers-and-punctuation"
        />
      </Card>
      <Card title="결과" note="표준편차는 표본(n−1) 기준, A형 표준불확도 = s / √n">
        <Result label="개수 n" value={d ? String(d.n) : '—'} />
        <Result big label="평균" value={d ? fmt(d.mean, 5) : '—'} />
        <Result label="표준편차 s" value={d ? fmt(d.stdev, 5) : '—'} />
        <Result label="A형 불확도" value={d ? fmt(d.typeA, 5) : '—'} />
        <Result label="최소 / 최대" value={d ? `${fmt(d.min, 4)} / ${fmt(d.max, 4)}` : '—'} />
        <Result label="범위" value={d ? fmt(d.max - d.min, 4) : '—'} />
      </Card>
    </>
  );
}

// ---------- 선형 보간 ----------

function InterpScreen() {
  const [x1, setX1] = useState('');
  const [y1, setY1] = useState('');
  const [x2, setX2] = useState('');
  const [y2, setY2] = useState('');
  const [x, setX] = useState('');
  const y = interpolate(num(x1), num(y1), num(x2), num(y2), num(x));
  return (
    <>
      <Card title="교정점" note="예: 성적서의 두 교정점 사이에서 보정값 구하기">
        <View style={s.pair}>
          <View style={s.half}><Field label="x₁" value={x1} onChange={setX1} /></View>
          <View style={s.half}><Field label="y₁" value={y1} onChange={setY1} /></View>
        </View>
        <View style={s.pair}>
          <View style={s.half}><Field label="x₂" value={x2} onChange={setX2} /></View>
          <View style={s.half}><Field label="y₂" value={y2} onChange={setY2} /></View>
        </View>
        <Field label="구할 지점 x" value={x} onChange={setX} />
      </Card>
      <Card title="결과">
        <Result big label="y" value={fmt(y, 5)} />
      </Card>
    </>
  );
}

// ---------- 앱 ----------

const TABS = [
  { key: 'hum', label: '습도', Screen: HumidityScreen },
  { key: 'err', label: '오차', Screen: ErrorScreen },
  { key: 'stat', label: '통계', Screen: StatsScreen },
  { key: 'interp', label: '보간', Screen: InterpScreen },
] as const;

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('hum');
  const Current = TABS.find((t) => t.key === tab)!.Screen;
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.title}>교정 계산기</Text>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <Current />
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={s.tabbar}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={s.tab} onPress={() => setTab(t.key)}>
            <Text style={[s.tabText, tab === t.key && s.tabTextOn]}>{t.label}</Text>
            {tab === t.key && <View style={s.tabDot} />}
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const C = { bg: '#f3f5f8', ink: '#0f172a', sub: '#64748b', line: '#e2e8f0', accent: '#1d4ed8' };

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? 32 : 0 },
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
  multiline: { minHeight: 120, textAlignVertical: 'top', fontSize: 16 },
  unit: { marginLeft: 8, width: 48, fontSize: 15, color: C.sub },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  seg: { flexDirection: 'row', backgroundColor: '#eef2f7', borderRadius: 10, padding: 3 },
  segItem: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  segItemOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  segText: { fontSize: 13, color: C.sub },
  segTextOn: { color: C.ink, fontWeight: '700' },
  resultRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#f1f5f9',
  },
  resultLabel: { fontSize: 14, color: C.sub },
  resultValue: { fontSize: 16, color: C.ink, fontVariant: ['tabular-nums'] },
  resultBig: { fontSize: 28, fontWeight: '700', color: C.accent, fontVariant: ['tabular-nums'] },
  resultUnit: { fontSize: 14, color: C.sub, fontWeight: '400' },
  verdict: { marginTop: 10, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabText: { fontSize: 15, color: C.sub },
  tabTextOn: { color: C.accent, fontWeight: '700' },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.accent, marginTop: 4 },
});
