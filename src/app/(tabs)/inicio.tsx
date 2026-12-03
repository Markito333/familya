import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { Palette } from '@/constants/theme';

const logo = require('../../../assets/images/home-icons/logo.png');

type Badge = {
  label: string;
  icons: ImageSourcePropType[];
  route?:
    | '/tasks'
    | '/notes'
    | '/home'
    | '/contacts'
    | '/expenses'
    | '/family'
    | '/gallery'
    | '/shopping'
    | '/recipes'
    | '/health'
    | '/trips'
    | '/settings'
    | '/calendar';
};

const badges: Badge[] = [
  {
    label: 'Tareas',
    icons: [require('../../../assets/images/home-icons/tareas.png')],
    route: '/tasks',
  },
  {
    label: 'Notas',
    icons: [require('../../../assets/images/home-icons/notas.png')],
    route: '/notes',
  },
  {
    label: 'Resumen',
    icons: [require('../../../assets/images/home-icons/resumen.png')],
    route: '/home',
  },
  {
    label: 'Contactos',
    icons: [require('../../../assets/images/home-icons/contactos.png')],
    route: '/contacts',
  },
  {
    label: 'Gastos',
    icons: [require('../../../assets/images/home-icons/gastos.png')],
    route: '/expenses',
  },
  {
    label: 'Familia',
    icons: [require('../../../assets/images/home-icons/familia.png')],
    route: '/family',
  },
  {
    label: 'Galería',
    icons: [require('../../../assets/images/home-icons/galeria.png')],
    route: '/gallery',
  },
  {
    label: 'Compras',
    icons: [require('../../../assets/images/home-icons/compras.png')],
    route: '/shopping',
  },
  {
    label: 'Recetas',
    icons: [require('../../../assets/images/home-icons/recetas.png')],
    route: '/recipes',
  },
  {
    label: 'Salud',
    icons: [require('../../../assets/images/home-icons/salud.png')],
    route: '/health',
  },
  {
    label: 'Viajes',
    icons: [require('../../../assets/images/home-icons/viajes.png')],
    route: '/trips',
  },
  {
    label: 'Ajustes',
    icons: [require('../../../assets/images/home-icons/ajustes.png')],
    route: '/settings',
  },
  {
    label: 'Calendario',
    icons: [require('../../../assets/images/home-icons/calendar.png')],
    route: '/calendar',
  },
];

const RADIUS = 40;

export default function InicioScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View
        style={[styles.notificationButton, { top: insets.top + 8 }]}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Notificaciones, 3 sin leer">
        <Ionicons name="notifications-outline" size={21} color={Palette.text} />
        <View style={styles.notificationDot}>
          <Text style={styles.notificationDotText}>3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.stage}>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet">
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={Palette.sun} stopOpacity={0.5} />
                <Stop offset="45%" stopColor={Palette.amber} stopOpacity={0.22} />
                <Stop offset="100%" stopColor={Palette.canvas} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="spark" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFF8E4" stopOpacity={0.95} />
                <Stop offset="100%" stopColor={Palette.sun} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={180} cy={180} r={180} fill="url(#halo)" />
            <Circle cx={180} cy={180} r={96} fill="url(#spark)" />
          </Svg>

          <Image
            source={logo}
            style={styles.centerLogo}
            resizeMode="contain"
            accessibilityLabel="Familya"
          />

          {badges.map((badge, index) => {
            const angle = -90 + index * (360 / badges.length);
            const radians = (angle * Math.PI) / 180;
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
                <View style={styles.iconHalo}>
                  {badge.icons.map((icon, index) => (
                    <Image
                      key={`${badge.label}-${index}`}
                      source={icon}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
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
  notificationButton: {
    position: 'absolute',
    top: 8,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surface,
  },
  notificationDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E04B4B',
  },
  notificationDotText: {
    color: Palette.white,
    fontSize: 9.5,
    fontWeight: '700',
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  stage: {
    width: '100%',
    maxWidth: 420,
    aspectRatio: 1,
    marginVertical: 10,
  },
  centerLogo: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 126,
    height: 126,
    marginLeft: -63,
    marginTop: -63,
  },
  badge: {
    position: 'absolute',
    width: 58,
    height: 58,
    marginLeft: -29,
    marginTop: -29,
    borderRadius: 29,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconHalo: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIcon: {
    width: 42,
    height: 42,
  },
  badgePressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
});
