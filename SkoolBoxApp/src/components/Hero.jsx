// src/components/Hero.jsx
// Compact mobile hero: location, banner with CTA, category shortcuts.
import React, { memo } from 'react';
import { ActivityIndicator, ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ArrowRight,
  Backpack,
  Footprints,
  LayoutGrid,
  MapPin,
  PenLine,
  RefreshCw,
  Shirt,
  ShieldCheck,
} from 'lucide-react-native';
import Reveal from '@/components/Reveal';
import { GLASS_COLORS, GLASS_SHADOW } from '@/utils/theme';

const hero = require('@/images/hero.webp');

const shortcuts = [
  { id: 'uniform', label: 'Uniforms', Icon: Shirt },
  { id: 'bags', label: 'Bags', Icon: Backpack },
  { id: 'stationery', label: 'Stationery', Icon: PenLine },
  { id: 'socks', label: 'Socks', Icon: Footprints },
  { id: 'shop', label: 'All', Icon: LayoutGrid },
];

function Hero({ onSectionPress, onRefresh, refreshing = false }) {
  const navigation = useNavigation();
  const goShop = () => navigation.navigate('Catalog');

  return (
    <View style={styles.root}>
      <Reveal>
        <View style={styles.topRow}>
          <View style={styles.location}>
            <MapPin size={13} color={GLASS_COLORS.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              Now serving Gumla district
            </Text>
          </View>

          {!!onRefresh && (
            <Pressable
              onPress={onRefresh}
              disabled={refreshing}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Refresh home products"
              accessibilityState={{ disabled: refreshing, busy: refreshing }}
              style={({ pressed }) => [
                styles.refreshBtn,
                refreshing && styles.refreshBtnDisabled,
                pressed && !refreshing && styles.pressed,
              ]}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={GLASS_COLORS.primary} />
              ) : (
                <RefreshCw size={13} color={GLASS_COLORS.primary} strokeWidth={2.1} />
              )}
              <Text style={styles.refreshText}>
                {refreshing ? 'Refreshing' : 'Refresh'}
              </Text>
            </Pressable>
          )}
        </View>
      </Reveal>

      <Reveal delay={40}>
        <View style={styles.bannerFrame}>
          <ImageBackground source={hero} style={styles.banner} imageStyle={styles.bannerImage}>
            <View style={styles.overlay}>
              <View style={styles.heroBadge}>
                <View style={styles.heroBadgeDot} />
                <Text style={styles.heroBadgeText}>School Essentials</Text>
              </View>
              <Text style={styles.title}>
                Everything for{'\n'}
                <Text style={styles.titleAccent}>school days</Text>
              </Text>
              <Text style={styles.subtitle}>Uniforms, bags and stationery, delivered.</Text>
              <Pressable
                onPress={goShop}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, pressed && styles.pressed]}
              >
                <Text style={styles.buttonText}>Shop now</Text>
                <ArrowRight size={16} color={GLASS_COLORS.primaryDeep} />
              </Pressable>
            </View>
          </ImageBackground>
        </View>
      </Reveal>

      <Reveal delay={80}>
        <View style={styles.shortcuts}>
          {shortcuts.map(({ id, label, Icon }) => (
            <Pressable
              key={id}
              onPress={() => (id === 'shop' ? goShop() : onSectionPress(id))}
              accessibilityRole="button"
              accessibilityLabel={label}
              style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
            >
              <View style={styles.iconBox}>
                <Icon size={21} color={GLASS_COLORS.primary} strokeWidth={2} />
              </View>
              <Text
                style={styles.shortcutLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Reveal>

      <Reveal delay={120}>
        <View style={styles.trust}>
          <ShieldCheck size={14} color={GLASS_COLORS.primary} />
          <Text style={styles.trustText}>Quality-checked school essentials</Text>
        </View>
      </Reveal>
    </View>
  );
}

export default memo(Hero);

const styles = StyleSheet.create({
  root: {
    backgroundColor: GLASS_COLORS.canvas,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 14,
  },

  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: GLASS_COLORS.surface,
    borderWidth: 1,
    borderColor: GLASS_COLORS.border,
  },
  locationText: { fontSize: 11.5, fontWeight: '600', color: GLASS_COLORS.body, flexShrink: 1 },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: GLASS_COLORS.surface,
    borderWidth: 1,
    borderColor: GLASS_COLORS.borderBlue,
  },
  refreshBtnDisabled: { opacity: 0.7 },
  refreshText: { fontSize: 12, fontWeight: '700', color: GLASS_COLORS.primary },

  bannerFrame: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: GLASS_COLORS.border,
    overflow: 'hidden',
    ...GLASS_SHADOW,
  },
  banner: { minHeight: 204 },
  bannerImage: { borderRadius: 23 },
  overlay: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    padding: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.54)',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    marginBottom: 8,
  },
  heroBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GLASS_COLORS.accent },
  heroBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.3 },
  title: { fontSize: 26, lineHeight: 31, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  titleAccent: { color: GLASS_COLORS.accent },
  subtitle: { marginTop: 4, fontSize: 13, color: 'rgba(255,255,255,0.92)' },
  button: {
    marginTop: 14,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: GLASS_COLORS.surfaceStrong,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  buttonText: { fontSize: 14, fontWeight: '800', color: GLASS_COLORS.primaryDeep },
  pressed: { opacity: 0.84, transform: [{ scale: 0.97 }] },

  shortcuts: { flexDirection: 'row', gap: 6 },
  shortcut: { flex: 1, minWidth: 0, alignItems: 'center', gap: 6 },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GLASS_COLORS.surface,
    borderWidth: 1,
    borderColor: GLASS_COLORS.border,
    ...GLASS_SHADOW,
  },
  shortcutLabel: { fontSize: 11, fontWeight: '700', color: GLASS_COLORS.body },

  trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  trustText: { fontSize: 12, fontWeight: '500', color: GLASS_COLORS.muted },
});