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
import { createRecipe, deleteRecipe, getRecipes, updateRecipe } from '@/lib/api';
import type { Recipe } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

type RecipeErrors = Partial<
  Record<'title' | 'ingredients' | 'steps' | 'servings' | 'prep', string>
>;

export default function RecipesScreen() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(!!familyId);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [servings, setServings] = useState('1');
  const [prepMinutes, setPrepMinutes] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<RecipeErrors>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRecipes = normalizedQuery
    ? recipes.filter((recipe) =>
        `${recipe.title} ${recipe.description ?? ''} ${recipe.ingredients}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
    : recipes;

  useEffect(() => {
    if (!familyId) return;

    let active = true;

    (async () => {
      try {
        const next = await getRecipes(familyId);
        if (!active) return;
        setRecipes(next);
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'No se pudieron cargar las recetas.'
        );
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
    setDescription('');
    setIngredients('');
    setSteps('');
    setServings('1');
    setPrepMinutes('0');
    setFormError({});
    setSheetOpen(true);
  };

  const openEdit = (recipe: Recipe) => {
    setEditing(recipe);
    setTitle(recipe.title);
    setDescription(recipe.description ?? '');
    setIngredients(recipe.ingredients);
    setSteps(recipe.steps);
    setServings(String(recipe.servings));
    setPrepMinutes(String(recipe.prep_minutes));
    setFormError({});
    setSheetOpen(true);
  };

  const validate = () => {
    const next: RecipeErrors = {};
    const cleanTitle = title.trim();
    const cleanIngredients = ingredients.trim();
    const cleanSteps = steps.trim();
    const parsedServings = Number(servings);
    const parsedPrep = Number(prepMinutes);

    if (!cleanTitle) next.title = 'Escribe un nombre.';
    else if (cleanTitle.length > 120) next.title = 'Máximo 120 caracteres.';

    if (!cleanIngredients) next.ingredients = 'Agrega al menos un ingrediente.';
    else if (cleanIngredients.length > 4000) next.ingredients = 'Máximo 4000 caracteres.';

    if (!cleanSteps) next.steps = 'Escribe los pasos de la receta.';
    else if (cleanSteps.length > 8000) next.steps = 'Máximo 8000 caracteres.';

    if (!Number.isInteger(parsedServings) || parsedServings < 1 || parsedServings > 99) {
      next.servings = 'Usa un número entre 1 y 99.';
    }
    if (!Number.isInteger(parsedPrep) || parsedPrep < 0 || parsedPrep > 1440) {
      next.prep = 'Usa minutos entre 0 y 1440.';
    }
    if (description.trim().length > 500) next.title = 'La descripción supera 500 caracteres.';

    setFormError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!familyId || !user || submitting || !validate()) return;

    setSubmitting(true);

    try {
      if (editing) {
        const updated = await updateRecipe({
          recipeId: editing.id,
          title,
          description,
          ingredients,
          steps,
          servings: Number(servings),
          prepMinutes: Number(prepMinutes),
        });
        setRecipes((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.title.localeCompare(b.title))
        );
      } else {
        const created = await createRecipe({
          familyId,
          userId: user.id,
          title,
          description,
          ingredients,
          steps,
          servings: Number(servings),
          prepMinutes: Number(prepMinutes),
        });
        setRecipes((current) =>
          [...current, created].sort((a, b) => a.title.localeCompare(b.title))
        );
      }
      setSheetOpen(false);
      setError(null);
    } catch (saveError) {
      setFormError({
        title: saveError instanceof Error ? saveError.message : 'No se pudo guardar la receta.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (recipe: Recipe) => {
    Alert.alert('Eliminar receta', `¿Querés eliminar "${recipe.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const previous = recipes;
          setRecipes((current) => current.filter((item) => item.id !== recipe.id));

          try {
            await deleteRecipe(recipe.id);
          } catch (deleteError) {
            setRecipes(previous);
            setError(
              deleteError instanceof Error
                ? deleteError.message
                : 'No se pudo eliminar la receta.'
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
          title="Recetas"
          subtitle="Comidas favoritas de la familia"
          onBack={() => router.back()}
          actionIcon="add"
          actionLabel="Nueva receta"
          onAction={openCreate}
        />

        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={15} color={Palette.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {!loading && familyId && recipes.length > 0 ? (
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por nombre o ingrediente"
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
            message="Necesitas pertenecer a una familia para guardar recetas."
          />
        ) : recipes.length === 0 ? (
          <EmptyState
            icon="restaurant-outline"
            title="Aún no hay recetas"
            message="Guarda las recetas que más disfruta tu familia."
            actionLabel="Crear receta"
            onAction={openCreate}
          />
        ) : filteredRecipes.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Sin resultados"
            message="Ninguna receta coincide con tu búsqueda."
          />
        ) : (
          <View style={styles.list}>
            {filteredRecipes.map((recipe) => {
              const expanded = expandedId === recipe.id;

              return (
                <Pressable
                  key={recipe.id}
                  onPress={() => setExpandedId(expanded ? null : recipe.id)}
                  style={({ pressed }) => [styles.recipeCard, pressed && styles.pressed]}>
                  <View style={styles.recipeHeader}>
                    <View style={styles.recipeIcon}>
                      <Ionicons name="restaurant" size={20} color={Palette.coralDeep} />
                    </View>
                    <View style={styles.recipeTitleBlock}>
                      <Text style={styles.recipeTitle}>{recipe.title}</Text>
                      <Text style={styles.recipeMeta}>
                        {recipe.servings} {recipe.servings === 1 ? 'porción' : 'porciones'} ·{' '}
                        {recipe.prep_minutes} min
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDelete(recipe)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={Palette.textMuted} />
                    </Pressable>
                  </View>

                  {recipe.description ? (
                    <Text style={styles.recipeDescription}>{recipe.description}</Text>
                  ) : null}

                  {expanded ? (
                    <View style={styles.details}>
                      <Text style={styles.detailLabel}>Ingredientes</Text>
                      <Text style={styles.detailText}>{recipe.ingredients}</Text>
                      <Text style={styles.detailLabel}>Pasos</Text>
                      <Text style={styles.detailText}>{recipe.steps}</Text>
                      <Pressable
                        onPress={() => openEdit(recipe)}
                        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                        <Ionicons name="create-outline" size={16} color={Palette.coralDeep} />
                        <Text style={styles.editText}>Editar receta</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Text style={styles.ingredientsPreview} numberOfLines={2}>
                      {recipe.ingredients}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FormSheet
        visible={sheetOpen}
        title={editing ? 'Editar receta' : 'Nueva receta'}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}>
        <FormField
          label="Nombre"
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setFormError((current) => ({ ...current, title: undefined }));
          }}
          placeholder="Ej. Arroz con pollo"
          maxLength={120}
          error={formError.title}
          autoFocus
        />
        <FormField
          label="Descripción (opcional)"
          value={description}
          onChangeText={setDescription}
          placeholder="Una nota breve sobre la receta"
          maxLength={500}
        />
        <View style={styles.inlineRow}>
          <View style={styles.inlineField}>
            <FormField
              label="Porciones"
              value={servings}
              onChangeText={(value) => {
                setServings(value);
                setFormError((current) => ({ ...current, servings: undefined }));
              }}
              placeholder="1"
              keyboardType="number-pad"
              maxLength={2}
              error={formError.servings}
            />
          </View>
          <View style={styles.inlineField}>
            <FormField
              label="Minutos"
              value={prepMinutes}
              onChangeText={(value) => {
                setPrepMinutes(value);
                setFormError((current) => ({ ...current, prep: undefined }));
              }}
              placeholder="0"
              keyboardType="number-pad"
              maxLength={4}
              error={formError.prep}
            />
          </View>
        </View>
        <FormField
          label="Ingredientes"
          value={ingredients}
          onChangeText={(value) => {
            setIngredients(value);
            setFormError((current) => ({ ...current, ingredients: undefined }));
          }}
          placeholder="Escribe un ingrediente por línea"
          multiline
          maxLength={4000}
          error={formError.ingredients}
        />
        <FormField
          label="Pasos"
          value={steps}
          onChangeText={(value) => {
            setSteps(value);
            setFormError((current) => ({ ...current, steps: undefined }));
          }}
          placeholder="Describe la preparación paso a paso"
          multiline
          maxLength={8000}
          error={formError.steps}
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
  recipeCard: {
    gap: 10,
    borderRadius: Radius.lg,
    backgroundColor: Palette.surface,
    padding: 16,
    ...cardShadow,
  },
  recipeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recipeIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: Palette.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipeTitleBlock: {
    flex: 1,
    gap: 2,
  },
  recipeTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Palette.text,
  },
  recipeMeta: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
  recipeDescription: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textMuted,
  },
  ingredientsPreview: {
    fontSize: 12,
    lineHeight: 17,
    color: Palette.textMuted,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 9,
  },
  details: {
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 11,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: Palette.textMuted,
    textTransform: 'uppercase',
  },
  detailText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: Palette.text,
  },
  editButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.coralSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  editText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.coralDeep,
  },
  pressed: {
    opacity: 0.82,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inlineField: {
    flex: 1,
  },
});
