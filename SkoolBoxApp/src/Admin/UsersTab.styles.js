// src/admin/UsersTab.styles.js
import { StyleSheet } from 'react-native';

const blue = '#2563EB';
const white = '#FFFFFF';
const line = '#E5E7EB';
const fill = '#F1F5F9';
const row = { flexDirection: 'row', alignItems: 'center' };
const center = { alignItems: 'center', justifyContent: 'center' };
const box = { backgroundColor: white, borderWidth: 1, borderColor: line, borderRadius: 14 };

export default StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
  stack: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between' },
  half: { width: '49.2%' },
  full: { width: '100%' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  muted: { fontSize: 12, color: '#6B7280' },

  toolbar: { ...row, gap: 8 },
  segTrack: { flex: 1, flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: '#E9EEF5' },
  seg: { ...center, flex: 1, minHeight: 36, borderRadius: 10 },
  segActive: { backgroundColor: white, elevation: 1 },
  segText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  segTextActive: { color: blue, fontWeight: '700' },
  addBtn: { ...center, flexDirection: 'row', gap: 6, minHeight: 42, paddingHorizontal: 14, borderRadius: 12, backgroundColor: blue },
  addBtnCancel: { backgroundColor: fill },
  addText: { fontSize: 13, fontWeight: '700', color: white },
  addTextCancel: { color: '#374151' },

  inputWrap: { ...box, ...row, borderRadius: 12, gap: 8, paddingHorizontal: 12, minHeight: 42 },
  input: { flex: 1, fontSize: 14, color: '#1F2937', paddingVertical: 8 },
  label: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 3 },
  formCard: { ...box, padding: 12, gap: 10 },
  formTitle: { fontSize: 15, fontWeight: '800', color: '#111827' },
  roleBtn: { ...center, flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: line },
  roleActive: { borderColor: blue, backgroundColor: '#EFF6FF' },
  primaryBtn: { ...center, minHeight: 44, borderRadius: 12, backgroundColor: blue },

  errorBox: { ...row, gap: 8, padding: 10, borderRadius: 10, backgroundColor: '#FEF2F2' },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#DC2626' },
  retry: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  retryBlue: { fontSize: 13, fontWeight: '700', color: blue },

  card: { ...box, overflow: 'hidden' },
  cardTop: { ...row, gap: 10, padding: 10 },
  avatar: { ...center, width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFF6FF' },
  nameRow: { ...row, gap: 5 },
  name: { flexShrink: 1, fontSize: 14, fontWeight: '800', color: '#111827', textTransform: 'capitalize' },
  blocked: { fontSize: 10, fontWeight: '700', color: '#DC2626', backgroundColor: '#FEE2E2', paddingHorizontal: 6, borderRadius: 8, overflow: 'hidden' },
  sub: { fontSize: 12, color: '#6B7280' },
  joined: { fontSize: 11, color: '#9CA3AF' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10, borderTopWidth: 1, borderTopColor: line },
  action: { ...center, flexDirection: 'row', gap: 6, minHeight: 36, paddingHorizontal: 11, borderRadius: 10, backgroundColor: fill },
  actionDanger: { backgroundColor: '#FEF2F2' },
  actionText: { fontSize: 12, fontWeight: '600', color: '#374151' },

  empty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  moreBtn: { ...center, width: '100%', minHeight: 40, borderRadius: 10, backgroundColor: '#EFF6FF' },
  backdrop: { ...center, flex: 1, padding: 20, backgroundColor: 'rgba(17,24,39,0.45)' },
  modalCard: { width: '100%', maxWidth: 360, padding: 16, gap: 10, borderRadius: 16, backgroundColor: white },
});