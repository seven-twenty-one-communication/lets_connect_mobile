import {useMemo} from 'react';
import {useWindowDimensions} from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isSmallPhone: boolean;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  isTablet: boolean;
  isLandscape: boolean;
  isShortHeight: boolean;
  useNavRail: boolean;
  useSplitView: boolean;
  useTwoPane: boolean;
  useHorizontalCallStage: boolean;
  gridColumns: 1 | 2 | 3;
  horizontalPadding: number;
  cardPadding: number;
  sectionGap: number;
  contentMaxWidth: number;
  formMaxWidth: number;
  isTabletModal: boolean;
  modalMaxWidth: number;
  clampSize: (base: number, min: number, max: number) => number;
}

/**
 * Live responsive layout metrics powered by useWindowDimensions().
 * Automatically adapts to small phones, large phones, foldables, tablets,
 * split-screen multitasking, and portrait/landscape orientation changes.
 */
export function useResponsive(): ResponsiveMetrics {
  const {width, height} = useWindowDimensions();

  return useMemo(() => {
    const shortestSide = Math.min(width, height);
    const isSmallPhone = width < 360;
    const isCompact = width < 600;
    const isMedium = width >= 600 && width < 840;
    const isExpanded = width >= 840;
    const isTablet = width >= 600 && shortestSide >= 500;
    const isLandscape = width > height;
    const isShortHeight = height < 520;

    const useNavRail = width >= 680;
    const useSplitView = width >= 840;
    const useTwoPane = width >= 720;
    const useHorizontalCallStage = (isLandscape && isShortHeight) || width >= 720;

    const gridColumns: 1 | 2 | 3 =
      width >= 1060 ? 3 : width >= 660 ? 2 : 1;

    const horizontalPadding = isSmallPhone
      ? 12
      : isCompact
        ? 16
        : isMedium
          ? 24
          : 32;

    const cardPadding = isSmallPhone ? 14 : isCompact ? 16 : 20;
    const sectionGap = isSmallPhone ? 12 : isCompact ? 14 : 18;

    const contentMaxWidth = width >= 1060 ? 1200 : width >= 660 ? 1040 : width;
    const formMaxWidth = useTwoPane ? 1040 : 620;
    const isTabletModal = width >= 600;
    const modalMaxWidth = Math.min(width - 48, 540);

    const scaleFactor = width / 390;
    const clampSize = (base: number, min: number, max: number) =>
      Math.round(Math.max(min, Math.min(max, base * scaleFactor)));

    return {
      width,
      height,
      isSmallPhone,
      isCompact,
      isMedium,
      isExpanded,
      isTablet,
      isLandscape,
      isShortHeight,
      useNavRail,
      useSplitView,
      useTwoPane,
      useHorizontalCallStage,
      gridColumns,
      horizontalPadding,
      cardPadding,
      sectionGap,
      contentMaxWidth,
      formMaxWidth,
      isTabletModal,
      modalMaxWidth,
      clampSize,
    };
  }, [width, height]);
}
