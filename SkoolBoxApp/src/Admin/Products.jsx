// src/admin/Products.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowUpDown,
  Boxes,
  ChevronDown,
  Layers,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import API, { getErrorMessage } from '@/api/axios';
import { queryClient } from '@/api/queryClient';
import { CORE_CATEGORIES } from '@/utils/product';
import Pulse from '@/components/Pulse';
import BundleModal from './BundleModal';
import ConfirmModal from './ConfirmModal';
import ProductBuyersModal from './ProductBuyersModal';
import ProductCard from './ProductCard';
import ProductDetailSheet from './ProductDetailSheet';
import ProductModal from './ProductModal';
import StockModal from './StockModal';
import { COLORS, getCategory, getMinPrice, getStockStatus, titleCase } from './productUtils';

const GAP = 10;
const MIN_CARD_WIDTH = 330;

const STATUS_FILTERS = [
  { key: 'all', label: 'All', color: COLORS.primary, test: () => true },
  { key: 'low', label: 'Low stock', color: COLORS.warn, test: p => getStockStatus(p).lowStock },
  { key: 'out', label: 'Out of stock', color: COLORS.danger, test: p => getStockStatus(p).outOfStock },
  { key: 'hidden', label: 'Hidden', color: COLORS.body, test: p => !p.isAvailable },
];

const byName = (a, b) => String(a.name).localeCompare(String(b.name));
const SORTS = [
  { label: 'Name', compare: byName },
  { label: 'Lowest stock', compare: (a, b) => getStockStatus(a).total - getStockStatus(b).total || byName(a, b) },
  { label: 'Price', compare: (a, b) => (getMinPrice(a) ?? 0) - (getMinPrice(b) ?? 0) || byName(a, b) },
];

// Uniforms stay first, the rest are alphabetical.
const compareCategories = (a, b) =>
  Number(b.includes('uniform')) - Number(a.includes('uniform')) || a.localeCompare(b);

