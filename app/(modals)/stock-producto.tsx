import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Package, Scale, X } from 'lucide-react-native';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import { useCrearProductoStock } from '../../src/hooks/useStock';
import { TipoMedidaStock, UnidadStock } from '../../src/types/stock';

export default function StockProductoModal() {
  const router = useRouter();
  const { theme } = useTheme();
  const crearMutation = useCrearProductoStock();

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipoMedida, setTipoMedida] = useState<TipoMedidaStock>('PESO');
  const [stockInicialText, setStockInicialText] = useState('');
  const [unidadInicial, setUnidadInicial] = useState<UnidadStock>('kg');
  const [stockMinimoText, setStockMinimoText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectTipo = (t: TipoMedidaStock) => {
    setTipoMedida(t);
    setUnidadInicial(t === 'PESO' ? 'kg' : 'unidad');
  };

  const handleGuardar = () => {
    setErrorMsg('');
    if (!nombre.trim()) {
      setErrorMsg('Ingresá el nombre del producto.');
      return;
    }

    const stockInicial = Number(stockInicialText.replace(',', '.')) || 0;
    const stockMinimo = Number(stockMinimoText.replace(',', '.')) || 0;

    crearMutation.mutate(
      {
        nombre: nombre.trim(),
        categoria: categoria.trim() || 'General',
        tipoMedida,
        stockInicial,
        unidadInicial,
        stockMinimo,
      },
      {
        onSuccess: () => router.back(),
        onError: (err) =>
          setErrorMsg(err instanceof Error ? err.message : String(err)),
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Nuevo Producto
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <X size={20} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          NOMBRE DEL PRODUCTO
        </Text>
        <TextInput
          value={nombre}
          onChangeText={setNombre}
          placeholder="Ej: Semilla de Soja, Bolsas, Urea..."
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          CATEGORÍA (OPCIONAL)
        </Text>
        <TextInput
          value={categoria}
          onChangeText={setCategoria}
          placeholder="Ej: Insumos, Granos, General"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          ¿CÓMO SE MIDE ESTE PRODUCTO?
        </Text>
        <View style={styles.typeRow}>
          <TouchableOpacity
            onPress={() => handleSelectTipo('PESO')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipoMedida === 'PESO' ? theme.primary : theme.surface,
                borderColor:
                  tipoMedida === 'PESO' ? theme.primary : theme.border,
              },
            ]}
          >
            <Scale
              size={18}
              color={tipoMedida === 'PESO' ? '#FFFFFF' : theme.primary}
            />
            <Text
              style={[
                styles.typeBtnText,
                {
                  color: tipoMedida === 'PESO' ? '#FFFFFF' : theme.textPrimary,
                },
              ]}
            >
              Por Peso (kg / g)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleSelectTipo('UNIDAD')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipoMedida === 'UNIDAD' ? theme.primary : theme.surface,
                borderColor:
                  tipoMedida === 'UNIDAD' ? theme.primary : theme.border,
              },
            ]}
          >
            <Package
              size={18}
              color={tipoMedida === 'UNIDAD' ? '#FFFFFF' : theme.primary}
            />
            <Text
              style={[
                styles.typeBtnText,
                {
                  color:
                    tipoMedida === 'UNIDAD' ? '#FFFFFF' : theme.textPrimary,
                },
              ]}
            >
              Por Unidad
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          STOCK INICIAL (OPCIONAL)
        </Text>
        <View style={styles.qtyRow}>
          <TextInput
            value={stockInicialText}
            onChangeText={setStockInicialText}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
          />
          {tipoMedida === 'PESO' ? (
            <View style={styles.unitGroup}>
              {(['kg', 'g'] as UnidadStock[]).map((u) => {
                const active = unidadInicial === u;
                return (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setUnidadInicial(u)}
                    style={[
                      styles.unitBtn,
                      {
                        backgroundColor: active
                          ? theme.primary
                          : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.unitBtnText,
                        { color: active ? '#FFFFFF' : theme.textPrimary },
                      ]}
                    >
                      {u}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View
              style={[
                styles.unitBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[styles.unitBtnText, { color: theme.textSecondary }]}
              >
                unidad
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          ALERTA DE STOCK MÍNIMO EN {tipoMedida === 'PESO' ? 'KG' : 'UNIDADES'}{' '}
          (OPCIONAL)
        </Text>
        <TextInput
          value={stockMinimoText}
          onChangeText={setStockMinimoText}
          keyboardType="decimal-pad"
          placeholder="0 (sin alerta)"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        {errorMsg ? (
          <Text style={[styles.errorText, { color: theme.danger }]}>
            {errorMsg}
          </Text>
        ) : null}

        <TouchableOpacity
          onPress={handleGuardar}
          disabled={crearMutation.isPending}
          style={[
            styles.submitBtn,
            {
              backgroundColor: theme.primary,
              opacity: crearMutation.isPending ? 0.6 : 1,
            },
          ]}
        >
          {crearMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Check size={18} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>Guardar Producto</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '900' },
  closeBtn: { padding: 8, borderRadius: RADIUS.full },
  content: {
    padding: SPACING.lg,
    gap: 12,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginTop: 4 },
  input: {
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  typeBtnText: { fontSize: 14, fontWeight: '800' },
  qtyRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  unitGroup: { flexDirection: 'row', gap: 6 },
  unitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  unitBtnText: { fontSize: 14, fontWeight: '800' },
  errorText: { fontSize: 13, fontWeight: '700' },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    marginTop: 8,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
});
