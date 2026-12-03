import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Radius } from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actionIcon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
};

export function PageHeader({
  title,
  subtitle,
  onBack,
  actionIcon,
  actionLabel,
  onAction,
}: PageHeaderProps) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <Ionicons name="chevron-back" size={22} color={Palette.text} />
        </Pressable>
      ) : null}
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {actionIcon && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
          <Ionicons name={actionIcon} size={20} color={Palette.white} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: Palette.text,
  },
  subtitle: {
    fontSize: 12.5,
    color: Palette.textMuted,
  },
  actionButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Palette.coralDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
