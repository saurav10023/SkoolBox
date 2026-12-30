// src/admin/Orders.jsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Linking, Modal, Pressable,
  ScrollView, Share, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle, ChevronDown, Link2, MapPin, Package, PackageSearch, Pencil, Phone,
  RefreshCw, Search, Share2, ShoppingBag, SlidersHorizontal, Trash2, UserCog, X,
} from 'lucide-react-native';
import API, { getErrorMessage } from '@/api/axios';
import Pulse from '@/components/Pulse';
import ConfirmModal from './ConfirmModal';
import { ORDER_STATUSES, PAYMENT_COLORS, STATUS_COLORS } from './constants';
import styles from './Orders.styles';

const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refund_initiated', 'refund_completed'];
const GREY = { bg: '#F3F4F6', text: '#4B5563' };
const label = s => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const nameOf = o => o.user?.username || o.customerName || 'Unknown';
const numberOf = o => o.orderNumber || o._id.slice(-6).toUpperCase();
const imageOf = o => o.orderItems?.find(i => i.product?.images?.[0])?.product.images[0];
const isSettled = o =>
  o.orderStatus === 'delivered'
    ? o.paymentStatus === 'paid'
    : o.orderStatus === 'cancelled' && !['paid', 'refund_initiated'].includes(o.paymentStatus);
const toggleIn = id => prev => {
  const next = new Set(prev);
  next.has(id) ? next.delete(id) : next.add(id);
  return next;
};

const Chip = ({ text, active, disabled, onPress }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ selected: !!active, disabled: !!disabled }}
    style={[styles.statusOptionBtn, active && styles.statusOptionActive, disabled && !active && styles.disabled]}
  >
    <Text style={[styles.statusOptionText, active && { color: '#FFFFFF' }]}>{text}</Text>
  </Pressable>
);

const Badge = ({ value, colors }) => {
  const c = colors[value] || GREY;
  return (
    <View style={[styles.pillBadge, { backgroundColor: c.bg }]}>
      <Text style={[styles.pillBadgeText, { color: c.text }]}>{label(value)}</Text>
    </View>
  );
};

const DangerButton = ({ Icon, text, busy, onPress }) => (
  <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" style={styles.dangerSoftBtn}>
    {busy ? <ActivityIndicator size="small" color="#DC2626" /> : <Icon size={15} color="#DC2626" />}
    <Text style={styles.dangerSoftText}>{text}</Text>
  </Pressable>
);

