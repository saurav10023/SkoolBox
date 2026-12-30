// src/Admin/BundleModal.jsx
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { AlertCircle, Minus, Plus, Search, Trash2, X } from 'lucide-react-native';
import API, { getErrorMessage } from '@/api/axios';
import AdminSheet, { sheetStyles } from './AdminSheet';
import { COLORS, formatPriceRange, titleCase } from './productUtils';

const hasSizes = p => Boolean(p?.sizes?.length);

const toItem = (prod, quantity) => ({
  productId: prod._id,
  name: prod.name,
  category: prod.category || '',
  product: prod,
  quantity,
});

// − 2× +   (the minus turns into a bin when it would remove the line)
function Stepper({ qty, name, onMinus, onPlus }) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={onMinus}
        style={styles.stepBtn}
        accessibilityRole="button"
        accessibilityLabel={qty === 1 ? `Remove ${name}` : `Decrease ${name}`}
      >
        {qty === 1 ? (
          <Trash2 size={15} color={COLORS.danger} />
        ) : (
          <Minus size={15} color={COLORS.body} />
        )}
      </Pressable>
      <Text style={styles.qtyVal}>{qty}×</Text>
      <Pressable
        onPress={onPlus}
        style={styles.stepBtn}
        accessibilityRole="button"
        accessibilityLabel={`Increase ${name}`}
      >
        <Plus size={15} color={COLORS.body} />
      </Pressable>
    </View>
  );
}

