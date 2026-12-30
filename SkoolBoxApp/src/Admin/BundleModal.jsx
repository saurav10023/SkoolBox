// src/Admin/BundleModal.jsx
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlertCircle, Minus, Plus, Search, Trash2, X } from 'lucide-react-native';
import API, { getErrorMessage } from '@/api/axios';
import AdminSheet, { sheetStyles } from './AdminSheet';
import { COLORS, formatAmount, titleCase } from './productUtils';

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
        if (!prod) return null;
        return {
          productId: prod._id,
          name: prod.name,
          sizes: prod.sizes || [],
          size: it.size || prod.sizes?.[0]?.size || '',
          quantity: Number(it.quantity || 1),
        };
      })
      .filter(Boolean),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return products.filter(
      p =>
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q),
    );
  }, [products, pickerQuery]);

  const bundleTotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const sizeObj = it.sizes.find(s => s.size === it.size);
        const price = Number(sizeObj?.price || 0);
        return sum + price * it.quantity;
      }, 0),
    [items],
  );

  const addProduct = prod => {
    const firstSize = prod.sizes?.[0]?.size || '';
    if (!firstSize) {
      setError(`${prod.name} has no sizes/options configured.`);
      setPickerOpen(false);
      return;
    }
    setItems(prev => {
      const existingIdx = prev.findIndex(
        i => i.productId === prod._id && i.size === firstSize,
      );
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          productId: prod._id,
          name: prod.name,
          sizes: prod.sizes || [],
          size: firstSize,
          quantity: 1,
        },
      ];
    });
    setError('');
    setPickerOpen(false);
    setPickerQuery('');
  };

  const changeItemSize = (index, nextSize) => {
    setItems(prev => {
      const target = prev[index];
      if (!target) return prev;
      const duplicate = prev.some(
        (it, i) => i !== index && it.productId === target.productId && it.size === nextSize,
      );
      if (duplicate) {
        setError(`"${target.name} (${nextSize})" is already in this bundle.`);
        return prev;
      }
      setError('');
      return prev.map((it, i) => (i === index ? { ...it, size: nextSize } : it));
    });
  };

  const changeQty = (index, delta) => {
    setItems(prev =>
      prev.map((it, i) =>
        i === index ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it,
      ),
    );
  };

  const removeItem = index => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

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
        items: items.map(it => ({
          product: it.productId,
          size: it.size,
          quantity: it.quantity,
        })),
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
      subtitle="Admin-only product kit for quick order creation"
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

      <View style={styles.itemsHeader}>
        <Text style={styles.label}>Products in bundle ({items.length})</Text>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={styles.addBtn}
          accessibilityRole="button"
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add product</Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No products added yet. Tap "Add product" above.</Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {items.map((it, idx) => {
            const sizeObj = it.sizes.find(s => s.size === it.size);
            const price = Number(sizeObj?.price || 0);
            return (
              <View key={`${it.productId}-${it.size}-${idx}`} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {it.name}
                  </Text>
                  <Pressable
                    onPress={() => removeItem(idx)}
                    hitSlop={10}
                    accessibilityLabel={`Remove ${it.name}`}
                  >
                    <Trash2 size={16} color={COLORS.danger} />
                  </Pressable>
                </View>

                <View style={styles.sizesWrap}>
                  {it.sizes.map(s => {
                    const active = s.size === it.size;
                    return (
                      <Pressable
                        key={s.size}
                        onPress={() => changeItemSize(idx, s.size)}
                        style={[styles.sizePill, active && styles.sizePillActive]}
                      >
                        <Text style={[styles.sizePillText, active && styles.sizePillTextActive]}>
                          {s.size} · ₹{s.price} (Stock: {s.stock})
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.itemBottom}>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => changeQty(idx, -1)}
                      style={styles.stepBtn}
                      accessibilityLabel="Decrease quantity"
                    >
                      <Minus size={14} color={COLORS.body} />
                    </Pressable>
                    <Text style={styles.qtyVal}>{it.quantity}</Text>
                    <Pressable
                      onPress={() => changeQty(idx, 1)}
                      style={styles.stepBtn}
                      accessibilityLabel="Increase quantity"
                    >
                      <Plus size={14} color={COLORS.body} />
                    </Pressable>
                  </View>
                  <Text style={styles.lineTotal}>{formatAmount(price * it.quantity)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {items.length > 0 && (
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Estimated bundle total</Text>
          <Text style={styles.totalVal}>{formatAmount(bundleTotal)}</Text>
        </View>
      )}

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Pick a product</Text>
              <Pressable onPress={() => setPickerOpen(false)} hitSlop={12}>
                <X size={18} color={COLORS.muted} />
              </Pressable>
            </View>
            <View style={styles.pickerSearch}>
              <Search size={16} color={COLORS.faint} />
              <TextInput
                value={pickerQuery}
                onChangeText={setPickerQuery}
                placeholder="Search by product or category..."
                placeholderTextColor={COLORS.faint}
                style={styles.pickerSearchInput}
                autoFocus
              />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pickerList}>
              {filteredProducts.map(prod => (
                <Pressable
                  key={prod._id}
                  onPress={() => addProduct(prod)}
                  style={styles.pickerRow}
                >
                  <Text style={styles.pickerRowName} numberOfLines={1}>
                    {prod.name}
                  </Text>
                  <Text style={styles.pickerRowCat}>{titleCase(prod.category || '')}</Text>
                </Pressable>
              ))}
              {filteredProducts.length === 0 && (
                <Text style={styles.emptyText}>No matching products</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AdminSheet>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: COLORS.body, marginBottom: 6 },
  input: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  emptyBox: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  listGap: { gap: 10 },
  itemCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.text },
  sizesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sizePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.chip,
  },
  sizePillActive: { backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primary },
  sizePillText: { fontSize: 11, fontWeight: '600', color: COLORS.body },
  sizePillTextActive: { color: COLORS.primary, fontWeight: '700' },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.subtle,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepBtn: { padding: 4 },
  qtyVal: { fontSize: 13, fontWeight: '700', color: COLORS.text, minWidth: 18, textAlign: 'center' },
  lineTotal: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
  },
  totalLabel: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  totalVal: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  footer: { width: '100%', gap: 10 },
  footerButtons: { flexDirection: 'row', gap: 10 },
  formError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
  },
  formErrorText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.danger },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  pickerSheet: {
    maxHeight: '78%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  pickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerSearchInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 6 },
  pickerList: { gap: 4, paddingBottom: 8 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerRowName: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.text },
  pickerRowCat: { fontSize: 11, color: COLORS.muted },
});
