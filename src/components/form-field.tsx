import type { TextInputProps } from 'react-native';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Palette, Radius } from '@/constants/theme';

type FormFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
};

export function FormField({ label, error, hint, style, ...props }: FormFieldProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={Palette.placeholder}
        {...props}
        style={[
          styles.input,
          props.multiline && styles.multiline,
          !!error && styles.inputError,
          style,
        ]}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.text,
  },
  input: {
    minHeight: 46,
    borderRadius: Radius.md,
    backgroundColor: Palette.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Palette.text,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  inputError: {
    backgroundColor: Palette.dangerSoft,
  },
  error: {
    fontSize: 11.5,
    color: Palette.danger,
  },
  hint: {
    fontSize: 11.5,
    color: Palette.textMuted,
  },
});
