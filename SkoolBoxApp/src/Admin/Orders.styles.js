// src/admin/Orders.styles.js
import { StyleSheet } from 'react-native';

const blue = '#2563EB';
const white = '#FFFFFF';
const line = '#E5E7EB';
const fill = '#F1F5F9';
const row = { flexDirection: 'row', alignItems: 'center' };
const center = { alignItems: 'center', justifyContent: 'center' };
const pill = { ...center, borderRadius: 999 };
const box = { backgroundColor: white, borderWidth: 1, borderColor: line };
const divided = { borderTopWidth: 1, borderTopColor: line };

export default StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
  listGap: { gap: 8 },
  errorBox: { ...row, gap: 8, padding: 10, borderRadius: 12, backgroundColor: '#FEF2F2' },
  errorText: { flexShrink: 1, marginRight: 'auto', fontSize: 13, fontWeight: '700', color: '#DC2626' },

  // Two columns on tablets and landscape
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between' },
  gridItem: { width: '49.3%' },
  toolbar: { gap: 8 },
  toolbarWide: { ...row, gap: 12 },

  searchRow: { ...row, gap: 8 },
  searchInputWrap: { ...box, ...row, flex: 1, gap: 8, paddingHorizontal: 14, minHeight: 42, borderRadius: 12 },
  searchInput: { flex: 1, fontSize: 14, color: '#1F2937', paddingVertical: 0 },
  filterBtn: { ...box, ...center, width: 42, height: 42, borderRadius: 12 },
  filterBtnActive: { backgroundColor: blue, borderColor: blue },
  filterCountBadge: { ...pill, position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, backgroundColor: '#DC2626', borderWidth: 2, borderColor: white },
  filterCountText: { fontSize: 10, fontWeight: '700', color: white },

  dropdown: { ...box, borderRadius: 14, padding: 6, gap: 2 },
  dropdownLoading: { ...row, gap: 8, padding: 10 },
  dropdownMuted: { fontSize: 13, color: '#9CA3AF' },
  dropdownEmpty: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', padding: 12 },
  suggestRow: { ...row, gap: 10, padding: 6, borderRadius: 10 },
  suggestThumb: { ...center, width: 34, height: 34, borderRadius: 8, backgroundColor: '#EFF6FF', overflow: 'hidden' },
  suggestTitle: { fontSize: 13, fontWeight: '700', color: '#1F2937' },
  suggestSub: { fontSize: 11, color: '#9CA3AF' },
  suggestPrice: { fontSize: 13, fontWeight: '800', color: blue },
  seeAllBtn: { ...divided, alignItems: 'center', paddingVertical: 8 },
  seeAllText: { fontSize: 12, fontWeight: '700', color: blue },

  searchInfoRow: { ...row, justifyContent: 'space-between' },
  searchInfoText: { fontSize: 12, color: '#6B7280' },
  clearSearchRow: { ...row, gap: 4, minHeight: 32 },
  clearSearchText: { fontSize: 12, fontWeight: '700', color: blue },

  segTrack: { flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: '#E9EEF5' },
  segBtn: { ...center, flex: 1, flexDirection: 'row', gap: 6, minHeight: 36, borderRadius: 10 },
  segBtnActive: { backgroundColor: white, elevation: 1 },
  segText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  segTextActive: { color: blue, fontWeight: '700' },

  sourceRow: { flexDirection: 'row', gap: 6 },
  sourcePill: { ...box, ...pill, minHeight: 32, paddingHorizontal: 12 },
  sourcePillActive: { backgroundColor: '#EFF6FF', borderColor: blue },
  sourceText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  sourceTextActive: { color: blue, fontWeight: '700' },

  orderCard: { ...box, borderRadius: 14, overflow: 'hidden' },
  orderCardEditing: { borderColor: blue },
  summaryRow: { ...row, gap: 10, padding: 10 },
  thumbBox: { width: 48, height: 48, borderRadius: 10, backgroundColor: fill, overflow: 'hidden' },
  thumbImg: { width: '100%', height: '100%' },
  thumbFallback: { ...center, flex: 1 },
  summaryTitleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  orderNum: { flex: 1, fontSize: 13, fontWeight: '800', color: '#111827' },
  totalNum: { fontSize: 15, fontWeight: '800', color: '#111827' },
  customerName: { fontSize: 12, color: '#6B7280' },
  badgesRow: { ...row, flexWrap: 'wrap', gap: 4, marginTop: 4 },
  pillBadge: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999 },
  pillBadgeText: { fontSize: 10, fontWeight: '700' },

  expandedBody: { ...divided, padding: 10, gap: 8 },
  expandedMetaRow: { ...row, justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  sourceBadge: { ...row, gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: fill },
  sourceBadgeText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  expandedMetaRight: { ...row, gap: 6 },
  fullDate: { fontSize: 11, color: '#9CA3AF' },
  editBtn: { ...row, gap: 4, minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: fill },
  editBtnActive: { backgroundColor: blue },
  editBtnText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  amberNotice: { ...row, gap: 8, padding: 8, borderRadius: 10, backgroundColor: '#EFF6FF' },
  amberNoticeText: { flex: 1, fontSize: 12, color: '#374151' },

  infoBlock: { gap: 4 },
  infoLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  infoText: { flex: 1, fontSize: 12, color: '#374151' },
  methodChip: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: fill },
  methodChipText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  monoId: { fontSize: 11, color: '#9CA3AF' },
  itemsChips: { ...divided, flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 8 },
  itemChip: { ...row, maxWidth: '100%', gap: 6, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: line },
  itemChipImgBox: { ...center, width: 20, height: 20, borderRadius: 5, overflow: 'hidden' },
  itemChipText: { flexShrink: 1, fontSize: 11, color: '#374151' },

  controlSection: { ...divided, paddingTop: 8, gap: 6 },
  payControlHeader: { ...row, gap: 8 },
  controlLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  controlRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusOptionBtn: { ...pill, minHeight: 34, paddingHorizontal: 11, borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: white },
  statusOptionActive: { backgroundColor: blue, borderColor: blue },
  statusOptionText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  dangerSoftBtn: { ...center, flexDirection: 'row', gap: 8, minHeight: 40, borderRadius: 10, backgroundColor: '#FEF2F2' },
  dangerSoftText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },

  emptyCard: { width: '100%', alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 13, color: '#6B7280', textAlign: 'center' },
  paginationRow: { ...row, width: '100%', justifyContent: 'center', gap: 12 },
  pageBtn: { ...box, ...pill, minHeight: 36, paddingHorizontal: 16 },
  pageBtnText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  pageInfo: { fontSize: 12, color: '#6B7280' },
  loadMoreBtn: { ...center, width: '100%', minHeight: 40, borderRadius: 10, backgroundColor: '#EFF6FF' },
  loadMoreText: { fontSize: 13, fontWeight: '700', color: blue },

  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,24,39,0.45)' },
  modalSheet: { width: '100%', maxWidth: 560, alignSelf: 'center', maxHeight: '85%', flexShrink: 1, backgroundColor: white, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalHeader: { ...row, justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: line },
  modalTitleRow: { ...row, gap: 8 },
  modalTitle: { fontSize: 15, fontWeight: '800', color: '#111827' },
  modalBody: { padding: 14, gap: 10 },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateInput: { marginTop: 4, minHeight: 40, borderWidth: 1, borderColor: line, borderRadius: 10, paddingHorizontal: 10, fontSize: 13, color: '#1F2937', backgroundColor: '#F8FAFC' },
  modalFooter: { ...divided, flexDirection: 'row', gap: 10, padding: 12 },
  modalClearBtn: { ...center, flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: fill },
  modalClearText: { fontSize: 14, fontWeight: '700', color: '#374151' },
  modalApplyBtn: { ...center, flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: blue },
  modalApplyText: { fontSize: 14, fontWeight: '700', color: white },
});