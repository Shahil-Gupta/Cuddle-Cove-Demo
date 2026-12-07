import { Dimensions, useWindowDimensions, StyleSheet } from 'react-native';
import { useMemo } from 'react';

// Baseline design reference dimensions (Standard Mobile: 375 x 812)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

/**
 * Dynamically scale horizontal dimensions based on current screen width.
 */
export const scale = (size: number): number => {
  const { width } = Dimensions.get('window');
  return Math.round((width / BASE_WIDTH) * size);
};

/**
 * Dynamically scale vertical dimensions based on current screen height.
 */
export const verticalScale = (size: number): number => {
  const { height } = Dimensions.get('window');
  return Math.round((height / BASE_HEIGHT) * size);
};

/**
 * Moderately scale dimensions with a resizing factor.
 * Ideal for font sizes, border radii, and icon sizes.
 */
export const moderateScale = (size: number, factor: number = 0.5): number => {
  return Math.round(size + (scale(size) - size) * factor);
};

/**
 * Moderately scale vertical dimensions.
 */
export const moderateVerticalScale = (size: number, factor: number = 0.5): number => {
  return Math.round(size + (verticalScale(size) - size) * factor);
};

/**
 * React Hook for dynamic responsive sizing in components.
 * Automatically recalculates layout parameters on orientation change or screen resize.
 */
export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();

  const dynamicScale = (size: number): number =>
    Math.round((width / BASE_WIDTH) * size);

  const dynamicVerticalScale = (size: number): number =>
    Math.round((height / BASE_HEIGHT) * size);

  const dynamicModerateScale = (size: number, factor: number = 0.5): number =>
    Math.round(size + (dynamicScale(size) - size) * factor);

  const dynamicModerateVerticalScale = (size: number, factor: number = 0.5): number =>
    Math.round(size + (dynamicVerticalScale(size) - size) * factor);

  const isSmallDevice = width < 360;
  const isTablet = width >= 600;
  const isLandscape = width > height;

  return {
    width,
    height,
    fontScale,
    scale: dynamicScale,
    verticalScale: dynamicVerticalScale,
    moderateScale: dynamicModerateScale,
    moderateVerticalScale: dynamicModerateVerticalScale,
    isSmallDevice,
    isTablet,
    isLandscape,
  };
}

/**
 * React hook to create responsive styles that update dynamically when screen dimensions or orientation change.
 */
export function useResponsiveStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (responsive: ReturnType<typeof useResponsive>) => T
): T {
  const responsive = useResponsive();
  return useMemo(() => StyleSheet.create(factory(responsive)), [responsive.width, responsive.height, responsive.fontScale]);
}

export const getScreenWidth = (): number => Dimensions.get('window').width;
export const getScreenHeight = (): number => Dimensions.get('window').height;

export const SCREEN_WIDTH = Dimensions.get('window').width;
export const SCREEN_HEIGHT = Dimensions.get('window').height;