export default function Orders({ showToast, onStatsChange }) {
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 700;
  const [lists, setLists] = useState({ active: [], completed: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState({});
  const [view, setView] = useState('active');
  const [source, setSource] = useState('all');
  const [editing, setEditing] = useState(() => new Set());
  const [expanded, setExpanded] = useState(() => new Set());
  const [confirm, setConfirm] = useState(null);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ status: '', payment: '', from: '', to: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [found, setFound] = useState({ orders: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [searching, setSearching] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [visible, setVisible] = useState(25);
  const searchId = useRef(0);

  const filterCount = Object.values(filters).filter(Boolean).length;
  const searchMode = !!query.trim() || filterCount > 0;

  const fetchOrders = useCallback(async () => {
    try {
      const res = await API.get('/api/v1/orders/admin/grouped', { params: { limit: 1000 } });
      setLists({ active: res.data.data.active || [], completed: res.data.data.completed || [] });
      setLoadError(false);
    } catch {
      setLoadError(true);
      showToast('Failed to fetch orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useEffect(() => { setVisible(25); }, [view, source]);

  useEffect(() => {
    const id = ++searchId.current;
    if (!searchMode) {
      setFound({ orders: [], total: 0, pages: 1 });
      setSearching(false);
      setSuggest(false);
      return undefined;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await API.get('/api/v1/orders/admin/search', {
          params: {
            query: query.trim(),
            status: filters.status || undefined,
            paymentStatus: filters.payment || undefined,
            startDate: filters.from || undefined,
            endDate: filters.to || undefined,
            page,
            limit: 15,
          },
        });
        if (id !== searchId.current) return;
        const { orders, pagination } = res.data.data;
        setFound({ orders: orders || [], total: pagination?.total ?? 0, pages: pagination?.totalPages ?? 1 });
      } catch {
        if (id !== searchId.current) return;
        showToast('Search failed', 'error');
        setFound({ orders: [], total: 0, pages: 1 });
      }
      setSearching(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchMode, query, filters, page, showToast]);

  const setFilter = (key, value) => {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setFilters({ status: '', payment: '', from: '', to: '' });
    setPage(1);
  };
  const changeQuery = text => {
    setQuery(text);
    setPage(1);
    setSuggest(!!text);
  };

  // Updates one order and moves it between Active and Completed
  const applyUpdate = (order, changes) => {
    const next = { ...order, ...changes };
    const settled = isSettled(next);
    setLists(l => {
      const active = l.active.filter(o => o._id !== order._id);
      const completed = l.completed.filter(o => o._id !== order._id);
      (settled ? completed : active).unshift(next);
      return { active, completed };
    });
    setFound(f => ({ ...f, orders: f.orders.map(o => (o._id === order._id ? next : o)) }));
  };

  // Shared loading, toast and error handling for every order action
  const run = async (order, kind, request, done, success, failure) => {
    setConfirm(null);
    setBusy(b => ({ ...b, [kind]: order._id }));
    try {
      await request();
      done();
      onStatsChange?.();
      showToast(success, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, failure), 'error');
    } finally {
      setBusy(b => ({ ...b, [kind]: null }));
    }
  };

  const url = o => `/api/v1/orders/admin/${o._id}`;

  const changeStatus = (o, status) =>
    run(o, 'status', () => API.patch(`${url(o)}/status`, { status }),
      () => applyUpdate(o, { orderStatus: status }),
      'Order status updated', 'Failed to update status');

  const changePayment = (o, paymentStatus) =>
    run(o, 'payment', () => API.patch(`${url(o)}/payment-status`, { paymentStatus }),
      () => applyUpdate(o, { paymentStatus, ...(paymentStatus === 'failed' && { orderStatus: 'cancelled' }) }),
      'Payment status updated', 'Failed to update payment status');

  const generatePaymentLink = async o => {
    setBusy(b => ({ ...b, payment: o._id }));
    try {
      const res = await API.post(`/api/v1/payment/admin/payment-link/${o._id}`);
      const linkUrl = res.data?.data?.paymentLinkUrl || null;
      applyUpdate(o, { razorpayPaymentLinkUrl: linkUrl });
      showToast('Razorpay payment link ready', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to generate payment link'), 'error');
    } finally {
      setBusy(b => ({ ...b, payment: null }));
    }
  };

  const syncPaymentLink = async o => {
    setBusy(b => ({ ...b, payment: o._id }));
    try {
      const res = await API.post(`/api/v1/payment/admin/payment-link/${o._id}/sync`);
      const data = res.data?.data || {};
      if (data.paymentStatus) {
        applyUpdate(o, {
          paymentStatus: data.paymentStatus,
          ...(data.order?.razorpayPaymentId ? { razorpayPaymentId: data.order.razorpayPaymentId } : {}),
        });
      }
      showToast(
        data.paid ? 'Payment confirmed as Paid!' : `Link status: ${data.linkStatus || 'pending'}`,
        data.paid ? 'success' : 'error',
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to sync payment status'), 'error');
    } finally {
      setBusy(b => ({ ...b, payment: null }));
    }
  };

  const cancelOrder = o =>
    run(o, 'status', () => API.patch(`${url(o)}/cancel`),
      () => applyUpdate(o, {
        orderStatus: 'cancelled',
        paymentStatus: o.paymentStatus === 'paid' ? 'refund_initiated' : o.paymentStatus,
      }),
      'Order cancelled successfully', 'Failed to cancel order');

  const deleteOrder = o =>
    run(o, 'delete', () => API.delete(url(o)), () => {
      const without = arr => arr.filter(x => x._id !== o._id);
      setLists(l => ({ active: without(l.active), completed: without(l.completed) }));
      setFound(f => ({ ...f, orders: without(f.orders) }));
    }, 'Order permanently deleted', 'Failed to delete order');

  const renderCard = (order, editable) => {
    const id = order._id;
    const manual = !!order.createdByAdmin;
    const open = expanded.has(id);
    const isEditing = editing.has(id);
    const controls = editable || isEditing;
    const thumb = imageOf(order);
    const SourceIcon = manual ? UserCog : ShoppingBag;
    const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    return (
      <View key={id} style={[styles.orderCard, wide && styles.gridItem, isEditing && styles.orderCardEditing]}>
        <Pressable
          onPress={() => setExpanded(toggleIn(id))}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => [styles.summaryRow, pressed && styles.pressed]}
        >
          <View style={styles.thumbBox}>
            {thumb ? (
              <Image source={{ uri: thumb }} style={styles.thumbImg} />
            ) : (
              <View style={styles.thumbFallback}><SourceIcon size={18} color="#2563EB" /></View>
            )}
          </View>
          <View style={styles.flex1}>
            <View style={styles.summaryTitleRow}>
              <Text style={styles.orderNum} numberOfLines={1}>#{numberOf(order)}</Text>
              <Text style={styles.totalNum}>₹{order.totalAmount}</Text>
            </View>
            <Text style={styles.customerName} numberOfLines={1}>{nameOf(order)} · {date}</Text>
            <View style={styles.badgesRow}>
              <Badge value={order.orderStatus} colors={STATUS_COLORS} />
              <Badge value={order.paymentStatus} colors={PAYMENT_COLORS} />
            </View>
          </View>
          <ChevronDown size={16} color="#9CA3AF" style={open && { transform: [{ rotate: '180deg' }] }} />
        </Pressable>

        {open && (
          <View style={styles.expandedBody}>
            <View style={styles.expandedMetaRow}>
              <View style={styles.sourceBadge}>
                <SourceIcon size={12} color="#374151" />
                <Text style={styles.sourceBadgeText}>{manual ? 'Admin created' : 'Customer order'}</Text>
              </View>
              {!editable && (
                <Pressable
                  onPress={() => setEditing(toggleIn(id))}
                  hitSlop={8}
                  accessibilityRole="button"
                  style={[styles.editBtn, isEditing && styles.editBtnActive]}
                >
                  <Pencil size={11} color={isEditing ? '#FFFFFF' : '#6B7280'} />
                  <Text style={[styles.editBtnText, isEditing && { color: '#FFFFFF' }]}>
                    {isEditing ? 'Done' : 'Edit'}
                  </Text>
                </Pressable>
              )}
            </View>
            {isEditing && (
              <View style={styles.amberNotice}>
                <Text style={styles.amberNoticeText}>Changes move this order between Active and Completed.</Text>
              </View>
            )}

            <View style={styles.infoBlock}>
              <View style={styles.infoLine}>
                <Phone size={12} color="#9CA3AF" />
                <Text style={styles.infoText} selectable>{order.user?.mobileNumber || order.phoneNumber || '—'}</Text>
              </View>
              <View style={styles.infoLine}>
                <MapPin size={12} color="#9CA3AF" />
                <Text style={styles.infoText}>{order.deliveryAddress}, {order.city}</Text>
              </View>
              <View style={styles.methodChip}>
                <Text style={styles.methodChipText}>
                  {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online payment'}
                </Text>
              </View>
              {Number(order.discountAmount) > 0 && (
                <Text style={styles.discountText}>Discount: -₹{order.discountAmount}</Text>
              )}
              {!!order.razorpayPaymentId && <Text style={styles.monoId} selectable>{order.razorpayPaymentId}</Text>}
            </View>

            {order.paymentMethod === 'online' &&
              order.paymentStatus !== 'paid' &&
              order.orderStatus !== 'cancelled' &&
              Number(order.totalAmount || 0) >= 1 && (
                <View style={styles.payLinkBox}>
                  <View style={styles.payLinkTitleRow}>
                    <Link2 size={13} color="#1E3A8A" />
                    <Text style={styles.payLinkTitle}>Razorpay Payment Link</Text>
                  </View>
                  {order.razorpayPaymentLinkUrl ? (
                    <>
                      <Text style={styles.payLinkUrl} selectable numberOfLines={2}>
                        {order.razorpayPaymentLinkUrl}
                      </Text>
                      <View style={styles.payLinkBtnRow}>
                        <Pressable
                          onPress={() =>
                            Share.share({
                              title: `Pay Order #${numberOf(order)}`,
                              message: `Please pay ₹${order.totalAmount} for Skool Box Order #${numberOf(order)}:\n${order.razorpayPaymentLinkUrl}`,
                            }).catch(() => {})
                          }
                          style={styles.payLinkShareBtn}
                        >
                          <Share2 size={12} color="#1D4ED8" />
                          <Text style={styles.payLinkShareText}>Share</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            const digits = String(order.phoneNumber || '').replace(/\D/g, '').slice(-10);
                            const msg = encodeURIComponent(
                              `Hi ${order.customerName || ''}, please pay ₹${order.totalAmount} for Skool Box Order #${numberOf(order)}:\n${order.razorpayPaymentLinkUrl}`,
                            );
                            const wa = digits.length === 10 ? `https://wa.me/91${digits}?text=${msg}` : `https://wa.me/?text=${msg}`;
                            Linking.openURL(wa).catch(() => {});
                          }}
                          style={styles.payLinkWaBtn}
                        >
                          <Text style={styles.payLinkWaText}>WhatsApp</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => syncPaymentLink(order)}
                          disabled={busy.payment === id}
                          style={styles.payLinkSyncBtn}
                        >
                          <RefreshCw size={12} color="#0F766E" />
                          <Text style={styles.payLinkSyncText}>
                            {busy.payment === id ? 'Checking...' : 'Sync'}
                          </Text>
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    <Pressable
                      onPress={() => generatePaymentLink(order)}
                      disabled={busy.payment === id}
                      style={styles.payLinkGenBtn}
                    >
                      {busy.payment === id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Link2 size={13} color="#FFFFFF" />
                      )}
                      <Text style={styles.payLinkGenText}>
                        {busy.payment === id ? 'Generating...' : 'Generate Payment Link'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

            {!!order.orderItems?.length && (
              <View style={styles.itemsChips}>
                {order.orderItems.map((item, i) => (
                  <View key={i} style={styles.itemChip}>
                    <View style={styles.itemChipImgBox}>
                      {item.product?.images?.[0] ? (
                        <Image source={{ uri: item.product.images[0] }} style={styles.thumbImg} />
                      ) : (
                        <Package size={10} color="#9CA3AF" />
                      )}
                    </View>
                    <Text style={styles.itemChipText}>
                      {item.product?.name || 'Product'} ({item.size}) × {item.quantity}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {controls && order.orderStatus !== 'cancelled' && (
              <View style={styles.controlSection}>
                <View style={styles.payControlHeader}>
                  <Text style={styles.controlLabel}>Move order to</Text>
                  {busy.status === id && <ActivityIndicator size="small" color="#2563EB" />}
                </View>
                <View style={styles.controlRow}>
                  {ORDER_STATUSES.filter(s => s !== order.orderStatus).map(s => (
                    <Chip key={s} text={label(s)} disabled={busy.status === id} onPress={() => changeStatus(order, s)} />
                  ))}
                </View>
              </View>
            )}

            {controls && (
              <View style={styles.controlSection}>
                <View style={styles.payControlHeader}>
                  <Text style={styles.controlLabel}>Payment</Text>
                  {busy.payment === id && <ActivityIndicator size="small" color="#2563EB" />}
                </View>
                <View style={styles.controlRow}>
                  {PAYMENT_STATUSES.map(p => (
                    <Chip
                      key={p}
                      text={label(p)}
                      active={order.paymentStatus === p}
                      disabled={order.paymentStatus === p || busy.payment === id}
                      onPress={() =>
                        p === 'failed'
                          ? setConfirm({ message: 'Mark payment as failed? This also cancels the order.', action: () => changePayment(order, p) })
                          : changePayment(order, p)
                      }
                    />
                  ))}
                </View>
              </View>
            )}

            {controls && !['cancelled', 'shipped', 'delivered'].includes(order.orderStatus) && (
              <DangerButton
                Icon={Package}
                text="Cancel order"
                busy={busy.status === id}
                onPress={() => setConfirm({ message: 'Are you sure you want to cancel this order?', action: () => cancelOrder(order) })}
              />
            )}
            {!controls && ['delivered', 'cancelled'].includes(order.orderStatus) && order.paymentStatus !== 'refund_initiated' && (
              <DangerButton
                Icon={Trash2}
                text="Delete order"
                busy={busy.delete === id}
                onPress={() => setConfirm({ message: 'Permanently delete this order? This cannot be undone.', action: () => deleteOrder(order) })}
              />
            )}
          </View>
        )}
      </View>
    );
  };

  const skeletons = [1, 2, 3, 4].map(i => <Pulse key={i} style={{ height: 70, borderRadius: 14 }} />);
  if (loading) return <View style={styles.listGap}>{skeletons}</View>;

  if (loadError && !lists.active.length && !lists.completed.length) {
    return (
      <View style={styles.errorBox} accessibilityRole="alert">
        <AlertCircle size={18} color="#DC2626" />
        <Text style={styles.errorText}>Could not load orders.</Text>
        <Pressable hitSlop={14} accessibilityRole="button" onPress={() => { setLoading(true); fetchOrders(); }}>
          <Text style={styles.errorText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const bySource = {
    all: lists[view],
    admin: lists[view].filter(o => o.createdByAdmin),
    customer: lists[view].filter(o => !o.createdByAdmin),
  };
  const current = bySource[source];
  const suggestions = found.orders.slice(0, 5);
  const gridStyle = [styles.listGap, wide && styles.grid];
  const empty = (Icon, text) => (
    <View style={styles.emptyCard}>
      <Icon size={26} color="#9CA3AF" />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );

  return (
    <View style={styles.listGap}>
      <View style={styles.searchRow}>
        <View style={styles.searchInputWrap}>
          {searching ? <ActivityIndicator size="small" color="#2563EB" /> : <Search size={16} color="#9CA3AF" />}
          <TextInput
            value={query}
            onChangeText={changeQuery}
            onFocus={() => setSuggest(!!query.trim())}
            placeholder="Search name, phone or product"
            placeholderTextColor="#9CA3AF"
            returnKeyType="search"
            onSubmitEditing={() => setSuggest(false)}
            style={styles.searchInput}
          />
          {!!query && (
            <Pressable onPress={() => changeQuery('')} hitSlop={14} accessibilityLabel="Clear search text">
              <X size={16} color="#9CA3AF" />
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={() => setShowFilters(true)}
          accessibilityRole="button"
          accessibilityLabel={`Filter orders, ${filterCount} applied`}
          style={[styles.filterBtn, filterCount > 0 && styles.filterBtnActive]}
        >
          <SlidersHorizontal size={16} color={filterCount ? '#FFFFFF' : '#6B7280'} />
          {filterCount > 0 && (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText} maxFontSizeMultiplier={1}>{filterCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {suggest && !!query.trim() && (
        <View style={styles.dropdown}>
          {searching ? (
            <Text style={styles.dropdownEmpty}>Searching…</Text>
          ) : !suggestions.length ? (
            <Text style={styles.dropdownEmpty}>No orders found for “{query.trim()}”</Text>
          ) : (
            suggestions.map(o => (
              <Pressable
                key={o._id}
                style={styles.suggestRow}
                onPress={() => { setSuggest(false); setExpanded(prev => new Set(prev).add(o._id)); }}
              >
                <View style={styles.suggestThumb}>
                  {imageOf(o) ? (
                    <Image source={{ uri: imageOf(o) }} style={styles.thumbImg} />
                  ) : (
                    <ShoppingBag size={14} color="#9CA3AF" />
                  )}
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.suggestTitle} numberOfLines={1}>#{numberOf(o)} · {nameOf(o)}</Text>
                  <Text style={styles.suggestSub} numberOfLines={1}>
                    {o.orderItems?.[0]?.product?.name || '—'}
                    {o.orderItems?.length > 1 ? ` +${o.orderItems.length - 1} more` : ''}
                  </Text>
                </View>
                <Text style={styles.suggestPrice}>₹{o.totalAmount}</Text>
              </Pressable>
            ))
          )}
          {!searching && found.total > suggestions.length && (
            <Pressable onPress={() => setSuggest(false)} style={styles.seeAllBtn}>
              <Text style={styles.seeAllText}>See all {found.total} results</Text>
            </Pressable>
          )}
        </View>
      )}

      {searchMode ? (
        <>
          <View style={styles.searchInfoRow}>
            <Text style={styles.searchInfoText}>
              {searching ? 'Searching…' : `${found.total} order${found.total === 1 ? '' : 's'} found`}
            </Text>
            <Pressable onPress={() => { changeQuery(''); clearFilters(); }} style={styles.clearSearchRow}>
              <X size={12} color="#2563EB" />
              <Text style={styles.clearSearchText}>Clear search</Text>
            </Pressable>
          </View>
          {searching ? (
            <View style={styles.listGap}>{skeletons}</View>
          ) : !found.orders.length ? (
            empty(PackageSearch, 'No orders match your search')
          ) : (
            <View style={gridStyle}>{found.orders.map(o => renderCard(o, !isSettled(o)))}</View>
          )}
          {found.pages > 1 && (
            <View style={styles.paginationRow}>
              <Chip text="Prev" disabled={page === 1} onPress={() => setPage(p => p - 1)} />
              <Text style={styles.pageInfo}>Page {page} of {found.pages}</Text>
              <Chip text="Next" disabled={page >= found.pages} onPress={() => setPage(p => p + 1)} />
            </View>
          )}
        </>
      ) : (
        <>
          <View style={[styles.toolbar, wide && styles.toolbarWide]}>
            <View style={[styles.segTrack, wide && styles.flex1]} accessibilityRole="tablist">
              {['active', 'completed'].map(key => (
                <Pressable
                  key={key}
                  onPress={() => setView(key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: view === key }}
                  style={[styles.segBtn, view === key && styles.segBtnActive]}
                >
                  <Text style={[styles.segText, view === key && styles.segTextActive]}>
                    {label(key)} ({lists[key].length})
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.sourceRow}>
              {Object.keys(bySource).map(key => (
                <Pressable
                  key={key}
                  onPress={() => setSource(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: source === key }}
                  style={[styles.sourcePill, source === key && styles.sourcePillActive]}
                >
                  <Text style={[styles.sourceText, source === key && styles.sourceTextActive]}>
                    {label(key)} ({bySource[key].length})
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          {!current.length ? (
            empty(ShoppingBag, `No ${source === 'all' ? '' : `${source} `}orders in ${view}`)
          ) : (
            <View style={gridStyle}>
              {current.slice(0, visible).map(o => renderCard(o, view === 'active'))}
              {current.length > visible && (
                <Pressable onPress={() => setVisible(v => v + 25)} style={styles.loadMoreBtn} accessibilityRole="button">
                  <Text style={styles.loadMoreText}>Show more ({current.length - visible} remaining)</Text>
                </Pressable>
              )}
            </View>
          )}
        </>
      )}

      {showFilters && (
        <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={() => setShowFilters(false)}>
          <KeyboardAvoidingView behavior="padding" style={styles.modalBackdrop}>
            <View style={[styles.modalSheet, { marginTop: insets.top + 16 }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Filter orders</Text>
                <Pressable onPress={() => setShowFilters(false)} hitSlop={14} accessibilityLabel="Close filters">
                  <X size={18} color="#6B7280" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
                {[
                  ['status', 'Order status', [...new Set([...ORDER_STATUSES, 'cancelled'])]],
                  ['payment', 'Payment status', PAYMENT_STATUSES],
                ].map(([key, title, options]) => (
                  <React.Fragment key={key}>
                    <Text style={styles.controlLabel}>{title}</Text>
                    <View style={styles.controlRow}>
                      {['', ...options].map(v => (
                        <Chip key={v} text={v ? label(v) : 'All'} active={filters[key] === v} onPress={() => setFilter(key, v)} />
                      ))}
                    </View>
                  </React.Fragment>
                ))}
                <View style={styles.dateRow}>
                  {[['from', 'From', '2026-01-01'], ['to', 'To', '2026-12-31']].map(([key, title, hint]) => (
                    <View key={key} style={styles.flex1}>
                      <Text style={styles.controlLabel}>{title} (YYYY-MM-DD)</Text>
                      <TextInput
                        value={filters[key]}
                        onChangeText={v => setFilter(key, v)}
                        placeholder={hint}
                        placeholderTextColor="#9CA3AF"
                        style={styles.dateInput}
                      />
                    </View>
                  ))}
                </View>
              </ScrollView>
              <View style={[styles.modalFooter, { paddingBottom: insets.bottom + 12 }]}>
                <Pressable onPress={clearFilters} disabled={!filterCount} style={[styles.modalClearBtn, !filterCount && styles.disabled]}>
                  <Text style={styles.modalClearText}>Clear</Text>
                </Pressable>
                <Pressable onPress={() => setShowFilters(false)} style={styles.modalApplyBtn}>
                  <Text style={styles.modalApplyText}>Apply</Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}

      {confirm && (
        <ConfirmModal message={confirm.message} onCancel={() => setConfirm(null)} onConfirm={confirm.action} />
      )}
    </View>
  );
}