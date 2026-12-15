import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, Text } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

export const SkeletonBox: React.FC<{
  width?: number | string;
  height?: number;
  borderRadius?: number;
}> = ({ width = '100%', height = 18, borderRadius = 8 }) => {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 650,
          useNativeDriver: false,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{
        width: width as any,
        height,
        borderRadius,
        backgroundColor: theme.skeletonBase,
        opacity,
      }}
    />
  );
};

export const SkeletonList: React.FC<{ rows?: number }> = ({ rows = 3 }) => {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {Array.from({ length: rows }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.rowCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <SkeletonBox width={38} height={38} borderRadius={11} />
          <View style={{ flex: 1, gap: 6 }}>
            <SkeletonBox width="65%" height={14} />
            <SkeletonBox width="40%" height={11} />
          </View>
          <SkeletonBox width={85} height={16} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonProgressList: React.FC<{ rows?: number }> = ({
  rows = 3,
}) => {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {Array.from({ length: rows }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.progressCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <SkeletonBox width="55%" height={14} />
            <SkeletonBox width={50} height={14} />
          </View>
          <SkeletonBox width="100%" height={8} borderRadius={4} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonPillarsGrid: React.FC = () => {
  const { theme } = useTheme();
  return (
    <View style={styles.grid}>
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.gridItem,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <SkeletonBox width={34} height={34} borderRadius={10} />
          <SkeletonBox width="70%" height={12} />
          <SkeletonBox width="90%" height={18} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonKpiStrip: React.FC<{
  count?: number;
  isDesktop?: boolean;
}> = ({ count = 4, isDesktop = true }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.kpiGrid,
        !isDesktop && { flexDirection: 'column' },
      ]}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.kpiCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.kpiHeader}>
            <SkeletonBox width="52%" height={10} borderRadius={4} />
            <SkeletonBox width={14} height={14} borderRadius={4} />
          </View>
          <SkeletonBox width="45%" height={24} borderRadius={6} />
          <SkeletonBox width="70%" height={11} borderRadius={4} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonTable: React.FC<{
  rows?: number;
  columns?: number;
  isDesktop?: boolean;
}> = ({ rows = 5, columns = 5, isDesktop = true }) => {
  const { theme } = useTheme();
  if (!isDesktop) {
    return <SkeletonList rows={rows} />;
  }
  const widths = ['24%', '12%', '16%', '14%', '16%', '18%'];
  return (
    <View
      style={[
        styles.tableBox,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View
        style={[
          styles.tableHead,
          {
            backgroundColor: theme.surfaceMuted,
            borderBottomColor: theme.border,
          },
        ]}
      >
        {Array.from({ length: columns }).map((_, cIdx) => (
          <SkeletonBox
            key={cIdx}
            width={widths[cIdx % widths.length]}
            height={10}
            borderRadius={4}
          />
        ))}
      </View>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <View
          key={rIdx}
          style={[
            styles.tableRow,
            rIdx < rows - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            },
          ]}
        >
          {Array.from({ length: columns }).map((_, cIdx) => (
            <SkeletonBox
              key={cIdx}
              width={widths[cIdx % widths.length]}
              height={15}
              borderRadius={5}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

export const SkeletonForm: React.FC<{ rows?: number }> = ({ rows = 3 }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.formCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <SkeletonBox width="38%" height={14} borderRadius={5} />
      {Array.from({ length: rows }).map((_, idx) => (
        <View key={idx} style={{ gap: 6 }}>
          <SkeletonBox width="26%" height={11} borderRadius={4} />
          <SkeletonBox width="100%" height={44} borderRadius={6} />
        </View>
      ))}
      <SkeletonBox width="100%" height={46} borderRadius={8} />
    </View>
  );
};

export const HamsterLoader: React.FC<{ message?: string }> = ({
  message = 'Sincronizando libro contable en Google Sheets...',
}) => {
  const { theme } = useTheme();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.overlay}>
      <View
        style={[
          styles.loaderBox,
          { backgroundColor: theme.surface, borderColor: theme.borderStrong },
        ]}
      >
        <View
          style={[
            styles.spinnerBadge,
            { backgroundColor: theme.primarySoft },
          ]}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <RefreshCw size={24} color={theme.primary} />
          </Animated.View>
        </View>
        <Text style={[styles.loaderTitle, { color: theme.textPrimary }]}>
          Procesando operación
        </Text>
        <Text style={[styles.loaderSub, { color: theme.textSecondary }]}>
          {message}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  progressCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridItem: {
    width: '48.5%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tableBox: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  formCard: {
    padding: 18,
    borderRadius: 8,
    borderWidth: 1,
    gap: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(6, 24, 18, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 999,
  },
  loaderBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  spinnerBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  loaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  loaderSub: {
    fontSize: 13,
    textAlign: 'center',
  },
});

