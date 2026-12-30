// src/screens/AdminScreen.jsx
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle, ArrowLeft, ChevronRight, Clock, IndianRupee, Package,
  RefreshCw, ShoppingBag, Users,
} from 'lucide-react-native';
import API from '@/api/axios';
import { useAdmin } from '@/context/AdminContext';
import { useAuth } from '@/context/AuthContext';
import useReduceMotion from '@/hooks/useReduceMotion';
import Pulse from '@/components/Pulse';
import { TABS } from '@/Admin/constants';
import Overview from '@/Admin/Overview';
import Orders from '@/Admin/Orders';
import CreateOrder from '@/Admin/CreateOrder';
import Products from '@/Admin/Products';
import UsersTab from '@/Admin/UsersTab';
import Toast from '@/Admin/Toast';

const C = {
  primary: '#2563EB', soft: '#EFF6FF', tint: '#DBEAFE', text: '#111827',
  muted: '#6B7280', bg: '#F8FAFC', surface: '#FFFFFF', fill: '#F1F5F9',
  border: '#E5E7EB', dangerSoft: '#FEF2F2', error: '#DC2626',
};

const STAT_ENDPOINTS = [
  ['totalUsers', '/api/v1/admin/get-total-users-count'],
  ['totalOrders', '/api/v1/admin/get-all-orders-count'],
  ['totalProducts', '/api/v1/admin/get-all-products-count'],
  ['totalRevenue', '/api/v1/admin/get-total-revenue'],
  ['pendingOrders', '/api/v1/admin/get-pending-orders-count'],
];

const SHORT_LABELS = { overview: 'Home', 'create-order': 'New order' };

const formatNumber = (value) => {
  const n = Number(value);
  return value == null || Number.isNaN(n) ? '—' : n.toLocaleString('en-IN');
};

function IconButton({ label, onPress, disabled, children }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [s.iconBtn, pressed && s.pressed]}
    >
      {children}
    </Pressable>
  );
}

