import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@/components/toast';
import { Fonts, Palette } from '@/constants/theme';
import { dayKey, loadGalleryImages, saveGalleryImages, type GalleryImages } from '@/lib/gallery';

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export default function GalleryScreen() {
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [previewDay, setPreviewDay] = useState<number | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [images, setImages] = useState<GalleryImages>({});
  const [uploading, setUploading] = useState(false);
  const { width } = useWindowDimensions();
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    loadGalleryImages()
      .then((stored) => {
        if (active) setImages(stored);
      })
      .catch(() => {
        if (active) showToast('error', 'No se pudo cargar la galería.');
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);
  const currentDay =
    year === today.getFullYear() && month === today.getMonth() ? today.getDate() : -1;
  const selectedKey = dayKey(year, month, selectedDay);
  const selectedImages = images[selectedKey] ?? [];
  const previewImages = previewDay ? (images[dayKey(year, month, previewDay)] ?? []) : [];
  const monthLabel = `${MONTHS[month]} ${year}`;
  const modalWidth = Math.min(width - 48, 320);
  const modalImageWidth = modalWidth - 28;

  const changeMonth = (offset: number) => {
    const next = new Date(year, month + offset, 1);
    const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    setViewDate(next);
    setSelectedDay((day) => Math.min(day, maxDay));
  };

  const selectDay = (day: number, key: string) => {
    setSelectedDay(day);
    if ((images[key]?.length ?? 0) > 0) {
      setPreviewIndex(0);
      setPreviewDay(day);
    }
  };

  const uploadImage = async () => {
    if (uploading) return;

    setUploading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.35,
        base64: true,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset?.base64) {
        showToast('error', 'No se pudo leer la imagen.');
        return;
      }
      if (asset.base64.length > 2_500_000) {
        showToast('warning', 'La imagen es demasiado grande. Elige una más liviana.');
        return;
      }

      const nextImages = {
        ...images,
        [selectedKey]: [
          ...selectedImages,
          `data:image/jpeg;base64,${asset.base64}`,
        ],
      };
      await saveGalleryImages(nextImages);
      setImages(nextImages);
      showToast('success', `Imagen agregada al día ${selectedDay}.`);
    } catch {
      showToast('error', 'No se pudo subir la imagen.');
    } finally {
      setUploading(false);
    }
  };

  const deletePreviewImage = () => {
    if (previewDay === null) return;

    const dayImages = images[dayKey(year, month, previewDay)] ?? [];
    if (dayImages.length === 0) return;

    Alert.alert('Eliminar imagen', '¿Querés eliminar esta imagen de la galería?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          const key = dayKey(year, month, previewDay);
          const nextDayImages = dayImages.filter((_, index) => index !== previewIndex);
          const nextImages = { ...images };

          if (nextDayImages.length === 0) {
            delete nextImages[key];
          } else {
            nextImages[key] = nextDayImages;
          }

          void saveGalleryImages(nextImages)
            .then(() => {
              setImages(nextImages);
              if (nextDayImages.length === 0) {
                setPreviewDay(null);
              } else {
                setPreviewIndex((index) => Math.min(index, nextDayImages.length - 1));
              }
              showToast('success', 'Imagen eliminada.');
            })
            .catch(() => showToast('error', 'No se pudo eliminar la imagen.'));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={20} color={Palette.text} />
        </Pressable>
        <Text style={styles.title}>Galería</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.monthFilter}>
        <Pressable
          onPress={() => changeMonth(-1)}
          accessibilityRole="button"
          accessibilityLabel="Mes anterior"
          style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}>
          <Ionicons name="chevron-back" size={19} color={Palette.tealStrong} />
        </Pressable>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <Pressable
          onPress={() => changeMonth(1)}
          accessibilityRole="button"
          accessibilityLabel="Mes siguiente"
          style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}>
          <Ionicons name="chevron-forward" size={19} color={Palette.tealStrong} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {days.map((day) => {
            const key = dayKey(year, month, day);
            const isCurrent = day === currentDay;
            const isSelected = day === selectedDay;
            const dayImages = images[key] ?? [];
            const imageUri = dayImages[0];

            return (
              <Pressable
                key={key}
                onPress={() => selectDay(day, key)}
                accessibilityRole="button"
                accessibilityLabel={`Día ${day}`}
                accessibilityHint={dayImages.length > 0 ? 'Abre las imágenes del día' : undefined}
                accessibilityState={{ selected: isSelected }}
                style={styles.dayCell}>
                <View style={styles.thumbnailSlot}>
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.thumbnail} resizeMode="cover" />
                  ) : null}
                </View>
                <View
                  style={[
                    styles.dayDot,
                    isCurrent && styles.currentDot,
                    isSelected && styles.selectedDot,
                    isSelected && !isCurrent && styles.selectedFill,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Día seleccionado: {selectedDay}</Text>
        <Pressable
          onPress={uploadImage}
          disabled={uploading}
          accessibilityRole="button"
          accessibilityLabel="Subir imagen"
          style={({ pressed }) => [
            styles.uploadButton,
            pressed && styles.pressed,
            uploading && styles.disabledButton,
          ]}>
          <Ionicons name="cloud-upload-outline" size={19} color={Palette.white} />
          <Text style={styles.uploadLabel}>{uploading ? 'Subiendo...' : 'Subir'}</Text>
        </Pressable>
      </View>

      <Modal
        visible={previewDay !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewDay(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPreviewDay(null)}>
          <Pressable
            style={[styles.modalCard, { width: modalWidth }]}
            onPress={() => undefined}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {previewDay} de {MONTHS[month]}
                </Text>
                <Text style={styles.modalCount}>
                  {previewImages.length} {previewImages.length === 1 ? 'imagen' : 'imágenes'}
                </Text>
              </View>
              <View style={styles.modalActions}>
                <Pressable
                  onPress={deletePreviewImage}
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar imagen"
                  style={({ pressed }) => [styles.modalClose, pressed && styles.pressed]}>
                  <Ionicons name="trash-outline" size={17} color={Palette.danger} />
                </Pressable>
                <Pressable
                  onPress={() => setPreviewDay(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar"
                  style={({ pressed }) => [styles.modalClose, pressed && styles.pressed]}>
                  <Ionicons name="close" size={18} color={Palette.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onMomentumScrollEnd={(event) => {
                const index = Math.round(event.nativeEvent.contentOffset.x / modalImageWidth);
                setPreviewIndex(Math.min(index, previewImages.length - 1));
              }}
              style={{ width: modalImageWidth }}>
              {previewImages.map((uri, index) => (
                <Image
                  key={`${previewDay}-${index}`}
                  source={{ uri }}
                  style={{ width: modalImageWidth, height: modalImageWidth }}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>

            {previewImages.length > 1 ? (
              <View style={styles.modalDots}>
                {previewImages.map((uri, index) => (
                  <View
                    key={`dot-${previewDay}-${index}`}
                    style={[styles.modalDot, index === previewIndex && styles.modalDotActive]}
                  />
                ))}
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  headerSpacer: {
    width: 38,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    color: Palette.text,
  },
  monthFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 6,
  },
  monthArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    minWidth: 150,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
    textTransform: 'capitalize',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 18,
  },
  dayCell: {
    width: 30,
    alignItems: 'center',
    gap: 6,
  },
  thumbnailSlot: {
    width: 24,
    height: 24,
    borderRadius: 7,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnail: {
    width: 24,
    height: 24,
    borderRadius: 7,
  },
  dayDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CFCBC3',
  },
  currentDot: {
    backgroundColor: Palette.coralDeep,
  },
  selectedDot: {
    borderWidth: 2,
    borderColor: Palette.tealStrong,
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  selectedFill: {
    backgroundColor: Palette.teal,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 8,
  },
  footerText: {
    fontSize: 13,
    color: Palette.textMuted,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: Palette.tealStrong,
    paddingHorizontal: 20,
    paddingVertical: 13,
    shadowColor: Palette.tealStrong,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  uploadLabel: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(43, 39, 35, 0.52)',
  },
  modalCard: {
    borderRadius: 26,
    padding: 14,
    gap: 12,
    backgroundColor: Palette.surface,
    shadowColor: '#2B2723',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  modalTitle: {
    fontFamily: Fonts.serif,
    fontSize: 19,
    fontWeight: '700',
    color: Palette.text,
  },
  modalCount: {
    marginTop: 2,
    fontSize: 12,
    color: Palette.textMuted,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMuted,
  },
  modalDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 2,
  },
  modalDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.border,
  },
  modalDotActive: {
    width: 16,
    backgroundColor: Palette.tealStrong,
  },
});
