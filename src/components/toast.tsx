import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

type ToastKind = 'success' | 'error' | 'warning' | 'loading' | 'neutral';

type ToastContextValue = {
  showToast: (kind: ToastKind, message: string) => void;
  dismissToast: () => void;
};

type ToastState = {
  kind: ToastKind;
  message: string;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const colors: Record<ToastKind, string> = {
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  loading: '#18181B',
  neutral: '#18181B',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const showToast = useCallback(
    (kind: ToastKind, message: string) => {
      clearTimer();
      setToast({ kind, message });
      if (kind !== 'loading') {
        timer.current = setTimeout(() => setToast(null), 2400);
      }
    },
    [clearTimer]
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View
          pointerEvents="none"
          accessibilityRole="alert"
          style={[styles.toast, { backgroundColor: colors[toast.kind] }]}>
          {toast.kind === 'loading' ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : null}
          <Text style={styles.message}>{toast.message}</Text>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast debe usarse dentro de ToastProvider');
  return context;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 58,
    alignSelf: 'center',
    maxWidth: '88%',
    minHeight: 40,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 1000,
    elevation: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  message: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