function TopTabs({ activeTab, onChange, badges, reduceMotion }) {
  const { width } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const index = Math.max(0, TABS.findIndex((t) => t.id === activeTab));
  const slide = useRef(new Animated.Value(index)).current;
  const tabWidth = rowWidth / TABS.length;
  const inline = width >= 600; // icon beside label on wide screens

  useEffect(() => {
    if (reduceMotion) {
      slide.setValue(index);
      return;
    }
    Animated.spring(slide, {
      toValue: index, stiffness: 240, damping: 24, mass: 0.8, useNativeDriver: true,
    }).start();
  }, [index, reduceMotion, slide]);

  return (
    <View
      style={s.tabRow}
      accessibilityRole="tablist"
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
    >
      {rowWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            s.indicator,
            { width: tabWidth, transform: [{ translateX: Animated.multiply(slide, tabWidth) }] },
          ]}
        >
          <View style={s.indicatorTint} />
          <View style={s.indicatorLine} />
        </Animated.View>
      )}
      {TABS.map(({ id, label, Icon }) => {
        const active = id === activeTab;
        const badge = Number(badges[id]) || 0;
        const color = active ? C.primary : C.muted;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={badge > 0 ? `${label}, ${badge} pending` : label}
            style={({ pressed }) => [s.tab, inline && s.tabInline, pressed && s.pressed]}
          >
            <View>
              <Icon size={19} strokeWidth={active ? 2.3 : 1.9} color={color} />
              {badge > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText} maxFontSizeMultiplier={1}>
                    {badge > 99 ? '99+' : badge}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[s.tabText, { color }, active && s.bold]}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.15}
            >
              {SHORT_LABELS[id] ?? label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Dashboard({ stats, pendingCount, updatedAt, onOpen }) {
  const { width } = useWindowDimensions();
  const wide = width >= 700;
  const narrow = width < 360;
  const tiles = [
    { id: 'orders', label: 'Orders', value: stats.totalOrders, Icon: ShoppingBag },
    { id: 'products', label: 'Products', value: stats.totalProducts, Icon: Package },
    { id: 'users', label: 'Users', value: stats.totalUsers, Icon: Users },
  ];

  return (
    <View style={s.stack}>
      <View style={[s.stack, wide && s.rowDir]}>
        <View style={[s.card, s.rowCard, wide && s.flex1]}>
          <View style={s.circle}>
            <IndianRupee size={19} color={C.primary} />
          </View>
          <View style={s.flex1}>
            <Text style={s.label}>Total revenue</Text>
            <Text style={s.revenue} numberOfLines={1} adjustsFontSizeToFit>
              {stats.totalRevenue == null ? '—' : `₹${formatNumber(stats.totalRevenue)}`}
            </Text>
            {updatedAt && (
              <Text style={s.updated}>
                Updated {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            )}
          </View>
        </View>

        <Pressable
          onPress={() => onOpen('orders')}
          accessibilityRole="button"
          style={({ pressed }) => [s.card, s.rowCard, s.pending, wide && s.flex1, pressed && s.pressed]}
        >
          <View style={[s.circle, s.circleLight]}>
            <Clock size={19} color={C.surface} />
          </View>
          <View style={s.flex1}>
            <Text style={s.pendingTitle}>
              {stats.pendingOrders == null
                ? 'Pending orders unavailable'
                : pendingCount > 0
                ? `${formatNumber(pendingCount)} pending ${pendingCount === 1 ? 'order' : 'orders'}`
                : 'No pending orders'}
            </Text>
            <Text style={s.pendingHint}>
              {pendingCount > 0 ? 'Tap to review and process' : 'Tap to view all orders'}
            </Text>
          </View>
          <ChevronRight size={18} color={C.surface} />
        </Pressable>
      </View>

      <View style={s.tiles}>
        {tiles.map(({ id, label, value, Icon }) => (
          <Pressable
            key={id}
            onPress={() => onOpen(id)}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${formatNumber(value)}`}
            style={({ pressed }) => [s.card, s.tile, pressed && s.pressed]}
          >
            <View style={[s.tileHead, narrow && s.tileHeadNarrow]}>
              <Icon size={16} color={C.primary} />
              <Text style={s.label} numberOfLines={1}>{label}</Text>
            </View>
            <Text style={s.tileValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatNumber(value)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function StatsSkeleton() {
  return (
    <View style={s.stack} accessible accessibilityLabel="Loading dashboard">
      <Pulse style={[s.skeleton, { height: 92 }]} />
      <Pulse style={[s.skeleton, { height: 72 }]} />
      <View style={s.tiles}>
        {[0, 1, 2].map((i) => (
          <Pulse key={i} style={[s.skeleton, s.flex1, { height: 80 }]} />
        ))}
      </View>
    </View>
  );
}

function ErrorBox({ message, onRetry }) {
  return (
    <View style={s.errorBox} accessibilityRole="alert">
      <AlertCircle size={18} color={C.error} />
      <Text style={s.errorText}>{message}</Text>
      <Pressable onPress={onRetry} hitSlop={14} accessibilityRole="button">
        <Text style={s.retry}>Retry</Text>
      </Pressable>
    </View>
  );
}

// Keeps a crash inside one tab from taking down the whole screen
class TabErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.warn(`Admin tab "${this.props.name}" crashed`, error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <ErrorBox
        message={`${this.props.name} could not be shown. ${error.message}`}
        onRetry={() => this.setState({ error: null })}
      />
    );
  }
}

export default function AdminScreen() {
  const { user, loading: authLoading } = useAuth();
  const navigation = useNavigation();
  const route = useRoute();
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (authLoading || isAdmin) return;
    navigation.navigate(user ? 'Home' : 'Login');
  }, [user, isAdmin, authLoading, navigation]);

  if (authLoading) {
    return (
      <View style={[s.page, s.center]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!isAdmin) return null;

  return <AdminDashboard user={user} requestedTab={route.params?.initialTab} />;
}

function AdminDashboard({ user, requestedTab }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const { tabBadges, syncTabBadge } = useAdmin();

  const [activeTab, setActiveTab] = useState(() =>
    TABS.some((t) => t.id === requestedTab) ? requestedTab : 'overview',
  );
  const [stats, setStats] = useState({});
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const toastTimerRef = useRef(null);
  const contentRef = useRef(null);
  const enter = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (requestedTab && TABS.some((t) => t.id === requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const fetchStats = useCallback(async () => {
    const results = await Promise.allSettled(STAT_ENDPOINTS.map(([, url]) => API.get(url)));
    const next = {};
    let failed = false;
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        next[STAT_ENDPOINTS[i][0]] = result.value?.data?.data;
      } else {
        failed = true;
        console.warn('Failed to fetch admin stat', result.reason);
      }
    });
    if (Object.keys(next).length > 0) {
      setStats((prev) => ({ ...prev, ...next }));
      setUpdatedAt(new Date());
      if (next.pendingOrders !== undefined) syncTabBadge('orders', next.pendingOrders);
    }
    setStatsError(failed);
    setStatsLoading(false);
  }, [syncTabBadge]);

  const refreshStats = useCallback(async () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    await fetchStats();
    setRefreshing(false);
  }, [fetchStats]);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
      const interval = setInterval(fetchStats, 30000);
      return () => clearInterval(interval);
    }, [fetchStats]),
  );

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  // Each tab opens at the top with a quick fade-up
  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ y: 0, animated: false });
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: true, isInteraction: false,
    }).start();
  }, [activeTab, enter, reduceMotion]);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const pendingCount = Number(tabBadges.orders ?? stats.pendingOrders) || 0;
  const hasStats = Object.keys(stats).length > 0;
  const isOverview = activeTab === 'overview';
  const activeLabel = TABS.find((t) => t.id === activeTab)?.label;
  const column = { maxWidth: width >= 700 ? 960 : 560 };
  const sides = { paddingLeft: insets.left, paddingRight: insets.right };
  const translateY = enter.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <View style={s.page}>
      <View style={[s.header, sides, { paddingTop: insets.top }]}>
        <View style={[s.column, column]}>
          <View style={s.topBar}>
            <IconButton label="Back to store" onPress={() => navigation.navigate('Home')}>
              <ArrowLeft size={19} color={C.text} />
            </IconButton>
            <View style={s.flex1}>
              <Text style={s.title} numberOfLines={1}>
                {isOverview ? 'Admin dashboard' : activeLabel}
              </Text>
              <Text style={s.subtitle} numberOfLines={1}>
                {isOverview ? `Welcome back, ${user.username}` : 'Admin'}
              </Text>
            </View>
            {isOverview && (
              <IconButton
                label="Refresh dashboard"
                onPress={refreshStats}
                disabled={refreshing || statsLoading}
              >
                {refreshing || statsLoading ? (
                  <ActivityIndicator size="small" color={C.primary} />
                ) : (
                  <RefreshCw size={17} color={C.primary} />
                )}
              </IconButton>
            )}
          </View>
          <TopTabs
            activeTab={activeTab}
            onChange={setActiveTab}
            badges={{ ...tabBadges, orders: pendingCount }}
            reduceMotion={reduceMotion}
          />
        </View>
      </View>

      <KeyboardAvoidingView behavior="padding" style={[s.flex1, sides]}>
        <ScrollView
          ref={contentRef}
          contentContainerStyle={[
            s.column, column,
            { padding: width < 360 ? 12 : 16, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              enabled={isOverview}
              refreshing={isOverview && refreshing}
              onRefresh={refreshStats}
              colors={[C.primary]}
              tintColor={C.primary}
            />
          }
        >
          <Animated.View style={{ opacity: enter, transform: [{ translateY }] }}>
            <TabErrorBoundary key={activeTab} name={activeLabel}>
              {isOverview && (
                <>
                  {statsError && (
                    <ErrorBox
                      message={hasStats ? 'Some numbers could not be updated.' : 'Could not load the dashboard.'}
                      onRetry={refreshStats}
                    />
                  )}
                  {statsLoading ? (
                    <StatsSkeleton />
                  ) : (
                    hasStats && (
                      <>
                        <Dashboard
                          stats={stats}
                          pendingCount={pendingCount}
                          updatedAt={updatedAt}
                          onOpen={setActiveTab}
                        />
                        <Text style={s.section}>Analytics</Text>
                        <TabErrorBoundary name="Analytics">
                          <Overview
                            refreshKey={refreshKey}
                            onOpenProducts={() => setActiveTab('products')}
                          />
                        </TabErrorBoundary>
                      </>
                    )
                  )}
                </>
              )}
              {activeTab === 'orders' && (
                <Orders showToast={showToast} onStatsChange={fetchStats} />
              )}
              {activeTab === 'create-order' && (
                <CreateOrder showToast={showToast} onOrderCreated={fetchStats} onStatsChange={fetchStats} />
              )}
              {activeTab === 'products' && (
                <Products showToast={showToast} onStatsChange={fetchStats} />
              )}
              {activeTab === 'users' && (
                <UsersTab showToast={showToast} onStatsChange={fetchStats} />
              )}
            </TabErrorBoundary>
          </Animated.View>
        </ScrollView>
        {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  flex1: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  rowDir: { flexDirection: 'row' },
  bold: { fontWeight: '800' },
  pressed: { opacity: 0.7 },
  page: { flex: 1, backgroundColor: C.bg },
  column: { width: '100%', alignSelf: 'center' },

  header: { backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8 },
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  subtitle: { fontSize: 12, color: C.muted },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: C.fill },

  tabRow: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 2 },
  tabInline: { flexDirection: 'row', minHeight: 46, gap: 6 },
  tabText: { fontSize: 11, fontWeight: '600' },
  indicator: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  indicatorTint: { position: 'absolute', top: 2, bottom: 5, left: 3, right: 3, borderRadius: 10, backgroundColor: C.tint, opacity: 0.6 },
  indicatorLine: { position: 'absolute', bottom: 0, left: '18%', right: '18%', height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: C.primary },
  badge: { position: 'absolute', top: -5, left: 12, minWidth: 16, height: 16, paddingHorizontal: 3, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: C.error },
  badgeText: { fontSize: 9, fontWeight: '700', color: C.surface },

  stack: { gap: 10 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, padding: 12 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft },
  circleLight: { backgroundColor: 'rgba(255,255,255,0.18)' },
  label: { fontSize: 12, fontWeight: '600', color: C.muted },
  revenue: { fontSize: 24, fontWeight: '800', color: C.text },
  updated: { fontSize: 11, color: C.muted },
  pending: { backgroundColor: C.primary, borderColor: C.primary },
  pendingTitle: { fontSize: 15, fontWeight: '800', color: C.surface },
  pendingHint: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 4 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tileHeadNarrow: { flexDirection: 'column', alignItems: 'flex-start' },
  tileValue: { fontSize: 20, fontWeight: '800', color: C.text },
  section: { fontSize: 17, fontWeight: '800', color: C.text, marginTop: 18, marginBottom: 10 },
  skeleton: { borderRadius: 16, backgroundColor: C.border },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: C.dangerSoft },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: C.error },
  retry: { fontSize: 13, fontWeight: '700', color: C.error },
});