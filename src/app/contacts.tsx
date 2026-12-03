import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
import { createContact, deleteContact, getContacts, updateContact } from '@/lib/api';
import type { Contact } from '@/lib/types';
import { isValidEmail, isValidPhone } from '@/lib/validation';
import { useAuth } from '@/providers/auth-provider';

type ContactFormError = Partial<Record<'name' | 'phone' | 'email' | 'relationship' | 'notes', string>>;

const avatarPalettes = [
  { background: Palette.coralSoft, foreground: Palette.coralDeep },
  { background: Palette.sage, foreground: Palette.sageStrong },
  { background: Palette.sky, foreground: Palette.skyStrong },
  { background: Palette.tealSoft, foreground: Palette.tealStrong },
  { background: Palette.mint, foreground: Palette.mintStrong },
  { background: Palette.stone, foreground: Palette.stoneStrong },
  { background: '#FDF0DF', foreground: Palette.amber },
  { background: '#EEEBFA', foreground: Palette.violet },
  { background: '#FCE8F0', foreground: Palette.rose },
];

function avatarPalette(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return avatarPalettes[hash % avatarPalettes.length];
}

export default function ContactsScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<ContactFormError>({});

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const next = await getContacts(familyId);
        if (!active) return;
        setContacts(next);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar los contactos.'
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return contacts;

    return contacts.filter((contact) =>
      [contact.name, contact.phone, contact.email, contact.relationship]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [contacts, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setRelationship('');
    setNotes('');
    setFormError({});
    setSheetOpen(true);
  };

  const openEdit = (contact: Contact) => {
    setEditing(contact);
    setName(contact.name);
    setPhone(contact.phone ?? '');
    setEmail(contact.email ?? '');
    setRelationship(contact.relationship ?? '');
    setNotes(contact.notes ?? '');
    setFormError({});
    setSheetOpen(true);
  };

  const validate = () => {
    const next: ContactFormError = {};
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();

    if (!cleanName) next.name = 'Escribe un nombre.';
    else if (cleanName.length > 100) next.name = 'Máximo 100 caracteres.';

    if (cleanPhone && !isValidPhone(cleanPhone)) {
      next.phone = 'Usa solo números, espacios y los signos + ( ) . -';
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      next.email = 'Escribe un correo válido.';
    }
    if (relationship.trim().length > 60) next.relationship = 'Máximo 60 caracteres.';
    if (notes.trim().length > 1000) next.notes = 'Máximo 1000 caracteres.';

    setFormError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!familyId || !user || submitting || !validate()) return;

    setSubmitting(true);

    try {
      if (editing) {
        const updated = await updateContact({
          contactId: editing.id,
          name,
          phone,
          email,
          relationship,
          notes,
        });
        setContacts((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } else {
        const created = await createContact({
          familyId,
          userId: user.id,
          name,
          phone,
          email,
          relationship,
          notes,
        });
        setContacts((current) =>
          [...current, created].sort((a, b) => a.name.localeCompare(b.name))
        );
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setFormError({
        name: saveError instanceof Error ? saveError.message : 'No se pudo guardar el contacto.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (contact: Contact) => {
    Alert.alert('Eliminar contacto', `¿Querés eliminar a "${contact.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = contacts;
          setContacts((current) => current.filter((item) => item.id !== contact.id));

          try {
            await deleteContact(contact.id);
          } catch (deleteError) {
            setContacts(previous);
            setError(
              deleteError instanceof Error
                ? deleteError.message
                : 'No se pudo eliminar el contacto.'
            );
          }
        },
      },
    ]);
  };

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      setError('No se pudo abrir la aplicación del teléfono.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <PageHeader
          title="Contactos"
          subtitle="Teléfonos y datos importantes de la familia"
          onBack={() => router.back()}
          actionIcon="add"
          actionLabel="Nuevo contacto"
          onAction={openCreate}
        />

        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={Palette.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nombre, teléfono o correo"
            placeholderTextColor={Palette.placeholder}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={Palette.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : !familyId ? (
          <EmptyState
            icon="people-outline"
            title="Sin familia"
            message="Necesitas pertenecer a una familia para guardar contactos."
          />
        ) : contacts.length === 0 ? (
          <EmptyState
            icon="call-outline"
            title="Aún no hay contactos"
            message="Guarda teléfonos de familiares, doctores o servicios importantes."
            actionLabel="Agregar contacto"
            onAction={openCreate}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Sin resultados"
            message="No encontramos contactos con esa búsqueda."
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((contact) => {
              const avatar = avatarPalette(contact.id);

              return (
                <Pressable
                  key={contact.id}
                  onPress={() => openEdit(contact)}
                  style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}>
                  <View style={styles.contactHeader}>
                    <View style={[styles.avatar, { backgroundColor: avatar.background }]}>
                      <Text style={[styles.avatarText, { color: avatar.foreground }]}>
                        {contact.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{contact.name}</Text>
                      <Text style={styles.contactMeta}>
                        {contact.relationship || 'Contacto familiar'}
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDelete(contact)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={15} color={Palette.textMuted} />
                    </Pressable>
                  </View>

                  {contact.phone || contact.email || contact.notes ? (
                    <View style={styles.contactDetails}>
                      {contact.phone ? (
                        <Pressable
                          onPress={() => void openLink(`tel:${contact.phone}`)}
                          style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}>
                          <Ionicons name="call-outline" size={13} color={Palette.mintStrong} />
                          <Text style={styles.detailText}>{contact.phone}</Text>
                        </Pressable>
                      ) : null}
                      {contact.email ? (
                        <Pressable
                          onPress={() => void openLink(`mailto:${contact.email}`)}
                          style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}>
                          <Ionicons name="mail-outline" size={13} color={Palette.skyStrong} />
                          <Text style={styles.detailText}>{contact.email}</Text>
                        </Pressable>
                      ) : null}
                      {contact.notes ? (
                        <View style={styles.detailRow}>
                          <Ionicons
                            name="document-text-outline"
                            size={13}
                            color={Palette.textMuted}
                          />
                          <Text style={styles.detailText} numberOfLines={1}>
                            {contact.notes}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={sheetOpen}
        title={editing ? 'Editar contacto' : 'Nuevo contacto'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Nombre"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFormError((current) => ({ ...current, name: undefined }));
          }}
          placeholder="Ej. Abuela Marta"
          maxLength={100}
          error={formError.name}
          autoFocus
        />
        <FormField
          label="Teléfono (opcional)"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            setFormError((current) => ({ ...current, phone: undefined }));
          }}
          placeholder="+53 5555 5555"
          keyboardType="phone-pad"
          maxLength={30}
          error={formError.phone}
        />
        <FormField
          label="Correo (opcional)"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setFormError((current) => ({ ...current, email: undefined }));
          }}
          placeholder="contacto@correo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={120}
          error={formError.email}
        />
        <FormField
          label="Relación (opcional)"
          value={relationship}
          onChangeText={(value) => {
            setRelationship(value);
            setFormError((current) => ({ ...current, relationship: undefined }));
          }}
          placeholder="Ej. Doctora de la familia"
          maxLength={60}
          error={formError.relationship}
        />
        <FormField
          label="Notas (opcional)"
          value={notes}
          onChangeText={(value) => {
            setNotes(value);
            setFormError((current) => ({ ...current, notes: undefined }));
          }}
          placeholder="Dirección, horario u otra información útil"
          multiline
          maxLength={1000}
          error={formError.notes}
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: Palette.text,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.danger,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  list: {
    gap: 8,
  },
  contactCard: {
    gap: 8,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...cardShadow,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
  },
  contactInfo: {
    flex: 1,
    gap: 1,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },
  contactMeta: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  contactDetails: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 7,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  detailText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: Palette.textMuted,
  },
  pressed: {
    opacity: 0.8,
  },
});
