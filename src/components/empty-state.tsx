import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, Palette, Radius } from '@/constants/theme';

type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon, title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={28} color={Palette.coralDeep} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 8,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    paddingHorizontal: 24,
    paddingVertical: 30,
    ...cardShadow,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 22,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  message: {
    maxWidth: 270,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textMuted,
  },
  action: {
    marginTop: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.coralDeep,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
