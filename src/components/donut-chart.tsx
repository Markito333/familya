import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { HeroIcon, type HeroIconName } from '@/components/hero-icon';

export type DonutSlice = {
  value: number;
  color: string;
  icon?: HeroIconName;
};

type DonutChartProps = {
  data: DonutSlice[];
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
};

const CHIP = 26;
const ICON = 14;

export function DonutChart({
  data,
  size = 224,
  strokeWidth = 26,
  trackColor = '#F1F1EF',
}: DonutChartProps) {
  const slices = data.filter((slice) => slice.value > 0);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = Math.min(strokeWidth * 0.9, 18);

  const lengths = slices.map((slice) => (slice.value / total) * circumference);

  const segments = slices.map((slice, index) => {
    const length = lengths[index] ?? 0;
    const before = lengths.slice(0, index).reduce((sum, value) => sum + value, 0);
    const dash = Math.max(length - gap, 0.5);
    const angle = ((before + length / 2) / circumference) * 2 * Math.PI - Math.PI / 2;

    return {
      color: slice.color,
      icon: slice.icon,
      dash,
      dashOffset: -before,
      showIcon: dash >= CHIP + 6,
      left: size / 2 + Math.cos(angle) * radius - CHIP / 2,
      top: size / 2 + Math.sin(angle) * radius - CHIP / 2,
    };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {segments.map((segment, index) => (
          <Circle
            key={index}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={segment.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={[segment.dash, circumference - segment.dash]}
            strokeDashoffset={segment.dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ))}
      </Svg>
      {segments.map((segment, index) =>
        segment.icon && segment.showIcon ? (
          <View
            key={`icon-${index}`}
            pointerEvents="none"
            style={[styles.chip, { left: segment.left, top: segment.top }]}>
            <View style={styles.chipInner}>
              <HeroIcon name={segment.icon} size={ICON} color="#2B2723" strokeWidth={2.2} />
            </View>
          </View>
        ) : null
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  chipInner: {
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
