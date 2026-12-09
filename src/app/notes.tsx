import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { createNote, deleteNote, getNotes, updateNote } from '@/lib/api';
import type { Note } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function NotesScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredNotes = normalizedQuery
    ? notes.filter((note) =>
        `${note.title} ${note.body}`.toLowerCase().includes(normalizedQuery)
      )
    : notes;

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const next = await getNotes(familyId);
        if (!active) return;
        setNotes(next);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las notas.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [familyId]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setPinned(false);
    setTitleError(null);
    setSheetOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setTitle(note.title);
    setBody(note.body);
    setPinned(note.pinned);
    setTitleError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setTitleError('Escribe un título.');
      return;
    }
    if (cleanTitle.length > 120) {
      setTitleError('El título no puede superar 120 caracteres.');
      return;
    }
    if (body.trim().length > 4000) {
      setTitleError('La nota no puede superar 4000 caracteres.');
      return;
    }
    if (!familyId || !user || submitting) return;

    setSubmitting(true);
    setTitleError(null);

    try {
      if (editing) {
        const updated = await updateNote({
          noteId: editing.id,
          title: cleanTitle,
          body,
          pinned,
        });
        setNotes((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => Number(b.pinned) - Number(a.pinned))
        );
      } else {
        const created = await createNote({
          familyId,
          userId: user.id,
          title: cleanTitle,
          body,
          pinned,
        });
        setNotes((current) =>
          [created, ...current].sort((a, b) => Number(b.pinned) - Number(a.pinned))
        );
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setTitleError(saveError instanceof Error ? saveError.message : 'No se pudo guardar la nota.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (note: Note) => {
    Alert.alert('Eliminar nota', `¿Querés eliminar "${note.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = notes;
          setNotes((current) => current.filter((item) => item.id !== note.id));

          try {
            await deleteNote(note.id);
          } catch (deleteError) {
            setNotes(previous);
            setError(
              deleteError instanceof Error ? deleteError.message : 'No se pudo eliminar la nota.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeader
          title="Notas"
          subtitle="Ideas, recordatorios y mensajes de la familia"
          onBack={() => router.back()}
          actionIcon="add"
          actionLabel="Nueva nota"
          onAction={openCreate}
        />

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {!loading && familyId && notes.length > 0 ? (
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar en tus notas"
            placeholderTextColor={Palette.placeholder}
            style={styles.searchInput}
            autoCorrect={false}
          />
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Palette.coralDeep} />
          </View>
        ) : !familyId ? (
          <EmptyState
            icon="people-outline"
            title="Sin familia"
            message="Necesitas pertenecer a una familia para guardar notas."
          />
        ) : notes.length === 0 ? (
          <EmptyState
            icon="document-text-outline"
            title="Aún no hay notas"
            message="Crea una nota para compartir ideas, listas o recordatorios."
            actionLabel="Crear nota"
            onAction={openCreate}
          />
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Sin resultados"
            message="Ninguna nota coincide con tu búsqueda."
          />
        ) : (
          <View style={styles.list}>
            {filteredNotes.map((note) => (
              <Pressable
                key={note.id}
                onPress={() => openEdit(note)}
                style={({ pressed }) => [styles.noteCard, pressed && styles.pressed]}>
                <View style={styles.noteHeader}>
                  {note.pinned ? (
                    <View style={styles.pinBadge}>
                      <Ionicons name="pin" size={12} color={Palette.amber} />
                      <Text style={styles.pinText}>Fijada</Text>
                    </View>
                  ) : (
                    <Text style={styles.date}>{formatDate(note.updated_at)}</Text>
                  )}
                  <Pressable onPress={() => handleDelete(note)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                  </Pressable>
                </View>
                <Text style={styles.noteTitle}>{note.title}</Text>
                {note.body ? (
                  <Text style={styles.noteBody} numberOfLines={4}>
                    {note.body}
                  </Text>
                ) : null}
                {note.pinned ? <Text style={styles.noteDate}>{formatDate(note.updated_at)}</Text> : null}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={sheetOpen}
        title={editing ? 'Editar nota' : 'Nueva nota'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Título"
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setTitleError(null);
          }}
          placeholder="Ej. Ideas para el fin de semana"
          maxLength={120}
          error={titleError}
          autoFocus
        />
        <FormField
          label="Nota"
          value={body}
          onChangeText={setBody}
          placeholder="Escribe los detalles..."
          multiline
          maxLength={4000}
        />
        <Pressable
          onPress={() => setPinned((value) => !value)}
          style={({ pressed }) => [styles.pinToggle, pressed && styles.pressed]}>
          <Ionicons
            name={pinned ? 'pin' : 'pin-outline'}
            size={18}
            color={pinned ? Palette.amber : Palette.textMuted}
          />
          <Text style={styles.pinToggleText}>
            {pinned ? 'Nota fijada arriba' : 'Fijar arriba'}
          </Text>
          <View style={[styles.checkbox, pinned && styles.checkboxActive]}>
            {pinned ? <Ionicons name="checkmark" size={13} color={Palette.white} /> : null}
          </View>
        </Pressable>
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
  searchInput: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    paddingHorizontal: 14,
    fontSize: 14,
    color: Palette.text,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  list: {
    gap: 12,
  },
  noteCard: {
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    padding: 16,
    gap: 8,
    ...cardShadow,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FDF3E1',
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pinText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.amber,
  },
  date: {
    fontSize: 11,
    color: Palette.textMuted,
    textTransform: 'capitalize',
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  noteBody: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textMuted,
  },
  noteDate: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  pressed: {
    opacity: 0.82,
  },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  pinToggleText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: Palette.text,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Palette.amber,
  },
});
