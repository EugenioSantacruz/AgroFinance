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
  ChevronDown,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import {
  useRegistrarMovimientosStockLote,
  useStockDashboard,
} from '../../src/hooks/useStock';
import {
  MovimientoStock,
  ProductoStock,
  TipoMovimientoStock,
  UnidadStock,
} from '../../src/types/stock';
import {
  applyStockDelta,
  formatMovementQuantity,
  formatStockQuantity,
  getAllowedUnits,
} from '../../src/utils/stock';

interface LineaMovimiento {
  key: string;
  productoId: string;
  cantidadText: string;
  unidad: UnidadStock;
  selectorAbierto: boolean;
  busquedaProducto: string;
}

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
  const loteMutation = useRegistrarMovimientosStockLote();

  const productos = data?.productos || [];
  const productosMap = useMemo(() => {
    const m = new Map<string, ProductoStock>();
    productos.forEach((p) => m.set(p.id, p));
    return m;
  }, [productos]);

  const [tipo, setTipo] = useState<TipoMovimientoStock>(
    params.tipo === 'SALIDA' ? 'SALIDA' : 'ENTRADA'
  );
  const [nota, setNota] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmados, setConfirmados] = useState<MovimientoStock[] | null>(null);

  const crearLineaVacia = (prodId?: string): LineaMovimiento => {
    const prod =
      (prodId ? productosMap.get(prodId) : undefined) || productos[0];
    return {
      key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productoId: prod?.id || '',
      cantidadText: '',
      unidad: prod?.tipoMedida === 'UNIDAD' ? 'unidad' : 'kg',
      selectorAbierto: false,
      busquedaProducto: '',
    };
  };

  const [lineas, setLineas] = useState<LineaMovimiento[]>(() => [
    crearLineaVacia(params.productoId),
  ]);

  useEffect(() => {
    if (productos.length > 0 && lineas.length === 1 && !lineas[0].productoId) {
      const prod =
        (params.productoId ? productosMap.get(params.productoId) : undefined) ||
        productos[0];
      setLineas([
        {
          ...lineas[0],
          productoId: prod.id,
          unidad: prod.tipoMedida === 'UNIDAD' ? 'unidad' : 'kg',
        },
      ]);
    }
  }, [productos, params.productoId, productosMap]);

  const updateLinea = (key: string, patch: Partial<LineaMovimiento>) => {
    setLineas((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch } : l))
    );
  };

  const selectProductoEnLinea = (key: string, prod: ProductoStock) => {
    setLineas((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const unidadValida =
          prod.tipoMedida === 'UNIDAD'
            ? 'unidad'
            : l.unidad === 'unidad'
            ? 'kg'
            : l.unidad;
        return {
          ...l,
          productoId: prod.id,
          unidad: unidadValida,
          selectorAbierto: false,
          busquedaProducto: '',
        };
      })
    );
  };

  const agregarLinea = () => {
    // Elegir un producto que aún no esté en la lista si hay disponibles
    const usados = new Set(lineas.map((l) => l.productoId));
    const siguiente =
      productos.find((p) => !usados.has(p.id)) || productos[0];
    setLineas((prev) => [
      ...prev.map((l) => ({ ...l, selectorAbierto: false })),
      crearLineaVacia(siguiente?.id),
    ]);
  };

  const quitarLinea = (key: string) => {
    if (lineas.length <= 1) return;
    setLineas((prev) => prev.filter((l) => l.key !== key));
  };

  const tieneAlgunErrorStock = useMemo(() => {
    // Calcular stock proyectado acumulado por producto en la lista
    const acum = new Map<string, number>();
    productos.forEach((p) => acum.set(p.id, p.stockActual));

    for (const l of lineas) {
      const prod = productosMap.get(l.productoId);
      const cant = Number(l.cantidadText.replace(',', '.')) || 0;
      if (!prod || cant <= 0) continue;
      const actual = acum.get(prod.id) ?? prod.stockActual;
      const sig = applyStockDelta(actual, cant, l.unidad, prod.tipoMedida, tipo);
      acum.set(prod.id, sig);
      if (sig < 0) return true;
    }
    return false;
  }, [lineas, productos, productosMap, tipo]);

  const handleGuardar = () => {
    setErrorMsg('');
    if (productos.length === 0) {
      setErrorMsg('Creá al menos un producto primero.');
      return;
    }

    const items = [];
    for (let i = 0; i < lineas.length; i++) {
      const l = lineas[i];
      const prod = productosMap.get(l.productoId);
      if (!prod) {
        setErrorMsg(`Seleccioná un producto en la fila ${i + 1}.`);
        return;
      }
      const cant = Number(l.cantidadText.replace(',', '.')) || 0;
      if (cant <= 0) {
        setErrorMsg(
          `Ingresá una cantidad mayor a cero para "${prod.nombre}".`
        );
        return;
      }
      items.push({
        productoId: prod.id,
        cantidad: cant,
        unidad: l.unidad,
      });
    }

    if (tieneAlgunErrorStock) {
      setErrorMsg('Uno o más productos no tienen stock suficiente para la salida.');
      return;
    }

    loteMutation.mutate(
      {
        tipo,
        nota: nota.trim() || undefined,
        items,
      },
      {
        onSuccess: (movs) => setConfirmados(movs),
        onError: (err) =>
          setErrorMsg(err instanceof Error ? err.message : String(err)),
      }
    );
  };

  if (confirmados) {
    const esEntrada = tipo === 'ENTRADA';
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
              size={46}
              color={esEntrada ? theme.success : theme.primary}
            />
          </View>
          <Text style={[styles.successTitle, { color: theme.textPrimary }]}>
            {esEntrada
              ? confirmados.length > 1
                ? `¡${confirmados.length} entradas registradas!`
                : '¡Entrada registrada!'
              : confirmados.length > 1
              ? `¡${confirmados.length} salidas registradas!`
              : '¡Salida registrada!'}
          </Text>

          <View
            style={[
              styles.successListCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            {confirmados.map((m) => {
              const tipoMed =
                productosMap.get(m.productoId)?.tipoMedida ||
                (m.unidad === 'unidad' ? 'UNIDAD' : 'PESO');
              return (
                <View key={m.id} style={styles.successListRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.successItemName,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {m.productoNombre}
                    </Text>
                    <Text
                      style={[
                        styles.successItemStock,
                        { color: theme.textMuted },
                      ]}
                    >
                      Nuevo stock:{' '}
                      {formatStockQuantity(m.stockResultante, tipoMed)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.successItemQty,
                      { color: esEntrada ? theme.success : theme.danger },
                    ]}
                  >
                    {esEntrada ? '+' : '-'}
                    {formatMovementQuantity(m.cantidad, m.unidad)}
                  </Text>
                </View>
              );
            })}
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
                setConfirmados(null);
                setLineas([crearLineaVacia(params.productoId)]);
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
                Cargar otra lista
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
            Cargá uno o varios productos en lista como una nota
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <X size={20} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. TIPO */}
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

        {/* 2. LISTA DE PRODUCTOS */}
        <View style={styles.listHeaderRow}>
          <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
            2. LISTA DE MERCADERÍA ({lineas.length})
          </Text>
        </View>

        {productos.length === 0 ? (
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            Todavía no hay productos. Creá uno primero desde el Dashboard.
          </Text>
        ) : (
          <View style={styles.linesContainer}>
            {lineas.map((linea, idx) => {
              const prod = productosMap.get(linea.productoId);
              const allowedUnits = prod
                ? getAllowedUnits(prod.tipoMedida)
                : (['unidad'] as UnidadStock[]);
              const cantNum = Number(linea.cantidadText.replace(',', '.')) || 0;
              const preview =
                prod && cantNum > 0
                  ? applyStockDelta(
                      prod.stockActual,
                      cantNum,
                      linea.unidad,
                      prod.tipoMedida,
                      tipo
                    )
                  : null;
              const insuficiente = preview !== null && preview < 0;

              const q = linea.busquedaProducto.trim().toLowerCase();
              const productosFiltrados = q
                ? productos.filter((p) => p.nombre.toLowerCase().includes(q))
                : productos;

              return (
                <View
                  key={linea.key}
                  style={[
                    styles.lineCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: insuficiente ? theme.danger : theme.border,
                    },
                  ]}
                >
                  {/* Fila superior: Producto + Cantidad + Unidad + Eliminar */}
                  <View style={styles.lineTopRow}>
                    <Text
                      style={[styles.lineIndex, { color: theme.textMuted }]}
                    >
                      #{idx + 1}
                    </Text>

                    {/* Selector de producto */}
                    <TouchableOpacity
                      onPress={() =>
                        updateLinea(linea.key, {
                          selectorAbierto: !linea.selectorAbierto,
                        })
                      }
                      style={[
                        styles.productSelectBtn,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.productSelectName,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {prod ? prod.nombre : 'Elegir producto'}
                        </Text>
                        {prod && (
                          <Text
                            style={[
                              styles.productSelectStock,
                              { color: theme.textMuted },
                            ]}
                          >
                            Hay{' '}
                            {formatStockQuantity(
                              prod.stockActual,
                              prod.tipoMedida
                            )}
                          </Text>
                        )}
                      </View>
                      <ChevronDown size={16} color={theme.textSecondary} />
                    </TouchableOpacity>

                    {/* Cantidad */}
                    <TextInput
                      value={linea.cantidadText}
                      onChangeText={(txt) =>
                        updateLinea(linea.key, { cantidadText: txt })
                      }
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      style={[
                        styles.lineQtyInput,
                        {
                          backgroundColor: theme.background,
                          borderColor: theme.borderStrong,
                          color: theme.textPrimary,
                        },
                      ]}
                    />

                    {/* Unidad */}
                    <View style={styles.lineUnitGroup}>
                      {allowedUnits.map((u) => {
                        const active = linea.unidad === u;
                        return (
                          <TouchableOpacity
                            key={u}
                            onPress={() =>
                              updateLinea(linea.key, { unidad: u })
                            }
                            style={[
                              styles.lineUnitBtn,
                              {
                                backgroundColor: active
                                  ? theme.primary
                                  : theme.background,
                                borderColor: active
                                  ? theme.primary
                                  : theme.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.lineUnitText,
                                {
                                  color: active ? '#FFFFFF' : theme.textPrimary,
                                },
                              ]}
                            >
                              {u === 'unidad' ? 'u' : u}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {lineas.length > 1 && (
                      <TouchableOpacity
                        onPress={() => quitarLinea(linea.key)}
                        style={[
                          styles.removeLineBtn,
                          { backgroundColor: theme.dangerSoft },
                        ]}
                        accessibilityLabel="Quitar fila"
                      >
                        <Trash2 size={15} color={theme.danger} />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Buscador desplegable de producto dentro de la fila */}
                  {linea.selectorAbierto && (
                    <View
                      style={[
                        styles.dropdownBox,
                        {
                          backgroundColor: theme.background,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.dropdownSearch,
                          {
                            backgroundColor: theme.surface,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Search size={14} color={theme.textMuted} />
                        <TextInput
                          value={linea.busquedaProducto}
                          onChangeText={(txt) =>
                            updateLinea(linea.key, { busquedaProducto: txt })
                          }
                          placeholder="Buscar producto..."
                          placeholderTextColor={theme.textMuted}
                          style={[
                            styles.dropdownSearchInput,
                            { color: theme.textPrimary },
                          ]}
                        />
                      </View>

                      <View style={styles.dropdownList}>
                        {productosFiltrados.map((p) => {
                          const isSel = p.id === linea.productoId;
                          return (
                            <TouchableOpacity
                              key={p.id}
                              onPress={() => selectProductoEnLinea(linea.key, p)}
                              style={[
                                styles.dropdownItem,
                                isSel && {
                                  backgroundColor: theme.primarySoft,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.dropdownItemName,
                                  {
                                    color: isSel
                                      ? theme.primary
                                      : theme.textPrimary,
                                  },
                                ]}
                              >
                                {p.nombre}
                              </Text>
                              <Text
                                style={[
                                  styles.dropdownItemStock,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                {formatStockQuantity(
                                  p.stockActual,
                                  p.tipoMedida
                                )}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* Atajos rápidos si es 1 fila + Vista previa del resultado */}
                  {lineas.length === 1 && prod && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.presetsRow}
                    >
                      {prod.tipoMedida === 'PESO'
                        ? QUICK_WEIGHT_PRESETS.map((preset) => (
                            <TouchableOpacity
                              key={preset.label}
                              onPress={() =>
                                updateLinea(linea.key, {
                                  cantidadText: String(preset.cantidad),
                                  unidad: preset.unidad,
                                })
                              }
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
                              onPress={() =>
                                updateLinea(linea.key, {
                                  cantidadText: String(num),
                                  unidad: 'unidad',
                                })
                              }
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
                                {num} u
                              </Text>
                            </TouchableOpacity>
                          ))}
                    </ScrollView>
                  )}

                  {prod && preview !== null && (
                    <View style={styles.linePreviewRow}>
                      <Text
                        style={[
                          styles.linePreviewText,
                          { color: theme.textMuted },
                        ]}
                      >
                        {formatStockQuantity(prod.stockActual, prod.tipoMedida)}
                      </Text>
                      <ArrowRight
                        size={13}
                        color={insuficiente ? theme.danger : theme.textMuted}
                      />
                      <Text
                        style={[
                          styles.linePreviewResult,
                          {
                            color: insuficiente
                              ? theme.danger
                              : tipo === 'ENTRADA'
                              ? theme.success
                              : theme.primary,
                          },
                        ]}
                      >
                        {insuficiente
                          ? 'Stock insuficiente'
                          : formatStockQuantity(preview, prod.tipoMedida)}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}

            {/* Botón para agregar otra línea debajo */}
            <TouchableOpacity
              onPress={agregarLinea}
              activeOpacity={0.8}
              style={[
                styles.addLineBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.primary,
                },
              ]}
            >
              <Plus size={17} color={theme.primary} />
              <Text style={[styles.addLineText, { color: theme.primary }]}>
                Agregar otro producto a la lista
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. NOTA OPCIONAL */}
        <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
          3. NOTA / BOLETA (OPCIONAL)
        </Text>
        <TextInput
          value={nota}
          onChangeText={setNota}
          placeholder="Ej: Nota proveedor #124, venta mostrador..."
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
          disabled={loteMutation.isPending || tieneAlgunErrorStock}
          style={[
            styles.submitBtn,
            {
              backgroundColor:
                tipo === 'ENTRADA' ? theme.success : theme.danger,
              opacity:
                loteMutation.isPending || tieneAlgunErrorStock ? 0.55 : 1,
            },
          ]}
        >
          {loteMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Check size={20} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                Confirmar {tipo === 'ENTRADA' ? 'Entrada' : 'Salida'}
                {lineas.length > 1 ? ` (${lineas.length} productos)` : ''}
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
    maxWidth: 740,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 50,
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
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  typeBtnText: { fontSize: 15, fontWeight: '900' },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linesContainer: { gap: 10 },
  lineCard: {
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 10,
  },
  lineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  lineIndex: {
    fontSize: 12,
    fontWeight: '800',
    width: 22,
  },
  productSelectBtn: {
    flex: 1,
    minWidth: 160,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  productSelectName: { fontSize: 14, fontWeight: '800' },
  productSelectStock: { fontSize: 11, fontWeight: '600' },
  lineQtyInput: {
    width: 86,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  lineUnitGroup: { flexDirection: 'row', gap: 4 },
  lineUnitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    minWidth: 42,
    alignItems: 'center',
  },
  lineUnitText: { fontSize: 13, fontWeight: '800' },
  removeLineBtn: {
    padding: 10,
    borderRadius: RADIUS.md,
  },
  dropdownBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 8,
    gap: 6,
  },
  dropdownSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  dropdownSearchInput: { flex: 1, fontSize: 13, padding: 0 },
  dropdownList: { maxHeight: 170, gap: 3 },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  dropdownItemName: { fontSize: 13, fontWeight: '700' },
  dropdownItemStock: { fontSize: 12, fontWeight: '600' },
  presetsRow: { gap: 6 },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  presetText: { fontSize: 12, fontWeight: '700' },
  linePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 30,
  },
  linePreviewText: { fontSize: 12, fontWeight: '600' },
  linePreviewResult: { fontSize: 12, fontWeight: '800' },
  addLineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  addLineText: { fontSize: 13, fontWeight: '800' },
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
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: 14,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
  successListCard: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  successListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  successItemName: { fontSize: 14, fontWeight: '800' },
  successItemStock: { fontSize: 12, fontWeight: '600' },
  successItemQty: { fontSize: 16, fontWeight: '900' },
  successActions: { width: '100%', gap: 10, marginTop: 6 },
  secondaryBtn: {
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
});
