// src/components/ProductCard.jsx
import React, { memo, useCallback } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, ShoppingBag } from 'lucide-react-native';
import Pulse from '@/components/Pulse';
import { getMinPrice, getVariantTerm, isProductOutOfStock, isSetProduct } from '@/utils/product';
import { GLASS_COLORS, GLASS_SHADOW } from '@/utils/theme';

function ProductCard({ product, width, showSetBadge = false, FallbackIcon = ShoppingBag }) {
  const navigation = useNavigation();

  const minPrice = getMinPrice(product);
  const outOfStock = isProductOutOfStock(product);
  const isSet = showSetBadge && isSetProduct(product);
  const sizeCount = product.sizes?.length ?? 0;
  const variantTerm = getVariantTerm(product.category);
  const image = product.images?.[0];

  const open = useCallback(
    () => navigation.navigate('ProductDetail', { id: product._id }),
    [navigation, product._id],
  );

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}${outOfStock ? ', out of stock' : ''}`}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <View style={styles.imageWrap}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={styles.fill}
            resizeMode="cover"
            fadeDuration={150}
          />
        ) : (
          <View style={styles.center}>
            <FallbackIcon size={32} color="#93C5FD" />
          </View>
        )}

        {outOfStock && <View style={[styles.fill, styles.dim]} />}

        {(outOfStock || isSet) && (
          <View style={[styles.badge, outOfStock && styles.badgeOut]}>
            <Text style={styles.badgeText}>{outOfStock ? 'Sold out' : 'Set'}</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.meta}>
          {sizeCount > 0 ? `${sizeCount} ${sizeCount > 1 ? variantTerm.lowerPlural : variantTerm.lower}` : ' '}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, outOfStock && styles.priceOut]} numberOfLines={1}>
            {sizeCount > 1 && minPrice !== null && <Text style={styles.from}>From </Text>}
            {minPrice !== null ? `₹${minPrice}` : '—'}
          </Text>
          <View style={[styles.arrow, outOfStock && styles.arrowOut]}>
            <ChevronRight size={16} color={outOfStock ? '#9CA3AF' : '#2563EB'} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default memo(ProductCard);

export const SkeletonCard = memo(({ width }) => (
  <View style={[styles.card, { width }]}>
    <View style={styles.imageWrap}>
      <Pulse style={styles.flex1} />
    </View>
    <View style={styles.info}>
      <View style={[styles.skelLine, styles.skelLineWide]}>
        <Pulse style={styles.flex1} />
      </View>
      <View style={[styles.skelLine, styles.skelLineShort]}>
        <Pulse style={styles.flex1} />
      </View>
    </View>
  </View>
));

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: GLASS_COLORS.border,
    backgroundColor: GLASS_COLORS.surface,
    overflow: 'hidden',
    ...GLASS_SHADOW,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.975 }] },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageWrap: {
    aspectRatio: 1,
    margin: 6,
    borderRadius: 15,
    backgroundColor: '#EEF3FA',
    overflow: 'hidden',
  },
  dim: { backgroundColor: 'rgba(255,255,255,0.58)' },

  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(29, 78, 216, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  badgeOut: { backgroundColor: 'rgba(15, 23, 42, 0.85)' },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },

  info: { paddingHorizontal: 10, paddingBottom: 11, paddingTop: 4 },
  name: {
    minHeight: 36,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: GLASS_COLORS.text,
  },
  meta: { marginTop: 2, fontSize: 11, fontWeight: '500', color: GLASS_COLORS.muted },
  priceRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  price: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: '800',
    color: GLASS_COLORS.primaryDeep,
    letterSpacing: -0.3,
  },
  priceOut: { color: GLASS_COLORS.faint },
  from: { fontSize: 11, fontWeight: '500', color: GLASS_COLORS.muted },
  arrow: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GLASS_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: GLASS_COLORS.borderBlue,
  },
  arrowOut: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  skelLine: { height: 12, borderRadius: 999, overflow: 'hidden', marginVertical: 4 },
  skelLineWide: { width: '80%' },
  skelLineShort: { width: '40%' },
});