export default function Products({ showToast, onStatsChange }) {
  const [products, setProducts] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [viewMode, setViewMode] = useState('products'); // 'products' | 'bundles'
  const [bundlesLoading, setBundlesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [bundleQuery, setBundleQuery] = useState('');
  const [bundleFilter, setBundleFilter] = useState('all');
  const [statusKey, setStatusKey] = useState('all');
  const [category, setCategory] = useState('all');
  const [sortIndex, setSortIndex] = useState(0);
  const [collapsed, setCollapsed] = useState({});
  const [width, setWidth] = useState(0);
  const [busyId, setBusyId] = useState(null);
  // One sheet at a time: { type: 'detail' | 'add' | 'edit' | 'stock' | 'buyers' | 'delete', id }
  const [sheet, setSheet] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const fetchProducts = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await API.get('/api/v1/products', { params: { limit: 500 } });
      setProducts(res.data.data || []);
      setLoadError(false);
    } catch {
      setLoadError(true);
      showToast('Failed to fetch products', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  const fetchBundles = useCallback(async () => {
    setBundlesLoading(true);
    try {
      const res = await API.get('/api/v1/bundles');
      setBundles(res.data?.data || []);
    } catch {
      showToast('Failed to fetch bundles', 'error');
    } finally {
      setBundlesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchProducts();
    fetchBundles();
  }, [fetchProducts, fetchBundles]);

  const notifyChange = useCallback(() => {
    onStatsChange?.();
    queryClient.invalidateQueries({ queryKey: ['products'] });
  }, [onStatsChange]);

  const handleProductSaved = useCallback(() => {
    fetchProducts();
    notifyChange();
  }, [fetchProducts, notifyChange]);

  const handleToggle = useCallback(
    async product => {
      setBusyId(product._id);
      try {
        const res = await API.patch(`/api/v1/products/${product._id}/toggle-availability`);
        const { isAvailable } = res.data.data;
        setProducts(prev => prev.map(p => (p._id === product._id ? { ...p, isAvailable } : p)));
        notifyChange();
        showToast(isAvailable ? 'Product is now visible' : 'Product hidden', 'success');
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to change visibility'), 'error');
      } finally {
        setBusyId(null);
      }
    },
    [notifyChange, showToast],
  );

  const handleDelete = async id => {
    setSheet(null);
    setBusyId(id);
    try {
      await API.delete(`/api/v1/products/${id}`);
      setProducts(prev => prev.filter(p => p._id !== id));
      notifyChange();
      showToast('Product deleted', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete product'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBundle = async bundleId => {
    setSheet(null);
    setBusyId(bundleId);
    try {
      await API.delete(`/api/v1/bundles/${bundleId}`);
      setBundles(prev => prev.filter(b => b._id !== bundleId));
      showToast('Bundle deleted', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete bundle'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const openDetail = useCallback(p => setSheet({ type: 'detail', id: p._id }), []);
  const openStock = useCallback(p => setSheet({ type: 'stock', id: p._id }), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  // iOS cannot present a modal while another is still closing, so wait briefly.
  const switchSheet = next => {
    setSheet(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSheet(next), Platform.OS === 'ios' ? 350 : 0);
  };

  const categories = useMemo(
    () => [...new Set(products.map(getCategory))].sort(compareCategories),
    [products],
  );
  const modalCategories = useMemo(
    () =>
      [...new Set([...CORE_CATEGORIES, ...categories.filter(c => c !== 'uncategorized')])].sort(
        compareCategories,
      ),
    [categories],
  );
  const activeCategory = categories.includes(category) ? category : 'all';

  // Search and category first, so the status counts match what a tap will show.
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      p =>
        (activeCategory === 'all' || getCategory(p) === activeCategory) &&
        (!q || `${p.name} ${getCategory(p)}`.toLowerCase().includes(q)),
    );
  }, [products, query, activeCategory]);

  const statusFilter = STATUS_FILTERS.find(f => f.key === statusKey);

  const sections = useMemo(() => {
    const list = scoped.filter(statusFilter.test).sort(SORTS[sortIndex].compare);
    return categories
      .map(name => ({ name, items: list.filter(p => getCategory(p) === name) }))
      .filter(section => section.items.length > 0);
  }, [scoped, statusFilter, sortIndex, categories]);

  const columns = Math.max(1, Math.floor((width + GAP) / (MIN_CARD_WIDTH + GAP)));
  const cardStyle = columns > 1 ? { width: Math.floor((width - GAP * (columns - 1)) / columns) } : null;

  const selected = products.find(p => p._id === sheet?.id);
  const hasFilters = query || statusKey !== 'all' || activeCategory !== 'all';

  if (loading) {
    return (
      <View style={styles.gap}>
        {[1, 2, 3, 4].map(i => (
          <Pulse key={i} style={styles.skeleton} />
        ))}
      </View>
    );
  }

  if (loadError && products.length === 0) {
    return (
      <View style={styles.stateBox} accessibilityRole="alert">
        <AlertCircle size={28} color={COLORS.danger} />
        <Text style={styles.stateTitle}>Could not load products</Text>
        <Pressable
          onPress={() => {
            setLoading(true);
            fetchProducts();
          }}
          style={styles.primaryBtn}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.gap} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.modeSwitch}>
        {[
          { key: 'products', label: `Products (${products.length})` },
          { key: 'bundles', label: `Bundles (${bundles.length})` },
        ].map(tab => {
          const active = viewMode === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setViewMode(tab.key)}
              style={[styles.modeBtn, active && styles.modeBtnActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.modeText, active && styles.modeTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {viewMode === 'bundles' ? (
        (() => {
          const getBundleMeta = b => {
            const bItems = b.items || [];
            const cats = Array.from(
              new Set(
                bItems
                  .map(it => String(it.product?.category || '').trim().toLowerCase())
                  .filter(Boolean),
              ),
            );
            let kitType = 'uniform';
            if (cats.length > 1) kitType = 'mixed';
            else if (cats[0]?.includes('bag')) kitType = 'bag';
            else if (cats[0]?.includes('stationery')) kitType = 'stationery';

            const totalUnits = bItems.reduce((sum, it) => sum + Math.max(1, Number(it.quantity || 1)), 0);
            let minTotal = 0;
            let maxTotal = 0;
            for (const it of bItems) {
              const qty = Math.max(1, Number(it.quantity || 1));
              const prices = (it.product?.sizes || []).map(s => Number(s.price || 0)).filter(n => n > 0);
              if (prices.length) {
                minTotal += Math.min(...prices) * qty;
                maxTotal += Math.max(...prices) * qty;
              }
            }
            return { bItems, kitType, totalUnits, minTotal, maxTotal };
          };

          const BUNDLE_TABS = [
            { key: 'all', label: 'All Kits', chip: styles.tabAll, activeChip: styles.tabAllActive, text: styles.tabAllText },
            { key: 'mixed', label: 'Mixed Kits', chip: styles.tabMixed, activeChip: styles.tabMixedActive, text: styles.tabMixedText },
            { key: 'uniform', label: 'Uniforms', chip: styles.tabUniform, activeChip: styles.tabUniformActive, text: styles.tabUniformText },
            { key: 'bag', label: 'Bags', chip: styles.tabBag, activeChip: styles.tabBagActive, text: styles.tabBagText },
            { key: 'stationery', label: 'Stationery', chip: styles.tabStationery, activeChip: styles.tabStationeryActive, text: styles.tabStationeryText },
          ];

          const KIT_THEME = {
            mixed: { bar: styles.kitBarMixed, badge: styles.kitBadgeMixed, badgeText: styles.kitTextMixed, iconColor: '#6D28D9', label: 'Mixed Kit' },
            uniform: { bar: styles.kitBarUniform, badge: styles.kitBadgeUniform, badgeText: styles.kitTextUniform, iconColor: '#0369A1', label: 'Uniform Kit' },
            bag: { bar: styles.kitBarBag, badge: styles.kitBadgeBag, badgeText: styles.kitTextBag, iconColor: '#047857', label: 'Bag Kit' },
            stationery: { bar: styles.kitBarStationery, badge: styles.kitBadgeStationery, badgeText: styles.kitTextStationery, iconColor: '#B45309', label: 'Stationery Kit' },
          };

          const enriched = bundles.map(b => ({ b, meta: getBundleMeta(b) }));
          const bq = bundleQuery.trim().toLowerCase();
          const tabCounts = {
            all: enriched.length,
            mixed: enriched.filter(x => x.meta.kitType === 'mixed').length,
            uniform: enriched.filter(x => x.meta.kitType === 'uniform').length,
            bag: enriched.filter(x => x.meta.kitType === 'bag').length,
            stationery: enriched.filter(x => x.meta.kitType === 'stationery').length,
          };

          const filteredBundles = enriched.filter(({ b, meta }) => {
            if (bundleFilter !== 'all' && meta.kitType !== bundleFilter) return false;
            if (!bq) return true;
            if (b.name?.toLowerCase().includes(bq) || b.description?.toLowerCase().includes(bq)) return true;
            return meta.bItems.some(
              it =>
                it.product?.name?.toLowerCase().includes(bq) ||
                it.product?.category?.toLowerCase().includes(bq),
            );
          });

          return (
            <View style={styles.gap}>
              <View style={styles.row}>
                <View style={styles.searchBox}>
                  <Search size={17} color={COLORS.primary} />
                  <TextInput
                    value={bundleQuery}
                    onChangeText={setBundleQuery}
                    placeholder={`Search ${bundles.length} bundles or items...`}
                    placeholderTextColor={COLORS.faint}
                    returnKeyType="search"
                    autoCorrect={false}
                    style={styles.searchInput}
                  />
                  {!!bundleQuery && (
                    <Pressable onPress={() => setBundleQuery('')} hitSlop={12} accessibilityLabel="Clear bundle search">
                      <X size={16} color={COLORS.muted} />
                    </Pressable>
                  )}
                </View>
                <Pressable
                  onPress={() => setSheet({ type: 'bundle-add' })}
                  style={styles.primaryBtn}
                  accessibilityRole="button"
                >
                  <Plus size={17} color="#FFFFFF" />
                  <Text style={styles.primaryText}>New</Text>
                </Pressable>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {BUNDLE_TABS.map(t => {
                  const active = bundleFilter === t.key;
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => setBundleFilter(t.key)}
                      style={[
                        styles.bundleTabChip,
                        t.chip,
                        active && t.activeChip,
                      ]}
                    >
                      <Text style={[styles.bundleTabText, t.text, active && styles.bundleTabTextActive]}>
                        {t.label}
                      </Text>
                      <View style={[styles.bundleTabCount, active ? styles.bundleTabCountActive : styles.bundleTabCountIdle]}>
                        <Text style={[styles.bundleTabCountText, t.text, active && styles.bundleTabTextActive]}>
                          {tabCounts[t.key]}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {bundlesLoading && bundles.length === 0 ? (
                <Pulse style={styles.skeleton} />
              ) : bundles.length === 0 ? (
                <View style={styles.stateBox}>
                  <Boxes size={28} color={COLORS.faint} />
                  <Text style={styles.stateTitle}>No bundles yet</Text>
                  <Text style={styles.bundleHint}>
                    Group uniform, bag, and stationery items into a one-tap kit.
                  </Text>
                </View>
              ) : filteredBundles.length === 0 ? (
                <View style={styles.stateBox}>
                  <Search size={24} color={COLORS.faint} />
                  <Text style={styles.stateTitle}>No matching bundles</Text>
                  <Pressable
                    onPress={() => {
                      setBundleQuery('');
                      setBundleFilter('all');
                    }}
                  >
                    <Text style={styles.link}>Reset search & filters</Text>
                  </Pressable>
                </View>
              ) : (
                filteredBundles.map(({ b, meta }) => {
                  const theme = KIT_THEME[meta.kitType];
                  const priceText =
                    meta.minTotal <= 0
                      ? 'Price at order'
                      : meta.minTotal === meta.maxTotal
                        ? `₹${meta.minTotal.toLocaleString('en-IN')}`
                        : `₹${meta.minTotal.toLocaleString('en-IN')} – ₹${meta.maxTotal.toLocaleString('en-IN')}`;
                  return (
                    <View key={b._id} style={styles.bundleCard}>
                      <View style={[styles.bundleAccentBar, theme.bar]} />
                      <View style={styles.bundleCardBody}>
                        <View style={styles.bundleHead}>
                          <View style={[styles.bundleIconBox, theme.badge]}>
                            <Layers size={18} color={theme.iconColor} />
                          </View>
                          <View style={styles.flex1}>
                            <View style={styles.bundleTitleRow}>
                              <Text style={styles.bundleName} numberOfLines={1}>{b.name}</Text>
                              <View style={[styles.bundleKitBadge, theme.badge]}>
                                <Text style={[styles.bundleKitBadgeText, theme.badgeText]}>
                                  {theme.label}
                                </Text>
                              </View>
                            </View>
                            {!!b.description && (
                              <Text style={styles.bundleDesc} numberOfLines={2}>{b.description}</Text>
                            )}
                          </View>
                        </View>

                        <View style={styles.bundleMetaPills}>
                          <View style={styles.bundleMetaPillNeutral}>
                            <Text style={styles.bundleMetaNeutralText}>
                              {meta.bItems.length} {meta.bItems.length === 1 ? 'product' : 'products'}
                            </Text>
                          </View>
                          <View style={styles.bundleMetaPillIndigo}>
                            <Text style={styles.bundleMetaIndigoText}>
                              {meta.totalUnits} {meta.totalUnits === 1 ? 'unit' : 'units'}
                            </Text>
                          </View>
                          <View style={styles.bundleMetaPillGreen}>
                            <Text style={styles.bundleMetaGreenText}>Est. {priceText}</Text>
                          </View>
                        </View>

                        <View style={styles.bundleItemsBox}>
                          {meta.bItems.map((it, idx) => (
                            <View key={`${it.product?._id || idx}-${idx}`} style={styles.bundleItemRow}>
                              <Text style={styles.bundleItemLine} numberOfLines={1}>
                                {it.product?.name || 'Product'}
                              </Text>
                              <View style={styles.bundleQtyChip}>
                                <Text style={styles.bundleQtyText}>× {it.quantity}</Text>
                              </View>
                            </View>
                          ))}
                        </View>

                        <View style={styles.bundleFooterRow}>
                          <Text style={styles.bundleOrderNote}>Sizes chosen at order</Text>
                          <View style={styles.bundleActions}>
                            <Pressable
                              onPress={() => setSheet({ type: 'bundle-edit', bundle: b })}
                              style={styles.bundleActionBtn}
                            >
                              <Pencil size={14} color={COLORS.primary} />
                              <Text style={styles.bundleActionText}>Edit</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => setSheet({ type: 'bundle-delete', bundle: b })}
                              disabled={busyId === b._id}
                              style={[styles.bundleActionBtn, styles.bundleDeleteBtn]}
                            >
                              <Trash2 size={14} color={COLORS.danger} />
                              <Text style={styles.bundleDeleteText}>Delete</Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          );
        })()
      ) : (
        <>
      <View style={styles.row}>
        <View style={styles.searchBox}>
          <Search size={17} color={COLORS.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${products.length} products`}
            placeholderTextColor={COLORS.faint}
            returnKeyType="search"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {!!query && (
            <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityLabel="Clear search">
              <X size={16} color={COLORS.muted} />
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => setSheet({ type: 'add' })} style={styles.primaryBtn} accessibilityRole="button" accessibilityLabel="Add product">
          <Plus size={17} color="#FFFFFF" />
          <Text style={styles.primaryText}>Add</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {STATUS_FILTERS.map(filter => {
          const active = statusKey === filter.key;
          return (
            <Pressable
              key={filter.key}
              onPress={() => setStatusKey(filter.key)}
              style={[styles.statusChip, active && { borderColor: filter.color, backgroundColor: COLORS.subtle }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.statusCount, { color: filter.color }]}>
                {scoped.filter(filter.test).length}
              </Text>
              <Text style={styles.chipText}>{filter.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {categories.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {['all', ...categories].map(name => {
            const active = activeCategory === name;
            return (
              <Pressable
                key={name}
                onPress={() => setCategory(name)}
                style={[styles.categoryChip, active && styles.categoryActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.categoryActiveText]}>
                  {name === 'all' ? 'All categories' : titleCase(name)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.toolbar}>
        <Pressable onPress={() => setSortIndex(i => (i + 1) % SORTS.length)} style={styles.toolBtn} accessibilityRole="button" accessibilityHint="Changes the sort order">
          <ArrowUpDown size={14} color={COLORS.muted} />
          <Text style={styles.toolText}>Sort: {SORTS[sortIndex].label}</Text>
        </Pressable>
        <Pressable onPress={fetchProducts} disabled={refreshing} style={styles.toolBtn} accessibilityRole="button">
          {refreshing ? (
            <ActivityIndicator size="small" color={COLORS.muted} />
          ) : (
            <RefreshCw size={14} color={COLORS.muted} />
          )}
          <Text style={styles.toolText}>Refresh</Text>
        </Pressable>
      </View>

      {sections.length === 0 ? (
        <View style={styles.stateBox}>
          <Package size={32} color={COLORS.faint} />
          <Text style={styles.stateTitle}>
            {products.length === 0 ? 'No products yet' : 'No matching products'}
          </Text>
          {hasFilters ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setStatusKey('all');
                setCategory('all');
              }}
              style={styles.toolBtn}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        sections.map(section => {
          // Searching or filtering always opens sections, so no match stays hidden.
          const closed = !hasFilters && !!collapsed[section.name];
          return (
            <View key={section.name} style={styles.gap}>
              <Pressable
                onPress={() => setCollapsed(prev => ({ ...prev, [section.name]: !prev[section.name] }))}
                disabled={!!hasFilters}
                style={styles.sectionHeader}
                accessibilityRole="button"
                accessibilityState={{ expanded: !closed }}
              >
                <Text style={styles.sectionTitle}>{titleCase(section.name)}</Text>
                <Text style={styles.sectionCount}>{section.items.length}</Text>
                <View style={styles.divider} />
                {!hasFilters && (
                  <ChevronDown size={16} color={COLORS.faint} style={closed ? styles.rotated : undefined} />
                )}
              </Pressable>
              {!closed && (
                <View style={styles.grid}>
                  {section.items.map(product => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      busy={busyId === product._id}
                      onOpen={openDetail}
                      onStock={openStock}
                      onToggle={handleToggle}
                      style={cardStyle || styles.fullWidth}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })
      )}
        </>
      )}

      {(sheet?.type === 'bundle-add' || (sheet?.type === 'bundle-edit' && sheet.bundle)) && (
        <BundleModal
          bundle={sheet.type === 'bundle-edit' ? sheet.bundle : undefined}
          products={products}
          onClose={closeSheet}
          onSave={fetchBundles}
          showToast={showToast}
        />
      )}
      {sheet?.type === 'bundle-delete' && sheet.bundle && (
        <ConfirmModal
          message={`Delete bundle "${sheet.bundle.name}"? This cannot be undone.`}
          onConfirm={() => handleDeleteBundle(sheet.bundle._id)}
          onCancel={closeSheet}
        />
      )}

      {sheet?.type === 'detail' && selected && (
        <ProductDetailSheet
          product={selected}
          busy={busyId === selected._id}
          onClose={closeSheet}
          onToggle={handleToggle}
          onAction={type => switchSheet({ type, id: selected._id })}
        />
      )}
      {(sheet?.type === 'add' || (sheet?.type === 'edit' && selected)) && (
        <ProductModal
          product={sheet.type === 'edit' ? selected : undefined}
          categories={modalCategories}
          onClose={closeSheet}
          onSave={handleProductSaved}
          showToast={showToast}
        />
      )}
      {sheet?.type === 'stock' && selected && (
        <StockModal product={selected} onClose={closeSheet} onSave={handleProductSaved} showToast={showToast} />
      )}
      {sheet?.type === 'buyers' && selected && (
        <ProductBuyersModal product={selected} onClose={closeSheet} />
      )}
      {sheet?.type === 'delete' && selected && (
        <ConfirmModal
          message={`Delete "${selected.name}"? This cannot be undone.`}
          onConfirm={() => handleDelete(selected._id)}
          onCancel={closeSheet}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  gap: { gap: GAP },
  modeSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.chip,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    borderRadius: 999,
  },
  modeBtnActive: { backgroundColor: COLORS.surface, elevation: 1 },
  modeText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  modeTextActive: { color: COLORS.primary, fontWeight: '700' },
  bundleHint: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  bundleTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  bundleTabText: { fontSize: 12, fontWeight: '700' },
  bundleTabTextActive: { color: '#FFFFFF' },
  tabAll: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  tabAllActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  tabAllText: { color: '#1D4ED8' },
  tabMixed: { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE' },
  tabMixedActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  tabMixedText: { color: '#6D28D9' },
  tabUniform: { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' },
  tabUniformActive: { backgroundColor: '#0284C7', borderColor: '#0284C7' },
  tabUniformText: { color: '#0369A1' },
  tabBag: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  tabBagActive: { backgroundColor: '#059669', borderColor: '#059669' },
  tabBagText: { color: '#047857' },
  tabStationery: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  tabStationeryActive: { backgroundColor: '#D97706', borderColor: '#D97706' },
  tabStationeryText: { color: '#B45309' },
  kitBarMixed: { backgroundColor: '#7C3AED' },
  kitBadgeMixed: { backgroundColor: '#F5F3FF' },
  kitTextMixed: { color: '#6D28D9' },
  kitBarUniform: { backgroundColor: '#0284C7' },
  kitBadgeUniform: { backgroundColor: '#F0F9FF' },
  kitTextUniform: { color: '#0369A1' },
  kitBarBag: { backgroundColor: '#059669' },
  kitBadgeBag: { backgroundColor: '#ECFDF5' },
  kitTextBag: { color: '#047857' },
  kitBarStationery: { backgroundColor: '#D97706' },
  kitBadgeStationery: { backgroundColor: '#FFFBEB' },
  kitTextStationery: { color: '#B45309' },
  bundleTabCount: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999 },
  bundleTabCountActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  bundleTabCountIdle: { backgroundColor: 'rgba(255,255,255,0.85)' },
  bundleTabCountText: { fontSize: 10, fontWeight: '800' },
  bundleCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  bundleAccentBar: { height: 5, width: '100%' },
  bundleCardBody: { padding: 14, gap: 10 },
  bundleHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bundleIconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bundleTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bundleName: { flex: 1, fontSize: 15, fontWeight: '800', color: COLORS.text },
  bundleKitBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  bundleKitBadgeText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  bundleDesc: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  bundleMetaPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bundleMetaPillNeutral: { backgroundColor: '#F1F5F9', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  bundleMetaNeutralText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  bundleMetaPillIndigo: { backgroundColor: '#EEF2FF', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  bundleMetaIndigoText: { fontSize: 11, fontWeight: '700', color: '#4338CA' },
  bundleMetaPillGreen: { backgroundColor: '#ECFDF5', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  bundleMetaGreenText: { fontSize: 11, fontWeight: '800', color: '#047857' },
  bundleItemsBox: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, gap: 6, borderWidth: 1, borderColor: '#EEF2F7' },
  bundleItemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bundleItemLine: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.body },
  bundleQtyChip: { backgroundColor: '#EFF6FF', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  bundleQtyText: { fontSize: 11, fontWeight: '800', color: '#1D4ED8' },
  bundleFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 2 },
  bundleOrderNote: { fontSize: 11, color: COLORS.faint, fontWeight: '500' },
  bundleActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  bundleActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.primarySoft,
  },
  bundleActionText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  bundleDeleteBtn: { backgroundColor: COLORS.dangerSoft },
  bundleDeleteText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  row: { flexDirection: 'row', gap: 8 },
  skeleton: { height: 86, borderRadius: 18 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14, color: COLORS.text },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, paddingHorizontal: 18, borderRadius: 999, backgroundColor: COLORS.primary },
  primaryText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  chipsRow: { gap: 8 },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  statusCount: { fontSize: 15, fontWeight: '800' },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.body },
  categoryChip: { justifyContent: 'center', minHeight: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: COLORS.chip },
  categoryActive: { backgroundColor: COLORS.primary },
  categoryActiveText: { color: '#FFFFFF' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between' },
  toolBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 4 },
  toolText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  sectionTitle: { flexShrink: 1, fontSize: 15, fontWeight: '800', color: COLORS.text },
  sectionCount: { fontSize: 11, fontWeight: '700', color: COLORS.primary, backgroundColor: COLORS.primarySoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  divider: { flex: 1, height: 1, backgroundColor: COLORS.border },
  rotated: { transform: [{ rotate: '-90deg' }] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  fullWidth: { width: '100%' },
  stateBox: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  stateTitle: { fontSize: 14, fontWeight: '700', color: COLORS.body },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});