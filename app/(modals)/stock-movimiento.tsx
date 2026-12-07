import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  X,
} from 'lucide-react-native';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import {
  useRegistrarMovimientoStock,
  useStockDashboard,
} from '../../src/hooks/useStock';
import {
  MovimientoStock,
  TipoMovimientoStock,
  UnidadStock,
} from '../../src/types/stock';
import {
  applyStockDelta,
  formatMovementQuantity,
  formatStockQuantity,
  getAllowedUnits,
} from '../../src/utils/stock';

const QUICK_WEIGHT_PRESETS: {
  label: string;
  cantidad: number;
  unidad: UnidadStock;
}[] = [
  { label: '200 g', cantidad: 200, unidad: 'g' },
  { label: '500 g', cantidad: 500, unidad: 'g' },
  { label: '1 kg', cantidad: 1, unidad: 'kg' },
  { label: '5 kg', cantidad: 5, unidad: 'kg' },
  { label: '10 kg', cantidad: 10, unidad: 'kg' },
];

const QUICK_UNIT_PRESETS: number[] = [1, 2, 5, 10, 20];

export default function StockMovimientoModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    productoId?: string;
    tipo?: string;
  }>();
  const { theme } = useTheme();
  const { data } = useStockDashboard();
  const registrarMutation = useRegistrarMovimientoStock();

  const productos = data?.productos || [];

  const [tipo, setTipo] = useState<TipoMovimientoStock>(
    params.tipo === 'SALIDA' ? 'SALIDA' : 'ENTRADA'
  );
  const [productoId, setProductoId] = useState<string>(
    params.productoId || productos[0]?.id || ''
  );
  const [cantidadText, setCantidadText] = useState('');
  const [unidad, setUnidad] = useState<UnidadStock>('kg');
  const [nota, setNota] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmado, setConfirmado] = useState<MovimientoStock | null>(null);

  useEffect(() => {
    if (!productoId && productos.length > 0) {
      setProductoId(productos[0].id);
    }
  }, [productos, productoId]);

  const productoSeleccionado = useMemo(
    () => productos.find((p) => p.id === productoId),
    [productos, productoId]
  );

  useEffect(() => {
    if (!productoSeleccionado) return;
    if (productoSeleccionado.tipoMedida === 'UNIDAD') {
      setUnidad('unidad');
    } else if (unidad === 'unidad') {
      setUnidad('kg');
    }
  }, [productoSeleccionado]);

  const cantidadNum = Number(cantidadText.replace(',', '.')) || 0;

  const stockPreview = useMemo(() => {
    if (!productoSeleccionado || cantidadNum <= 0) return null;
    return applyStockDelta(
      productoSeleccionado.stockActual,
      cantidadNum,
      unidad,
      productoSeleccionado.tipoMedida,
      tipo
    );
  }, [productoSeleccionado, cantidadNum, unidad, tipo]);

  const stockInsuficiente = stockPreview !== null && stockPreview < 0;

  const handleGuardar = () => {
    setErrorMsg('');
    if (!productoSeleccionado) {
      setErrorMsg('Seleccioná un producto.');
      return;
    }
    if (cantidadNum <= 0) {
      setErrorMsg('Ingresá una cantidad mayor a cero.');
      return;
    }
    if (stockInsuficiente) {
      setErrorMsg('No hay stock suficiente para esta salida.');
      return;
    }

    registrarMutation.mutate(
      {
        productoId: productoSeleccionado.id,
        tipo,
        cantidad: cantidadNum,
        unidad,
        nota: nota.trim() || undefined,
      },
      {
        onSuccess: (mov) => {
          setConfirmado(mov);
        },
        onError: (err) => {
          setErrorMsg(err instanceof Error ? err.message : String(err));
        },
      }
    );
  };

  const allowedUnits = productoSeleccionado
    ? getAllowedUnits(productoSeleccionado.tipoMedida)
    : (['unidad'] as UnidadStock[]);

  if (confirmado) {
    const esEntrada = confirmado.tipo === 'ENTRADA';
    const tipoMedida =
      productoSeleccionado?.tipoMedida ||
      (confirmado.unidad === 'unidad' ? 'UNIDAD' : 'PESO');
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <View style={styles.successContainer}>
          <View
            style={[
              styles.successIconCircle,
              {
                backgroundColor: esEntrada
                  ? theme.successSoft
                  : theme.primarySoft,
              },
            ]}
          >
            <CheckCircle2
              size={48}
              color={esEntrada ? theme.success : theme.primary}
            />
          </View>
          <Text style={[styles.successTitle, { color: theme.textPrimary }]}>
            {esEntrada ? '¡Entrada registrada!' : '¡Salida registrada!'}
          </Text>
          <Text style={[styles.successSub, { color: theme.textSecondary }]}>
            {confirmado.productoNombre}: {esEntrada ? '+' : '-'}
            {formatMovementQuantity(confirmado.cantidad, confirmado.unidad)}
          </Text>
          <View
            style={[
              styles.successStockPill,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.previewLabel, { color: theme.textMuted }]}>
              NUEVO STOCK DISPONIBLE
            </Text>
            <Text style={[styles.successStockValue, { color: theme.primary }]}>
              {formatStockQuantity(confirmado.stockResultante, tipoMedida)}
            </Text>
          </View>

          <View style={styles.successActions}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={[
                styles.submitBtn,
                { backgroundColor: theme.primary, width: '100%' },
              ]}
            >
              <Check size={18} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>Volver al Stock</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setConfirmado(null);
                setCantidadText('');
                setNota('');
                setErrorMsg('');
              }}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[styles.secondaryBtnText, { color: theme.textPrimary }]}
              >
                Registrar otro movimiento
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {tipo === 'ENTRADA' ? 'Registrar Entrada' : 'Registrar Salida'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Elegí qué entra o sale y la cantidad
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <X size={20} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
          1. ¿ENTRADA O SALIDA?
        </Text>
        <View style={styles.typeRow}>
          <TouchableOpacity
            onPress={() => setTipo('ENTRADA')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipo === 'ENTRADA' ? theme.success : theme.surface,
                borderColor:
                  tipo === 'ENTRADA' ? theme.success : theme.border,
              },
            ]}
          >
            <ArrowDownLeft
              size={20}
              color={tipo === 'ENTRADA' ? '#FFFFFF' : theme.success}
            />
            <Text
              style={[
                styles.typeBtnText,
                { color: tipo === 'ENTRADA' ? '#FFFFFF' : theme.textPrimary },
              ]}
            >
              Entrada (+)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setTipo('SALIDA')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipo === 'SALIDA' ? theme.danger : theme.surface,
                borderColor: tipo === 'SALIDA' ? theme.danger : theme.border,
              },
            ]}
          >
            <ArrowUpRight
              size={20}
              color={tipo === 'SALIDA' ? '#FFFFFF' : theme.danger}
            />
            <Text
              style={[
                styles.typeBtnText,
                { color: tipo === 'SALIDA' ? '#FFFFFF' : theme.textPrimary },
              ]}
            >
              Salida (-)
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
          2. PRODUCTO
        </Text>
        {productos.length === 0 ? (
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            Todavía no hay productos. Creá uno primero desde el Dashboard.
          </Text>
        ) : (
          <View style={styles.productList}>
            {productos.map((p) => {
              const selected = p.id === productoId;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setProductoId(p.id)}
                  style={[
                    styles.productChip,
                    {
                      backgroundColor: selected
                        ? theme.primarySoft
                        : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.productChipName,
                      {
                        color: selected ? theme.primary : theme.textPrimary,
                      },
                    ]}
                  >
                    {p.nombre}
                  </Text>
                  <Text
                    style={[
                      styles.productChipStock,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Stock: {formatStockQuantity(p.stockActual, p.tipoMedida)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
          3. CANTIDAD Y UNIDAD
        </Text>
        <View style={styles.qtyRow}>
          <TextInput
            value={cantidadText}
            onChangeText={setCantidadText}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.qtyInput,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderStrong,
                color: theme.textPrimary,
              },
            ]}
          />

          <View style={styles.unitGroup}>
            {allowedUnits.map((u) => {
              const active = unidad === u;
              return (
                <TouchableOpacity
                  key={u}
                  onPress={() => setUnidad(u)}
                  style={[
                    styles.unitBtn,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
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
        </View>

        {productoSeleccionado && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {productoSeleccionado.tipoMedida === 'PESO'
              ? QUICK_WEIGHT_PRESETS.map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    onPress={() => {
                      setCantidadText(String(preset.cantidad));
                      setUnidad(preset.unidad);
                    }}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))
              : QUICK_UNIT_PRESETS.map((num) => (
                  <TouchableOpacity
                    key={num}
                    onPress={() => {
                      setCantidadText(String(num));
                      setUnidad('unidad');
                    }}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {num} {num === 1 ? 'unidad' : 'unidades'}
                    </Text>
                  </TouchableOpacity>
                ))}
          </ScrollView>
        )}

        {productoSeleccionado && (
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: stockInsuficiente
                  ? theme.dangerSoft
                  : theme.surface,
                borderColor: stockInsuficiente ? theme.danger : theme.border,
              },
            ]}
          >
            <View style={styles.previewSide}>
              <Text style={[styles.previewLabel, { color: theme.textMuted }]}>
                ACTUAL
              </Text>
              <Text
                style={[styles.previewNumber, { color: theme.textPrimary }]}
              >
                {formatStockQuantity(
                  productoSeleccionado.stockActual,
                  productoSeleccionado.tipoMedida
                )}
              </Text>
            </View>

            <ArrowRight
              size={20}
              color={stockInsuficiente ? theme.danger : theme.textMuted}
            />

            <View style={styles.previewSide}>
              <Text style={[styles.previewLabel, { color: theme.textMuted }]}>
                QUEDARÁ EN
              </Text>
              <Text
                style={[
                  styles.previewNumber,
                  {
                    color: stockInsuficiente
                      ? theme.danger
                      : stockPreview !== null
                      ? tipo === 'ENTRADA'
                        ? theme.success
                        : theme.primary
                      : theme.textMuted,
                  },
                ]}
              >
                {stockPreview === null
                  ? '—'
                  : stockInsuficiente
                  ? 'Insuficiente'
                  : formatStockQuantity(
                      stockPreview,
                      productoSeleccionado.tipoMedida
                    )}
              </Text>
            </View>
          </View>
        )}

        <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
          NOTA OPCIONAL
        </Text>
        <TextInput
          value={nota}
          onChangeText={setNota}
          placeholder="Ej: Compra proveedor, venta fraccionada..."
          placeholderTextColor={theme.textMuted}
          style={[
            styles.textInput,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        {errorMsg ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: theme.danger,
              },
            ]}
          >
            <AlertCircle size={18} color={theme.danger} />
            <Text style={[styles.errorText, { color: theme.danger }]}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          onPress={handleGuardar}
          disabled={registrarMutation.isPending || stockInsuficiente}
          style={[
            styles.submitBtn,
            {
              backgroundColor:
                tipo === 'ENTRADA' ? theme.success : theme.danger,
              opacity:
                registrarMutation.isPending || stockInsuficiente ? 0.55 : 1,
            },
          ]}
        >
          {registrarMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Check size={20} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                Confirmar {tipo === 'ENTRADA' ? 'Entrada' : 'Salida'}
              </Text>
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
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  closeBtn: { padding: 8, borderRadius: RADIUS.full },
  content: {
    padding: SPACING.lg,
    gap: 12,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 40,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 4,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  typeBtnText: { fontSize: 15, fontWeight: '900' },
  productList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  productChip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    gap: 2,
  },
  productChipName: { fontSize: 14, fontWeight: '800' },
  productChipStock: { fontSize: 11, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  qtyInput: {
    flex: 1,
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  unitGroup: { flexDirection: 'row', gap: 6 },
  unitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    minWidth: 64,
    alignItems: 'center',
  },
  unitBtnText: { fontSize: 15, fontWeight: '900' },
  presetsRow: { gap: 8, paddingVertical: 2 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  presetText: { fontSize: 12, fontWeight: '700' },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginTop: 4,
  },
  previewSide: { alignItems: 'center', gap: 2 },
  previewLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  previewNumber: { fontSize: 20, fontWeight: '900' },
  textInput: {
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  helperText: { fontSize: 13 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, fontWeight: '700', flex: 1 },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: 14,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  successIconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
  successSub: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  successStockPill: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
    width: '100%',
  },
  successStockValue: { fontSize: 28, fontWeight: '900' },
  successActions: { width: '100%', gap: 10, marginTop: 8 },
  secondaryBtn: {
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    marginTop: 6,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
});
