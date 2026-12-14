import {useWindowDimensions} from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isSmallPhone: boolean;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  useNavRail: boolean;
  useTwoPane: boolean;
  useHorizontalCallStage: boolean;
  gridColumns: 1 | 2 | 3;
  contentMaxWidth: number | undefined;
  formMaxWidth: number;
  padding: number;
  cardPadding: number;
  gap: number;
}

export function useResponsive(): ResponsiveMetrics {
  const {width, height} = useWindowDimensions();

  const isSmallPhone = width < 360;
  const isCompact = width < 600;
  const isMedium = width >= 600 && width < 840;
  const isExpanded = width >= 840;

  const useNavRail = width >= 680;
  const useTwoPane = width >= 720;
  const useHorizontalCallStage = (width > height && height < 520) || width >= 720;
  const gridColumns: 1 | 2 | 3 = width >= 1060 ? 3 : width >= 660 ? 2 : 1;

  const contentMaxWidth = width >= 1060 ? 1200 : width >= 660 ? 1040 : undefined;
  const formMaxWidth = useTwoPane ? 1040 : 620;

  const padding = isSmallPhone ? 12 : isCompact ? 16 : isMedium ? 24 : 32;
  const cardPadding = isSmallPhone ? 14 : isCompact ? 16 : 20;
  const gap = isSmallPhone ? 12 : isCompact ? 14 : 18;

  return {
    width,
    height,
    isSmallPhone,
    isCompact,
    isMedium,
    isExpanded,
    useNavRail,
    useTwoPane,
    useHorizontalCallStage,
    gridColumns,
    contentMaxWidth,
    formMaxWidth,
    padding,
    cardPadding,
    gap,
  };
}
