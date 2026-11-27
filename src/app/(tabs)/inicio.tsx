import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { Fonts, Palette } from '@/constants/theme';

type Badge = {
  label: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  color: string;
  angle: number;
  route?: '/tasks' | '/expenses' | '/family' | '/settings';
};

const badges: Badge[] = [
  { label: 'Tareas', icon: 'check-circle', color: Palette.mintBright, angle: -90, route: '/tasks' },
  { label: 'Gastos', icon: 'account-balance-wallet', color: Palette.sun, angle: -50, route: '/expenses' },
  { label: 'Familia', icon: 'people', color: Palette.coralBright, angle: -10, route: '/family' },
  { label: 'Calendario', icon: 'calendar-today', color: Palette.skyBright, angle: 30 },
  { label: 'Compras', icon: 'shopping-cart', color: Palette.rose, angle: 70 },
  { label: 'Recetas', icon: 'restaurant', color: Palette.amber, angle: 110 },
  { label: 'Salud', icon: 'favorite', color: Palette.rose, angle: 150 },
  { label: 'Viajes', icon: 'flight', color: Palette.violet, angle: 190 },
  { label: 'Ajustes', icon: 'settings', color: Palette.tealBright, angle: 230, route: '/settings' },
];

const RADIUS = 38;

export default function InicioScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Familya</Text>
          <View style={styles.titleRule} />
        </View>

        <View style={styles.stage}>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet">
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={Palette.tealSoft} stopOpacity={0.95} />
                <Stop offset="45%" stopColor={Palette.teal} stopOpacity={0.65} />
                <Stop offset="100%" stopColor={Palette.sky} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="spark" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.9} />
                <Stop offset="100%" stopColor={Palette.tealSoft} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={180} cy={180} r={180} fill="url(#halo)" />
            <Circle cx={180} cy={180} r={96} fill="url(#spark)" />
          </Svg>

          <View style={styles.core}>
            <Ionicons name="people" size={32} color={Palette.tealStrong} />
          </View>

          {badges.map((badge) => {
            const radians = (badge.angle * Math.PI) / 180;
            const position = {
              left: `${50 + RADIUS * Math.cos(radians)}%`,
              top: `${50 + RADIUS * Math.sin(radians)}%`,
            };

            return (
              <Pressable
                key={badge.label}
                onPress={() => {
                  if (badge.route) router.push(badge.route);
                }}
                accessibilityRole="button"
                accessibilityLabel={badge.label}
                accessibilityHint={badge.route ? undefined : 'Próximamente'}
                style={({ pressed }) => [styles.badge, position, pressed && styles.badgePressed]}>
                <View style={[styles.iconHalo, { backgroundColor: `${badge.color}1A` }]}>
                  <MaterialIcons name={badge.icon} size={20} color={badge.color} style={styles.badgeIcon} />
                </View>
                <Text style={styles.badgeLabel}>{badge.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.footerRow}>
          <Ionicons name="sparkles-outline" size={13} color={Palette.tealStrong} />
          <Text style={styles.footerText}>Más opciones muy pronto</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  header: {
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 46,
    fontWeight: '800',
    letterSpacing: -1.6,
    color: Palette.text,
    textAlign: 'center',
  },
  titleRule: {
    width: 34,
    height: 3,
    borderRadius: 2,
    backgroundColor: Palette.teal,
  },
  stage: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 1,
    marginTop: 10,
    marginBottom: 14,
  },
  core: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 92,
    height: 92,
    marginLeft: -46,
    marginTop: -46,
    borderRadius: 46,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.tealStrong,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  badge: {
    position: 'absolute',
    width: 62,
    height: 62,
    marginLeft: -31,
    marginTop: -31,
    borderRadius: 31,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    shadowColor: Palette.tealStrong,
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  iconHalo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIcon: {
    textShadowColor: 'rgba(47, 140, 134, 0.18)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  badgePressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
  badgeLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: Palette.textMuted,
  },
});
