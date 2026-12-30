// src/components/TabbedCategorySection.jsx
// Shared CategorySection with All / Sets / Individual animated pill tabs.
import React, {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import CategorySection from '@/components/CategorySection';
import useCategoryProducts from '@/hooks/UseCategoryProducts';
import { isSetProduct } from '@/utils/product';
import { GLASS_COLORS, GLASS_SHADOW } from '@/utils/theme';

const PAD = 4; // inner padding of the track

const TabbedCategorySection = forwardRef(function TabbedCategorySection(
  {
    category,
    title,
    subtitle,
    viewAllLabel,
    failMessage,
    itemNoun,
    EmptyIcon,
  },
  ref,
) {
  const { products, loading, error, refetch } = useCategoryProducts(
    category,
    failMessage,
  );
  const [activeTab, setActiveTab] = useState('all');

  useImperativeHandle(ref, () => ({ refetch }), [refetch]);

  const { sets, individual, filtered } = useMemo(() => {
    const setsList = products.filter(isSetProduct);
    const individualList = products.filter(p => !isSetProduct(p));
    const filteredList =
      activeTab === 'sets'
        ? setsList
        : activeTab === 'individual'
          ? individualList
          : products;
    return { sets: setsList, individual: individualList, filtered: filteredList };
  }, [products, activeTab]);

  const tabs = useMemo(
    () => [
      { key: 'all', label: 'All', count: products.length },
      { key: 'sets', label: 'Sets', count: sets.length },
      { key: 'individual', label: 'Individual', count: individual.length },
    ],
    [products.length, sets.length, individual.length],
  );
  const activeIndex = Math.max(
    0,
    tabs.findIndex(t => t.key === activeTab),
  );

  // sliding indicator
  const [trackW, setTrackW] = useState(0);
  const tabW = trackW > 0 ? (trackW - PAD * 2) / 3 : 0;
  const slide = useRef(new Animated.Value(0)).current;
  const hasMeasuredRef = useRef(false);

  useEffect(() => {
    if (tabW <= 0) return;
    const target = activeIndex * tabW;
    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true;
      slide.setValue(target);
      return;
    }
    Animated.spring(slide, {
      toValue: target,
      useNativeDriver: true,
      friction: 9,
      tension: 110,
      isInteraction: false,
    }).start();
  }, [activeIndex, tabW, slide]);

  const emptyText =
    activeTab === 'sets'
      ? `No ${itemNoun} sets available right now`
      : activeTab === 'individual'
        ? `No individual ${itemNoun} available right now`
        : `No ${itemNoun} available right now`;

  const tabBar =
    !loading && products.length > 0 ? (
      <View
        style={styles.track}
        onLayout={e => setTrackW(e.nativeEvent.layout.width)}
      >
        {tabW > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              { width: tabW, transform: [{ translateX: slide }] },
            ]}
          />
        )}
        {tabs.map(({ key, label, count }) => {
          const active = key === activeTab;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setActiveTab(key)}
              style={styles.tab}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>
    ) : null;

  return (
    <CategorySection
      title={title}
      subtitle={subtitle}
      category={category}
      viewAllLabel={viewAllLabel}
      emptyText={emptyText}
      EmptyIcon={EmptyIcon}
      products={filtered}
      hasAny={products.length > 0}
      loading={loading}
      error={error}
      onRetry={refetch}
      showSetBadge
      tabs={tabBar}
      paged
      pagerKey={activeTab}
    />
  );
});

export default memo(TabbedCategorySection);

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: PAD,
    marginBottom: 14,
    borderRadius: 999,
    backgroundColor: GLASS_COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: GLASS_COLORS.border,
    ...GLASS_SHADOW,
  },
  indicator: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    zIndex: 0,
    borderRadius: 999,
    backgroundColor: GLASS_COLORS.primary,
    elevation: 2,
  },
  tab: {
    flex: 1,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 4,
  },
  tabLabel: { fontSize: 12, fontWeight: '600', color: GLASS_COLORS.muted },
  tabLabelActive: { color: '#FFFFFF', fontWeight: '700' },
});
