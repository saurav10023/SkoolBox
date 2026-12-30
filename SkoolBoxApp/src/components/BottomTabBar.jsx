// src/components/BottomTabBar.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Home,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react-native';
import { useAdmin } from '@/context/AdminContext';
import useReduceMotion from '@/hooks/useReduceMotion';

const BLUE = '#2563EB';
const BLUE_SOFT = 'rgba(239, 246, 255, 0.95)';
const PURPLE = '#7E22CE';
const PURPLE_SOFT = 'rgba(243, 232, 255, 0.95)';
const MUTED = '#64748B';
const SURFACE = 'rgba(255, 255, 255, 0.94)';
const BORDER = 'rgba(219, 234, 254, 0.9)';

const TAB_META = {
  Home: { label: 'Home', Icon: Home },
  Catalog: { label: 'Products', Icon: ShoppingBag },
  Orders: { label: 'Orders', Icon: Package },
  Contact: { label: 'Contact', Icon: MessageCircle },
  Admin: { label: 'Admin', Icon: ShieldCheck, isAdmin: true },
};

function TabItem({
  route,
  isFocused,
  tabWidth,
  badgeCount,
  reduceMotion,
  onPress,
  onLongPress,
}) {
  const meta = TAB_META[route.name] || { label: route.name, Icon: Home };
  const { Icon, label, isAdmin } = meta;
  const activeColor = isAdmin ? PURPLE : BLUE;

  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      scaleAnim.setValue(isFocused ? 1 : 0);
      return;
    }
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [isFocused, reduceMotion, scaleAnim]);

  const iconScale = scaleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.12, 1.05],
  });

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.timing(pressAnim, {
      toValue: 0.92,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(pressAnim, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={
        badgeCount > 0 ? `${label}, ${badgeCount} pending` : label
      }
      style={[styles.tabBtn, tabWidth > 0 ? { width: tabWidth } : styles.flex1]}
    >
      <Animated.View
        style={[
          styles.tabInner,
          { transform: [{ scale: pressAnim }] },
        ]}
      >
        <Animated.View
          style={[
            styles.iconWrap,
            { transform: [{ scale: iconScale }] },
          ]}
        >
          <Icon
            size={21}
            color={isFocused ? activeColor : MUTED}
            strokeWidth={isFocused ? 2.3 : 1.85}
          />
          {badgeCount > 0 && (
            <View style={styles.badge}>
              <Text
                style={styles.badgeText}
                maxFontSizeMultiplier={1}
                numberOfLines={1}
              >
                {badgeCount > 99 ? '99+' : badgeCount}
              </Text>
            </View>
          )}
        </Animated.View>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          style={[
            styles.label,
            isFocused ? styles.labelActive : styles.labelInactive,
            { color: isFocused ? activeColor : MUTED },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function BottomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { totalBadgeCount } = useAdmin();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [barWidth, setBarWidth] = useState(0);

  const indicatorX = useRef(new Animated.Value(0)).current;
  const activeRoute = state.routes[state.index];

  // Hide when keyboard is open (mainly Android) so input fields stay clear
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const tabCount = state.routes.length;
  const horizontalPad = 8;
  const innerWidth = Math.max(0, barWidth - horizontalPad * 2);
  const tabWidth = tabCount > 0 ? innerWidth / tabCount : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = state.index * tabWidth;
    if (reduceMotion) {
      indicatorX.setValue(targetX);
      return;
    }
    Animated.spring(indicatorX, {
      toValue: targetX,
      friction: 8,
      tension: 85,
      useNativeDriver: true,
    }).start();
  }, [state.index, tabWidth, reduceMotion, indicatorX]);

  if (keyboardOpen) {
    return null;
  }

  const isAdminActive = activeRoute?.name === 'Admin';
  const pillBg = isAdminActive ? PURPLE_SOFT : BLUE_SOFT;

  return (
    <View
      style={[
        styles.outer,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
      onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
    >
      <View style={[styles.row, { paddingHorizontal: horizontalPad }]}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              {
                width: tabWidth - 8,
                left: horizontalPad + 4,
                backgroundColor: pillBg,
                transform: [{ translateX: indicatorX }],
              },
            ]}
          />
        )}

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const badgeCount =
            route.name === 'Admin' ? Number(totalBadgeCount) || 0 : 0;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              route={route}
              isFocused={isFocused}
              tabWidth={tabWidth}
              badgeCount={badgeCount}
              reduceMotion={reduceMotion}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  outer: {
    backgroundColor: SURFACE,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 6,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    minHeight: 54,
  },
  activePill: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    borderRadius: 14,
  },
  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
  labelActive: {
    fontWeight: '700',
  },
  labelInactive: {
    fontWeight: '500',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: PURPLE,
    borderWidth: 1.5,
    borderColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
