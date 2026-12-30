import { useEffect, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
  type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native';
import { Check, X } from 'lucide-react-native';

export function DialogButton({ label, onPress, children, style, disabled = false, state, role = 'button' }:
  PropsWithChildren<{ label: string; onPress: () => void; style?: StyleProp<ViewStyle>;
    disabled?: boolean; state?: AccessibilityState; role?: 'button' | 'radio' }>) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label}
      accessibilityState={{ ...state, disabled }} disabled={disabled} onPress={onPress}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.button, style, focused && styles.focused,
        disabled && styles.disabled, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function AppDialog({ title, description, onClose, children, icon }:
  PropsWithChildren<{ title: string; description: string; onClose: () => void; icon?: ReactNode }>) {
  const tablet = useWindowDimensions().width >= 600;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView key={title} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalScroll}>
          <View accessibilityViewIsModal style={[styles.dialog, tablet && styles.dialogTablet]}>
            {icon}
            <Text accessibilityRole="header" style={[styles.title, tablet && styles.titleTablet]}>{title}</Text>
            <Text style={[styles.description, tablet && styles.descriptionTablet]}>{description}</Text>
            {children}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export function DialogActions({ onCancel, onConfirm, confirmLabel, disabled = false, busy = false, destructive = false }:
  { onCancel: () => void; onConfirm: () => void; confirmLabel: string; disabled?: boolean; busy?: boolean;
    destructive?: boolean }) {
  const cancel = (
    <DialogButton label="Batal" onPress={onCancel} disabled={busy} style={[styles.action, styles.cancel]}>
      <X size={30} color="#111827" strokeWidth={3} accessible={false} />
    </DialogButton>
  );
  const confirm = (
    <DialogButton label={confirmLabel} onPress={onConfirm} disabled={disabled || busy} state={{ busy }}
      style={[styles.action, styles.confirm]}>
      <Check size={30} color="#111827" strokeWidth={3} accessible={false} />
    </DialogButton>
  );
  // Element order, not row-reverse, so TalkBack reads the buttons as they appear.
  return (
    <View style={styles.actions}>
      {destructive ? <>{confirm}{cancel}</> : <>{cancel}{confirm}</>}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 44, minHeight: 44, borderRadius: 8, borderWidth: 2,
    borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  focused: { borderColor: '#111827' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.9 },
  overlay: { flex: 1, backgroundColor: 'rgba(17,24,39,0.3)' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 480, padding: 20, gap: 16,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 16 },
  title: { color: '#111827', fontSize: 23, fontWeight: '700', textAlign: 'center' },
  dialogTablet: { maxWidth: 600, padding: 24 },
  titleTablet: { fontSize: 28 },
  descriptionTablet: { fontSize: 18, lineHeight: 26 },
  description: { color: '#4B5563', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  action: { flex: 1, minHeight: 60 },
  cancel: { backgroundColor: '#F3F4F6', borderColor: '#525252' },
  confirm: { backgroundColor: '#BDBDBD', borderColor: '#525252' },
});
