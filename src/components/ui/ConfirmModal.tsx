import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, AlertTriangle, X } from 'lucide-react-native';
import { RADIUS } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  tone?: 'danger' | 'primary';
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  /** Si se omite onConfirm, funciona como alerta informativa de un solo botón. */
  onConfirm?: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  title,
  message,
  tone = 'primary',
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { theme } = useTheme();
  const isDanger = tone === 'danger';
  const accent = isDanger ? theme.danger : theme.primary;
  const accentBg = isDanger ? theme.dangerSoft : theme.primarySoft;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (!loading) onCancel();
        }}
      >
        <Pressable
          style={[
            styles.dialog,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderStrong,
            },
          ]}
          onPress={(e) => e.stopPropagation?.()}
        >
          <View style={styles.header}>
            <View style={[styles.iconBox, { backgroundColor: accentBg }]}>
              {isDanger ? (
                <AlertTriangle size={18} color={accent} />
              ) : (
                <AlertCircle size={18} color={accent} />
              )}
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {title}
            </Text>
            <TouchableOpacity
              disabled={loading}
              onPress={onCancel}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar"
            >
              <X size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.message, { color: theme.textSecondary }]}>
            {message}
          </Text>

          <View style={styles.footer}>
            {onConfirm ? (
              <>
                <TouchableOpacity
                  disabled={loading}
                  onPress={onCancel}
                  activeOpacity={0.8}
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.borderStrong,
                      opacity: loading ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[styles.cancelText, { color: theme.textPrimary }]}
                  >
                    {cancelLabel}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={loading}
                  onPress={onConfirm}
                  activeOpacity={0.85}
                  style={[
                    styles.confirmBtn,
                    {
                      backgroundColor: accent,
                      opacity: loading ? 0.75 : 1,
                    },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.confirmText}>{confirmLabel}</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={onCancel}
                activeOpacity={0.85}
                style={[styles.confirmBtn, { backgroundColor: accent }]}
              >
                <Text style={styles.confirmText}>Entendido</Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 10,
    borderWidth: 1,
    padding: 20,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    height: 38,
    minWidth: 96,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
