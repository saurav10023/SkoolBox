// src/components/UniformSection.jsx  (port of Uniform.jsx)
import React, { forwardRef, memo } from 'react';
import { ShoppingBag } from 'lucide-react-native';
import TabbedCategorySection from '@/components/TabbedCategorySection';

const UniformSection = forwardRef(function UniformSection(_, ref) {
  return (
    <TabbedCategorySection
      ref={ref}
      category="uniform"
      title="School Uniforms"
      subtitle="Official uniforms for all classes and seasons"
      viewAllLabel="View All Uniforms"
      failMessage="Failed to load uniforms"
      itemNoun="uniforms"
      EmptyIcon={ShoppingBag}
    />
  );
});

export default memo(UniformSection);
