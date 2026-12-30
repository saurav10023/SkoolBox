// src/admin/UserOrdersModal.styles.js
import { StyleSheet } from 'react-native';

const white = '#FFFFFF';
const line = '#E5E7EB';
const fill = '#F1F5F9';
const soft = '#F8FAFC';
const row = { flexDirection: 'row', alignItems: 'center' };
const center = { alignItems: 'center', justifyContent: 'center' };
const text = (fontSize, color = '#374151', fontWeight = '400') => ({ fontSize, color, fontWeight });

export default StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  disabled: { opacity: 0.35 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,24,39,0.45)' },
  sheet: { width: '100%', maxWidth: 640, alignSelf: 'center', maxHeight: '90%', flexShrink: 1, backgroundColor: white, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', alignSelf: 'center', marginTop: 8 },
  header: { ...row, gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: line },
  headerLeft: { ...row, flex: 1, gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#EFF6FF' },
  avatarFallback: { ...center, backgroundColor: '#EFF6FF' },
  title: text(15, '#111827', '800'),
  subtitle: text(12, '#6B7280'),
  closeBtn: { ...center, width: 36, height: 36, borderRadius: 18, backgroundColor: fill },

  body: { padding: 12 },
  listGap: { gap: 8 },
  centerBox: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  errorText: { ...text(13, '#6B7280'), textAlign: 'center' },
  retryLink: text(13, '#2563EB', '700'),
  emptyText: text(13, '#9CA3AF'),

  orderCard: { borderRadius: 14, borderWidth: 1, borderColor: line, overflow: 'hidden' },
  orderSummary: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, padding: 10 },
  hashRow: { ...row, flexWrap: 'wrap', gap: 5 },
  orderNum: text(13, '#111827', '800'),
  adminPill: { paddingHorizontal: 6, borderRadius: 999, backgroundColor: fill },
  adminPillText: text(10, '#374151', '700'),
  dateRow: { ...row, gap: 4, marginTop: 3 },
  dateText: text(11, '#6B7280'),
  summaryRight: { alignItems: 'flex-end', gap: 2 },
  badge: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999 },
  badgeText: { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  amount: text(15, '#111827', '800'),

  expandedBody: { padding: 10, gap: 8, borderTopWidth: 1, borderTopColor: line },
  payMeta: { gap: 4 },
  metaLine: { ...row, flexWrap: 'wrap', gap: 6 },
  metaLabel: text(12, '#6B7280'),
  metaStrong: { ...text(12, '#374151', '700'), textTransform: 'uppercase' },
  monoVal: { ...text(11), flex: 1 },
  insetPanel: { padding: 8, gap: 4, borderRadius: 10, backgroundColor: soft },
  deliveryHead: { ...row, gap: 6 },
  deliveryTitle: text(12, '#374151', '700'),
  deliveryText: { ...text(12), flex: 1 },
  itemsHead: text(12, '#374151', '700'),
  itemRow: { ...row, gap: 8, padding: 6, borderRadius: 10, backgroundColor: soft },
  itemThumb: { width: 40, height: 40, borderRadius: 8 },
  itemName: text(12, '#1F2937', '700'),
  itemSub: text(11, '#9CA3AF'),
  itemPrice: text(12, '#111827', '800'),

  footer: { ...row, justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 1, borderTopColor: line },
  pageBtn: { ...row, gap: 4, minHeight: 36, paddingHorizontal: 14, borderRadius: 10, backgroundColor: fill },
  pageBtnText: text(12, '#374151', '700'),
  pageInfo: text(12, '#9CA3AF', '600'),
});