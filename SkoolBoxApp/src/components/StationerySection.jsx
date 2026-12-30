// src/components/StationerySection.jsx
import React, { forwardRef, memo } from 'react';
import { PenLine } from 'lucide-react-native';
import TabbedCategorySection from '@/components/TabbedCategorySection';

const StationerySection = forwardRef(function StationerySection(_, ref) {
  return (
    <TabbedCategorySection
      ref={ref}
      category="stationery"
      title="School Stationery"
      subtitle="Notebooks, pens, geometry boxes and school essentials"
      viewAllLabel="View All Stationery"
      failMessage="Failed to load stationery"
      itemNoun="stationery items"
      EmptyIcon={PenLine}
    />
  );
});

export default memo(StationerySection);