function ProductPicker({ products, items, onClose, onConfirm }) {
  const { width, height } = useWindowDimensions();
  const isPhone = width < 640;
  const twoColumns = width >= 900;

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [draft, setDraft] = useState({}); // { productId: quantity to add }

  const categories = useMemo(
    () => [...new Set(products.map(p => p.category).filter(Boolean))].sort(),
    [products],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      p =>
        (!category || p.category === category) &&
        (!q ||
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)),
    );
  }, [products, query, category]);

  const inBundle = useMemo(
    () => Object.fromEntries(items.map(i => [i.productId, i.quantity])),
    [items],
  );

  const change = (id, delta) =>
    setDraft(prev => {
      const next = { ...prev, [id]: (prev[id] || 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });

  // One of each product on screen that isn't selected or in the bundle yet
  const unselected = visible.filter(
    p => hasSizes(p) && !draft[p._id] && !inBundle[p._id],
  );
  const selectShown = () =>
    setDraft(prev => ({
      ...prev,
      ...Object.fromEntries(unselected.map(p => [p._id, 1])),
    }));

  const count = Object.keys(draft).length;
  const units = Object.values(draft).reduce((sum, q) => sum + q, 0);

  const chip = (value, label) => (
    <Pressable
      key={value || 'all'}
      onPress={() => setCategory(value)}
      style={[styles.chip, category === value && styles.chipOn]}
      accessibilityRole="button"
      accessibilityState={{ selected: category === value }}
    >
      <Text style={[styles.chipText, category === value && styles.chipTextOn]}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Modal
      visible
      transparent
      animationType={isPhone ? 'slide' : 'fade'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={[styles.backdrop, isPhone ? styles.backdropPhone : styles.backdropWide]}
      >
        <View
          style={[
            styles.sheet,
            { height: Math.min(height * 0.9, 760) },
            isPhone ? styles.sheetPhone : { maxWidth: twoColumns ? 860 : 620 },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.pickerTitle}>Add products</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <View style={styles.search}>
            <Search size={16} color={COLORS.faint} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by product or category"
              placeholderTextColor={COLORS.faint}
              style={styles.searchInput}
              autoFocus={!isPhone}
            />
          </View>

          {categories.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={Platform.OS === 'web'}
              style={styles.noGrow}
              contentContainerStyle={styles.chips}
              keyboardShouldPersistTaps="handled"
            >
              {chip('', 'All')}
              {categories.map(c => chip(c, titleCase(c)))}
            </ScrollView>
          )}

          {unselected.length > 1 && (
            <Pressable onPress={selectShown} style={styles.selectAll} accessibilityRole="button">
              <Text style={styles.linkText}>Select all {unselected.length} shown (1× each)</Text>
            </Pressable>
          )}

          <ScrollView
            style={styles.flex1}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.grid}
          >
            {visible.map(p => {
              const qty = draft[p._id] || 0;
              const available = hasSizes(p);
              return (
                <View
                  key={p._id}
                  style={[
                    styles.pickRow,
                    { width: twoColumns ? '49%' : '100%' },
                    qty > 0 && styles.pickRowOn,
                  ]}
                >
                  <Pressable
                    onPress={() => change(p._id, 1)}
                    disabled={!available}
                    style={[styles.flex1, !available && styles.dim]}
                  >
                    <Text style={styles.itemName} numberOfLines={2}>{p.name}</Text>
                    <Text style={styles.itemMeta}>
                      {!available
                        ? 'No sizes/options configured'
                        : `${titleCase(p.category || '')}, ${formatPriceRange(p)}`}
                    </Text>
                    {!!inBundle[p._id] && (
                      <Text style={styles.linkText}>{inBundle[p._id]}× already in bundle</Text>
                    )}
                  </Pressable>
                  {qty > 0 ? (
                    <Stepper
                      qty={qty}
                      name={p.name}
                      onMinus={() => change(p._id, -1)}
                      onPlus={() => change(p._id, 1)}
                    />
                  ) : (
                    available && (
                      <Pressable
                        onPress={() => change(p._id, 1)}
                        style={styles.plusBtn}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${p.name}`}
                      >
                        <Plus size={18} color="#FFFFFF" />
                      </Pressable>
                    )
                  )}
                </View>
              );
            })}
            {visible.length === 0 && (
              <Text style={[styles.emptyText, styles.full]}>
                No matching products. Try another search or category.
              </Text>
            )}
          </ScrollView>

          <View style={styles.pickerFooter}>
            <View style={styles.flex1}>
              <Text style={styles.itemName} accessibilityLiveRegion="polite">
                {count ? `${count} selected, ${units} units` : 'Nothing selected'}
              </Text>
              {count > 0 && (
                <Pressable onPress={() => setDraft({})} hitSlop={8}>
                  <Text style={styles.linkText}>Clear</Text>
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={() => onConfirm(draft)}
              disabled={!count}
              style={[sheetStyles.primaryBtn, styles.addAll, !count && sheetStyles.disabled]}
              accessibilityRole="button"
            >
              <Text style={sheetStyles.primaryText}>
                {count ? `Add all (${units})` : 'Add all'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function BundleModal({
  bundle,
  products = [],
  onClose,
  onSave,
  showToast,
}) {
  const isEdit = Boolean(bundle?._id);
  const [name, setName] = useState(bundle?.name || '');
  const [description, setDescription] = useState(bundle?.description || '');
  const [items, setItems] = useState(() =>
    (bundle?.items || [])
      .map(it => {
        const prod =
          typeof it.product === 'object' && it.product !== null
            ? it.product
            : products.find(p => p._id === it.product);
        return prod ? toItem(prod, Number(it.quantity || 1)) : null;
      })
      .filter(Boolean),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const totalUnits = items.reduce((sum, it) => sum + it.quantity, 0);

  const addSelected = draft => {
    setItems(prev => {
      const merged = prev.map(it => ({
        ...it,
        quantity: it.quantity + (draft[it.productId] || 0),
      }));
      const have = new Set(prev.map(it => it.productId));
      const added = products
        .filter(p => draft[p._id] && !have.has(p._id))
        .map(p => toItem(p, draft[p._id]));
      return [...merged, ...added];
    });
    setError('');
    setPickerOpen(false);
  };

  // Going below 1 removes the line
  const changeQty = (id, delta) =>
    setItems(prev =>
      prev
        .map(it => (it.productId === id ? { ...it, quantity: it.quantity + delta } : it))
        .filter(it => it.quantity > 0),
    );

  const handleSubmit = async () => {
    setError('');
    if (!name.trim()) {
      setError('Bundle name is required');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one product to this bundle');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        items: items.map(it => ({ product: it.productId, quantity: it.quantity })),
      };
      if (isEdit) {
        await API.patch(`/api/v1/bundles/${bundle._id}`, payload);
      } else {
        await API.post('/api/v1/bundles', payload);
      }
      showToast(isEdit ? 'Bundle updated' : 'Bundle created', 'success');
      onSave?.();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save bundle'));
      setSaving(false);
    }
  };

  return (
    <AdminSheet
      title={isEdit ? 'Edit bundle' : 'Create bundle'}
      subtitle="Sizes/options are chosen later when creating an order"
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          {!!error && (
            <View style={styles.formError} accessibilityRole="alert">
              <AlertCircle size={16} color={COLORS.danger} />
              <Text style={styles.formErrorText}>{error}</Text>
            </View>
          )}
          <View style={styles.footerButtons}>
            <Pressable
              onPress={onClose}
              disabled={saving}
              style={sheetStyles.secondaryBtn}
              accessibilityRole="button"
            >
              <Text style={sheetStyles.secondaryText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={[sheetStyles.primaryBtn, saving && sheetStyles.disabled]}
              accessibilityRole="button"
            >
              {saving && <ActivityIndicator size="small" color="#FFFFFF" />}
              <Text style={sheetStyles.primaryText}>
                {saving ? 'Saving...' : isEdit ? 'Update bundle' : 'Save bundle'}
              </Text>
            </Pressable>
          </View>
        </View>
      }
    >
      <View>
        <Text style={styles.label}>Bundle name *</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Class 5 Complete Kit"
          placeholderTextColor={COLORS.faint}
          style={styles.input}
        />
      </View>

      <View>
        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Optional note for admins"
          placeholderTextColor={COLORS.faint}
          style={styles.input}
        />
      </View>

      <View style={styles.rowBetween}>
        <Text style={styles.label}>
          Products ({items.length}), {totalUnits} units
        </Text>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={styles.addBtn}
          accessibilityRole="button"
        >
          <Plus size={15} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add products</Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <Pressable onPress={() => setPickerOpen(true)} style={styles.emptyBox}>
          <Text style={styles.emptyText}>No products yet. Tap here to add several at once.</Text>
        </Pressable>
      ) : (
        <View style={styles.listGap}>
          {items.map(it => (
            <View key={it.productId} style={styles.pickRow}>
              <View style={styles.flex1}>
                <Text style={styles.itemName} numberOfLines={2}>{it.name}</Text>
                <Text style={styles.itemMeta}>
                  {titleCase(it.category)}, {formatPriceRange(it.product)}
                </Text>
              </View>
              <Stepper
                qty={it.quantity}
                name={it.name}
                onMinus={() => changeQty(it.productId, -1)}
                onPlus={() => changeQty(it.productId, 1)}
              />
            </View>
          ))}
        </View>
      )}

      {pickerOpen && (
        <ProductPicker
          products={products}
          items={items}
          onClose={() => setPickerOpen(false)}
          onConfirm={addSelected}
        />
      )}
    </AdminSheet>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  full: { width: '100%' },
  noGrow: { flexGrow: 0, flexShrink: 0 },
  dim: { opacity: 0.5 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.body, marginBottom: 6 },
  input: {
    minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: COLORS.text,
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: COLORS.subtle,
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40,
    paddingHorizontal: 14, borderRadius: 999, backgroundColor: COLORS.primary,
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  emptyBox: {
    padding: 20, borderRadius: 12, backgroundColor: COLORS.subtle,
    borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.border,
  },
  emptyText: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  listGap: { gap: 8 },
  itemName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  itemMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  stepper: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 999,
    backgroundColor: COLORS.subtle, borderWidth: 1, borderColor: COLORS.border,
  },
  stepBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  qtyVal: { minWidth: 30, textAlign: 'center', fontSize: 14, fontWeight: '800', color: COLORS.text },
  plusBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center',
    justifyContent: 'center', backgroundColor: COLORS.primary,
  },
  footer: { width: '100%', gap: 10 },
  footerButtons: { flexDirection: 'row', gap: 10 },
  formError: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10,
    borderRadius: 10, backgroundColor: COLORS.dangerSoft,
  },
  formErrorText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.danger },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', alignItems: 'center' },
  backdropPhone: { justifyContent: 'flex-end' },
  backdropWide: { justifyContent: 'center', padding: 24 },
  sheet: {
    width: '100%', maxHeight: '92%', padding: 16, gap: 10,
    borderRadius: 18, backgroundColor: COLORS.surface,
  },
  sheetPhone: {
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    paddingBottom: Platform.OS === 'ios' ? 30 : 16,
  },
  pickerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: COLORS.subtle, borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 6 },
  chips: { gap: 8 },
  chip: {
    minHeight: 36, justifyContent: 'center', paddingHorizontal: 14,
    borderRadius: 999, borderWidth: 1, borderColor: COLORS.border,
  },
  chipOn: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.body },
  chipTextOn: { color: '#FFFFFF' },
  selectAll: { alignSelf: 'flex-start', paddingVertical: 4 },
  grid: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between',
    alignContent: 'flex-start', rowGap: 8,
  },
  pickRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, padding: 12,
    borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  pickRowOn: { borderColor: COLORS.primary, backgroundColor: COLORS.subtle },
  pickerFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  addAll: { flex: 1, maxWidth: 240 },
});