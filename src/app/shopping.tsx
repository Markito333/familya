import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { FormSheet } from '@/components/form-sheet';
import { PageHeader } from '@/components/page-header';
import { cardShadow, Palette, Radius } from '@/constants/theme';
import {
  clearCheckedShoppingItems,
  createShoppingItem,
  deleteShoppingItem,
  getShoppingItems,
  updateShoppingItem,
} from '@/lib/api';
import type { ShoppingItem } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function ShoppingScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<ShoppingItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editQuantity, setEditQuantity] = useState('1');
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const next = await getShoppingItems(familyId);
        if (!active) return;
        setItems(next);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudo cargar la lista de compras.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId]);

  const pending = useMemo(() => items.filter((item) => !item.checked), [items]);
  const checked = useMemo(() => items.filter((item) => item.checked), [items]);

  const handleAdd = async () => {
    const cleanName = name.trim();
    const cleanQuantity = quantity.trim() || '1';

    if (!cleanName || cleanName.length > 120 || cleanQuantity.length > 20) {
      setError('Escribe un producto de hasta 120 caracteres y una cantidad válida.');
      return;
    }
    if (!familyId || !user || submitting) return;

    setSubmitting(true);

    try {
      const created = await createShoppingItem({
        familyId,
        userId: user.id,
        name: cleanName,
        quantity: cleanQuantity,
      });
      setItems((current) => [created, ...current]);
      setName('');
      setQuantity('1');
      setError(null);
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'No se pudo agregar el producto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item: ShoppingItem) => {
    const nextChecked = !item.checked;
    const previous = items;

    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, checked: nextChecked } : entry
      )
    );

    try {
      await updateShoppingItem({ itemId: item.id, checked: nextChecked });
    } catch (toggleError) {
      setItems(previous);
      setError(
        toggleError instanceof Error ? toggleError.message : 'No se pudo actualizar el producto.'
      );
    }
  };

  const openEdit = (item: ShoppingItem) => {
    setEditing(item);
    setEditName(item.name);
    setEditQuantity(item.quantity);
    setEditError(null);
  };

  const handleEdit = async () => {
    if (!editing || submitting) return;

    const cleanName = editName.trim();
    const cleanQuantity = editQuantity.trim() || '1';

    if (!cleanName) {
      setEditError('Escribe el nombre del producto.');
      return;
    }
    if (cleanName.length > 120) {
      setEditError('Máximo 120 caracteres.');
      return;
    }
    if (cleanQuantity.length > 20) {
      setEditError('La cantidad es demasiado larga.');
      return;
    }

    setSubmitting(true);

    try {
      const updated = await updateShoppingItem({
        itemId: editing.id,
        name: cleanName,
        quantity: cleanQuantity,
      });
      setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setEditing(null);
      setError(null);
    } catch (saveError) {
      setEditError(
        saveError instanceof Error ? saveError.message : 'No se pudo guardar el producto.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (item: ShoppingItem) => {
    Alert.alert('Eliminar producto', `¿Querés eliminar "${item.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = items;
          setItems((current) => current.filter((entry) => entry.id !== item.id));

          try {
            await deleteShoppingItem(item.id);
          } catch (deleteError) {
            setItems(previous);
            setError(
              deleteError instanceof Error
                ? deleteError.message
                : 'No se pudo eliminar el producto.'
            );
          }
        },
      },
    ]);
  };

  const handleClearChecked = () => {
    if (!familyId || checked.length === 0) return;

    Alert.alert('Limpiar comprados', `Se eliminarán ${checked.length} productos marcados.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Limpiar',
        style: 'destructive',
        onPress: async () => {
          const previous = items;
          setItems((current) => current.filter((item) => !item.checked));

          try {
            await clearCheckedShoppingItems(familyId);
          } catch (clearError) {
            setItems(previous);
            setError(
              clearError instanceof Error ? clearError.message : 'No se pudo limpiar la lista.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <PageHeader
          title="Compras"
          subtitle="Lista compartida del hogar"
          onBack={() => router.back()}
        />

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{pending.length}</Text>
            <Text style={styles.statLabel}>Por comprar</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{checked.length}</Text>
            <Text style={styles.statLabel}>Comprados</Text>
          </View>
        </View>

        <View style={styles.addCard}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Agregar producto"
            placeholderTextColor={Palette.placeholder}
            style={styles.addInput}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
            editable={!!familyId && !submitting}
          />
          <TextInput
            value={quantity}
            onChangeText={setQuantity}
            placeholder="Cant."
            placeholderTextColor={Palette.placeholder}
            style={styles.qtyInput}
            maxLength={20}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
            editable={!!familyId && !submitting}
          />
          <Pressable
            onPress={handleAdd}
            disabled={!name.trim() || submitting || !familyId}
            style={({ pressed }) => [
              styles.addButton,
              (!name.trim() || submitting || !familyId) && styles.disabled,
              pressed && styles.pressed,
            ]}>
            {submitting ? (
              <ActivityIndicator size="small" color={Palette.white} />
            ) : (
              <Ionicons name="add" size={22} color={Palette.white} />
            )}
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Productos</Text>
          {checked.length > 0 ? (
            <Pressable onPress={handleClearChecked} hitSlop={6}>
              <Text style={styles.clearText}>Limpiar comprados</Text>
            </Pressable>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : !familyId ? (
          <EmptyState
            icon="people-outline"
            title="Sin familia"
            message="Necesitas pertenecer a una familia para usar la lista de compras."
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon="cart-outline"
            title="Lista vacía"
            message="Agrega el primer producto para organizar las compras del hogar."
          />
        ) : (
          <View style={styles.listCard}>
            {items.map((item, index) => (
              <View key={item.id} style={[styles.itemRow, index > 0 && styles.rowBorder]}>
                <Pressable
                  onPress={() => handleToggle(item)}
                  hitSlop={6}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.checked }}>
                  <Ionicons
                    name={item.checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={item.checked ? Palette.mintStrong : Palette.textMuted}
                  />
                </Pressable>
                <Pressable style={styles.itemText} onPress={() => openEdit(item)}>
                  <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemMeta}>Cantidad: {item.quantity}</Text>
                </Pressable>
                <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={!!editing}
        title="Editar producto"
        onClose={() => setEditing(null)}
        onSubmit={handleEdit}
        submitting={submitting}
        submitDisabled={!editName.trim()}>
        <FormField
          label="Producto"
          value={editName}
          onChangeText={(value) => {
            setEditName(value);
            setEditError(null);
          }}
          placeholder="Nombre del producto"
          maxLength={120}
          error={editError}
          autoFocus
        />
        <FormField
          label="Cantidad"
          value={editQuantity}
          onChangeText={setEditQuantity}
          placeholder="Ej. 2 kg, 1 docena"
          maxLength={20}
        />
      </FormSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 36,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    padding: 13,
    gap: 2,
    ...cardShadow,
  },
  statValue: {
    fontSize: 21,
    fontWeight: '700',
    color: Palette.text,
  },
  statLabel: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    borderRadius: Radius.md,
    padding: 8,
    paddingLeft: 14,
    ...cardShadow,
  },
  addInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
    color: Palette.text,
  },
  qtyInput: {
    width: 58,
    height: 40,
    borderRadius: 9,
    backgroundColor: Palette.surfaceMuted,
    paddingHorizontal: 8,
    fontSize: 12.5,
    color: Palette.text,
    textAlign: 'center',
  },
  addButton: {
    width: 44,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Palette.coralDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.danger,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  listCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: 16,
    ...cardShadow,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14.5,
    fontWeight: '500',
    color: Palette.text,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  itemMeta: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
});
