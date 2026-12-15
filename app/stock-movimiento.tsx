import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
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
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Plus,
  Search,
  Trash2,
} from 'lucide-react-native';
import { HamsterLoader, SkeletonForm } from '../src/components/ui';
import { RADIUS, SPACING } from '../src/constants/theme';
import { useTheme } from '../src/context/ThemeContext';
import { useBreakpoint } from '../src/hooks/useBreakpoint';
import {
  useRegistrarMovimientosStockLote,
  useStockDashboard,
} from '../src/hooks/useStock';
import {
  MovimientoStock,
  ProductoStock,
  TipoMovimientoStock,
  UnidadStock,
} from '../src/types/stock';
import {
  applyStockDelta,
  formatMovementQuantity,
  formatStockQuantity,
  getAllowedUnits,
  parseStockQuantityInput,
} from '../src/utils/stock';
import { formatMoney } from '../src/utils/formatters';

interface LineaMovimiento {
  key: string;
  productoId: string;
  cantidadText: string;
  unidad: UnidadStock;
  montoVentaText: string;
  selectorAbierto: boolean;
  busquedaProducto: string;
}

const CONTROL_HEIGHT = 46;

const webNoOutline =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {};

export default function StockMovimientoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    productoId?: string;
    tipo?: string;
  }>();
  const { theme } = useTheme();
  const { isDesktop, contentMaxWidth } = useBreakpoint();
  const { data, isLoading } = useStockDashboard();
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
  const [confirmados, setConfirmados] = useState<MovimientoStock[] | null>(
    null
  );

  useEffect(() => {
    if (params.tipo === 'SALIDA' || params.tipo === 'ENTRADA') {
      setTipo(params.tipo);
    }
  }, [params.tipo]);

  const crearLineaVacia = (prodId?: string): LineaMovimiento => {
    const prod = prodId ? productosMap.get(prodId) : undefined;
    return {
      key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productoId: prod?.id || '',
      cantidadText: '',
      unidad: prod?.tipoMedida === 'UNIDAD' ? 'unidad' : 'kg',
      montoVentaText: '',
      selectorAbierto: false,
      busquedaProducto: '',
    };
  };

  const [lineas, setLineas] = useState<LineaMovimiento[]>(() => [
    crearLineaVacia(params.productoId),
  ]);

  useEffect(() => {
    if (
      params.productoId &&
      productos.length > 0 &&
      lineas.length === 1 &&
      !lineas[0].productoId
    ) {
      const prod = productosMap.get(params.productoId);
      if (prod) {
        setLineas([
          {
            ...lineas[0],
            productoId: prod.id,
            unidad: prod.tipoMedida === 'UNIDAD' ? 'unidad' : 'kg',
          },
        ]);
      }
    }
  }, [productos, params.productoId, productosMap]);

  const updateLinea = (key: string, patch: Partial<LineaMovimiento>) => {
    setLineas((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch } : l))
    );
  };

  const toggleSelectorEnLinea = (key: string) => {
    setLineas((prev) =>
      prev.map((l) =>
        l.key === key
          ? {
              ...l,
              selectorAbierto: !l.selectorAbierto,
              busquedaProducto: '',
            }
          : { ...l, selectorAbierto: false }
      )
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
    setLineas((prev) => [
      ...prev.map((l) => ({ ...l, selectorAbierto: false })),
      crearLineaVacia(),
    ]);
  };

  const quitarLinea = (key: string) => {
    if (lineas.length <= 1) return;
    setLineas((prev) => prev.filter((l) => l.key !== key));
  };

  const tieneAlgunErrorStock = useMemo(() => {
    const acum = new Map<string, number>();
    productos.forEach((p) => acum.set(p.id, p.stockActual));

    for (const l of lineas) {
      const prod = productosMap.get(l.productoId);
      const cant = parseStockQuantityInput(l.cantidadText);
      if (!prod || cant <= 0) continue;
      const actual = acum.get(prod.id) ?? prod.stockActual;
      const sig = applyStockDelta(actual, cant, l.unidad, prod.tipoMedida, tipo);
      acum.set(prod.id, sig);
      if (sig < 0) return true;
    }
    return false;
  }, [lineas, productos, productosMap, tipo]);

  const totalVentaPYG = useMemo(() => {
    if (tipo !== 'SALIDA') return 0;
    return lineas.reduce(
      (sum, l) => sum + Math.round(parseStockQuantityInput(l.montoVentaText)),
      0
    );
  }, [lineas, tipo]);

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
      const cant = parseStockQuantityInput(l.cantidadText);
      if (cant <= 0) {
        setErrorMsg(`Ingresá una cantidad mayor a cero para "${prod.nombre}".`);
        return;
      }
      const montoVenta =
        tipo === 'SALIDA'
          ? Math.round(parseStockQuantityInput(l.montoVentaText))
          : 0;
      items.push({
        productoId: prod.id,
        cantidad: cant,
        unidad: l.unidad,
        ...(montoVenta > 0 ? { montoVenta } : {}),
      });
    }

    if (tieneAlgunErrorStock) {
      setErrorMsg(
        'Uno o más productos no tienen stock suficiente para la salida.'
      );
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

  const esEntrada = tipo === 'ENTRADA';
  const accentColor = esEntrada ? theme.success : theme.danger;
  const volverAlStock = () => router.replace('/(tabs)/stock' as never);

  const renderContent = () => {
    if (confirmados) {
      return (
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
                ? `${confirmados.length} ingresos registrados`
                : 'Ingreso registrado correctamente'
              : confirmados.length > 1
              ? `${confirmados.length} egresos registrados`
              : 'Egreso registrado correctamente'}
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
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.successItemQty,
                        { color: esEntrada ? theme.success : theme.danger },
                      ]}
                    >
                      {esEntrada ? '+' : '-'}
                      {formatMovementQuantity(m.cantidad, m.unidad)}
                    </Text>
                    {m.montoVenta && m.montoVenta > 0 ? (
                      <Text
                        style={[
                          styles.successItemStock,
                          { color: theme.primary, fontWeight: '700' },
                        ]}
                      >
                        {formatMoney(m.montoVenta, 'PYG')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.successActions}>
            <TouchableOpacity
              onPress={volverAlStock}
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
      );
    }

    return (
      <>
        <View
          style={[
            styles.topBar,
            { backgroundColor: theme.surface, borderBottomColor: theme.border },
          ]}
        >
          <View style={styles.topBarLeft}>
            <TouchableOpacity
              onPress={volverAlStock}
              style={[
                styles.backBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}
            >
              <ArrowLeft size={16} color={theme.textPrimary} />
              <Text style={[styles.backBtnText, { color: theme.textPrimary }]}>
                Volver
              </Text>
            </TouchableOpacity>

            <View>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {esEntrada ? 'Registrar Entrada' : 'Registrar Salida'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                Cargá uno o varios productos en lista y confirmá abajo
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollBody,
            { maxWidth: contentMaxWidth, alignSelf: 'center', width: '100%' },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <View
              style={[
                styles.segmentedWrapper,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <TouchableOpacity
                onPress={() => setTipo('ENTRADA')}
                activeOpacity={0.85}
                style={[
                  styles.segmentBtn,
                  esEntrada && { backgroundColor: theme.success },
                ]}
              >
                <ArrowDownLeft
                  size={18}
                  color={esEntrada ? '#FFFFFF' : theme.success}
                />
                <Text
                  style={[
                    styles.segmentText,
                    { color: esEntrada ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  Ingreso (+)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setTipo('SALIDA')}
                activeOpacity={0.85}
                style={[
                  styles.segmentBtn,
                  !esEntrada && { backgroundColor: theme.danger },
                ]}
              >
                <ArrowUpRight
                  size={18}
                  color={!esEntrada ? '#FFFFFF' : theme.danger}
                />
                <Text
                  style={[
                    styles.segmentText,
                    { color: !esEntrada ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  Egreso (-)
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.sheetCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.sheetHeader,
                  { borderBottomColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.sheetTitle, { color: theme.textPrimary }]}
                >
                  Detalle de mercadería
                </Text>
                <Text style={[styles.sheetCount, { color: theme.textMuted }]}>
                  {lineas.length} {lineas.length === 1 ? 'ítem' : 'ítems'}
                </Text>
              </View>

              {isDesktop && productos.length > 0 && (
                <View
                  style={[
                    styles.tableHeaderRow,
                    { backgroundColor: theme.surfaceMuted },
                  ]}
                >
                  <Text
                    style={[
                      styles.colHeader,
                      { flex: 1, color: theme.textMuted },
                    ]}
                  >
                    PRODUCTO
                  </Text>
                  <Text
                    style={[
                      styles.colHeader,
                      {
                        width: 96,
                        textAlign: 'center',
                        color: theme.textMuted,
                      },
                    ]}
                  >
                    CANTIDAD
                  </Text>
                  <Text
                    style={[
                      styles.colHeader,
                      {
                        width: 100,
                        textAlign: 'center',
                        color: theme.textMuted,
                      },
                    ]}
                  >
                    UNIDAD
                  </Text>
                  {!esEntrada && (
                    <Text
                      style={[
                        styles.colHeader,
                        {
                          width: 132,
                          textAlign: 'right',
                          color: theme.textMuted,
                        },
                      ]}
                    >
                      VENTA (GS.)
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.colHeader,
                      {
                        width: 108,
                        textAlign: 'right',
                        color: theme.textMuted,
                      },
                    ]}
                  >
                    QUEDA EN
                  </Text>
                  {lineas.length > 1 && <View style={{ width: 38 }} />}
                </View>
              )}

              {isLoading ? (
                <View style={{ padding: 14 }}>
                  <SkeletonForm rows={3} />
                </View>
              ) : productos.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <Text
                    style={[styles.helperText, { color: theme.textMuted }]}
                  >
                    Todavía no hay productos cargados. Creá uno primero desde el
                    Dashboard.
                  </Text>
                </View>
              ) : (
                <View>
                  {lineas.map((linea, idx) => {
                    const prod = productosMap.get(linea.productoId);
                    const allowedUnits = prod
                      ? getAllowedUnits(prod.tipoMedida)
                      : (['unidad'] as UnidadStock[]);
                    const cantNum = parseStockQuantityInput(linea.cantidadText);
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
                      ? productos.filter((p) =>
                          p.nombre.toLowerCase().includes(q)
                        )
                      : productos;

                    return (
                      <View
                        key={linea.key}
                        style={[
                          styles.rowBlock,
                          idx > 0 && {
                            borderTopWidth: 1,
                            borderTopColor: theme.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.rowControls,
                            !isDesktop && styles.rowControlsMobile,
                          ]}
                        >
                          <TouchableOpacity
                            onPress={() => toggleSelectorEnLinea(linea.key)}
                            activeOpacity={0.8}
                            style={[
                              styles.productSelectBtn,
                              !isDesktop && { width: '100%', flex: undefined },
                              {
                                backgroundColor: theme.background,
                                borderColor: linea.selectorAbierto
                                  ? theme.primary
                                  : theme.border,
                              },
                            ]}
                          >
                            <View style={styles.productSelectTextCol}>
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
                                  Stock:{' '}
                                  {formatStockQuantity(
                                    prod.stockActual,
                                    prod.tipoMedida
                                  )}
                                </Text>
                              )}
                            </View>
                            <ChevronDown
                              size={16}
                              color={theme.textSecondary}
                            />
                          </TouchableOpacity>

                          <View
                            style={[
                              styles.numericGroup,
                              !isDesktop && { width: '100%' },
                            ]}
                          >
                            <TextInput
                              value={linea.cantidadText}
                              onChangeText={(txt) =>
                                updateLinea(linea.key, { cantidadText: txt })
                              }
                              keyboardType="decimal-pad"
                              placeholder="0"
                              placeholderTextColor={theme.textMuted}
                              style={[
                                styles.qtyInput,
                                !isDesktop && { flex: 1, width: undefined },
                                webNoOutline,
                                {
                                  backgroundColor: theme.background,
                                  borderColor: insuficiente
                                    ? theme.danger
                                    : theme.borderStrong,
                                  color: theme.textPrimary,
                                },
                              ]}
                            />

                            <View style={styles.unitGroup}>
                              {allowedUnits.map((u) => {
                                const active = linea.unidad === u;
                                return (
                                  <TouchableOpacity
                                    key={u}
                                    onPress={() =>
                                      updateLinea(linea.key, { unidad: u })
                                    }
                                    style={[
                                      styles.unitBtn,
                                      allowedUnits.length === 1 && {
                                        width: 100,
                                      },
                                      {
                                        backgroundColor: active
                                          ? accentColor
                                          : theme.background,
                                        borderColor: active
                                          ? accentColor
                                          : theme.border,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.unitText,
                                        {
                                          color: active
                                            ? '#FFFFFF'
                                            : theme.textPrimary,
                                        },
                                      ]}
                                    >
                                      {u === 'unidad' ? 'unidad' : u}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>

                            {!esEntrada && isDesktop && (
                              <View
                                style={[
                                  styles.priceInputWrap,
                                  {
                                    backgroundColor: theme.background,
                                    borderColor: theme.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.pricePrefix,
                                    { color: theme.textMuted },
                                  ]}
                                >
                                  Gs.
                                </Text>
                                <TextInput
                                  value={linea.montoVentaText}
                                  onChangeText={(txt) =>
                                    updateLinea(linea.key, {
                                      montoVentaText: txt,
                                    })
                                  }
                                  keyboardType="numeric"
                                  placeholder="0"
                                  placeholderTextColor={theme.textMuted}
                                  style={[
                                    styles.priceInput,
                                    webNoOutline,
                                    { color: theme.textPrimary },
                                  ]}
                                />
                              </View>
                            )}

                            <View
                              style={[
                                styles.resultCell,
                                !isDesktop && { minWidth: 76 },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.resultValue,
                                  {
                                    color: insuficiente
                                      ? theme.danger
                                      : preview !== null
                                      ? accentColor
                                      : theme.textMuted,
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {preview === null || !prod
                                  ? '—'
                                  : insuficiente
                                  ? 'Insuf.'
                                  : formatStockQuantity(
                                      preview,
                                      prod.tipoMedida
                                    )}
                              </Text>
                            </View>

                            {lineas.length > 1 && (
                              <TouchableOpacity
                                onPress={() => quitarLinea(linea.key)}
                                style={[
                                  styles.removeBtn,
                                  { backgroundColor: theme.dangerSoft },
                                ]}
                                accessibilityLabel="Quitar fila"
                              >
                                <Trash2 size={15} color={theme.danger} />
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        {!esEntrada && !isDesktop && (
                          <View
                            style={[
                              styles.mobilePriceRow,
                              {
                                backgroundColor: theme.background,
                                borderColor: theme.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.mobilePriceLabel,
                                { color: theme.textMuted },
                              ]}
                            >
                              Precio venta (Gs., opcional)
                            </Text>
                            <TextInput
                              value={linea.montoVentaText}
                              onChangeText={(txt) =>
                                updateLinea(linea.key, { montoVentaText: txt })
                              }
                              keyboardType="numeric"
                              placeholder="0"
                              placeholderTextColor={theme.textMuted}
                              style={[
                                styles.mobilePriceInput,
                                webNoOutline,
                                { color: theme.textPrimary },
                              ]}
                            />
                          </View>
                        )}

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
                                  updateLinea(linea.key, {
                                    busquedaProducto: txt,
                                  })
                                }
                                placeholder="Escribí para buscar producto..."
                                placeholderTextColor={theme.textMuted}
                                style={[
                                  styles.dropdownSearchInput,
                                  webNoOutline,
                                  { color: theme.textPrimary },
                                ]}
                              />
                            </View>

                            <ScrollView
                              style={styles.dropdownList}
                              nestedScrollEnabled
                            >
                              {productosFiltrados.length === 0 ? (
                                <Text
                                  style={[
                                    styles.dropdownEmpty,
                                    { color: theme.textMuted },
                                  ]}
                                >
                                  Sin coincidencias
                                </Text>
                              ) : (
                                productosFiltrados.map((p) => {
                                  const isSel = p.id === linea.productoId;
                                  return (
                                    <TouchableOpacity
                                      key={p.id}
                                      onPress={() =>
                                        selectProductoEnLinea(linea.key, p)
                                      }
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
                                })
                              )}
                            </ScrollView>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}

              {productos.length > 0 && (
                <TouchableOpacity
                  onPress={agregarLinea}
                  activeOpacity={0.8}
                  style={[
                    styles.addRowFooter,
                    { borderTopColor: theme.border },
                  ]}
                >
                  <Plus size={16} color={theme.primary} />
                  <Text style={[styles.addRowText, { color: theme.primary }]}>
                    Agregar otro producto a la lista
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View
              style={[
                styles.noteCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.noteLabel, { color: theme.textMuted }]}>
                NOTA / BOLETA (OPCIONAL)
              </Text>
              <TextInput
                value={nota}
                onChangeText={setNota}
                placeholder="Ej: Nota proveedor #124, venta mostrador..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.noteInput,
                  webNoOutline,
                  { color: theme.textPrimary },
                ]}
              />
            </View>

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

            {!esEntrada && totalVentaPYG > 0 && (
              <View
                style={[
                  styles.totalSaleBar,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderStrong,
                  },
                ]}
              >
                <Text
                  style={[styles.totalSaleLabel, { color: theme.textSecondary }]}
                >
                  TOTAL VENTA REGISTRADA
                </Text>
                <Text
                  style={[styles.totalSaleValue, { color: theme.textPrimary }]}
                >
                  {formatMoney(totalVentaPYG, 'PYG')}
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleGuardar}
              disabled={loteMutation.isPending || tieneAlgunErrorStock}
              activeOpacity={0.86}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: accentColor,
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
                    Confirmar {esEntrada ? 'Entrada' : 'Salida'}
                    {lineas.length > 1 ? ` (${lineas.length} productos)` : ''}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </>
    );
  };

  return (
    <View style={[styles.shell, { backgroundColor: theme.background }]}>
      <View style={styles.mainArea}>{renderContent()}</View>
      {loteMutation.isPending && (
        <HamsterLoader message="Registrando movimientos en inventario..." />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  mainArea: { flex: 1, minWidth: 0 },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  backBtnText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '900', letterSpacing: -0.2 },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  scrollBody: {
    padding: SPACING.lg,
    paddingBottom: 80,
  },
  formContainer: {
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  segmentText: { fontSize: 14, fontWeight: '900' },
  sheetCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  sheetTitle: { fontSize: 14, fontWeight: '800' },
  sheetCount: { fontSize: 12, fontWeight: '700' },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  emptyWrap: { padding: 20 },
  helperText: { fontSize: 13 },
  rowBlock: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  rowControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowControlsMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  productSelectBtn: {
    flex: 1,
    height: CONTROL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  productSelectTextCol: { flex: 1, justifyContent: 'center' },
  productSelectName: { fontSize: 14, fontWeight: '800', lineHeight: 17 },
  productSelectStock: { fontSize: 11, fontWeight: '600', lineHeight: 14 },
  numericGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyInput: {
    width: 96,
    height: CONTROL_HEIGHT,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  unitGroup: {
    flexDirection: 'row',
    gap: 4,
    width: 100,
  },
  unitBtn: {
    flex: 1,
    height: CONTROL_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitText: { fontSize: 13, fontWeight: '800' },
  priceInputWrap: {
    width: 132,
    height: CONTROL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 4,
  },
  pricePrefix: { fontSize: 11, fontWeight: '700' },
  priceInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    padding: 0,
  },
  mobilePriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 8,
  },
  mobilePriceLabel: { fontSize: 12, fontWeight: '600' },
  mobilePriceInput: {
    minWidth: 100,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    padding: 0,
  },
  totalSaleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  totalSaleLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  totalSaleValue: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  resultCell: {
    width: 108,
    height: CONTROL_HEIGHT,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  resultValue: { fontSize: 14, fontWeight: '900' },
  removeBtn: {
    width: 38,
    height: CONTROL_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 8,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  dropdownSearchInput: { flex: 1, fontSize: 13, padding: 0 },
  dropdownList: { maxHeight: 180 },
  dropdownEmpty: { fontSize: 12, padding: 10, textAlign: 'center' },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  dropdownItemName: { fontSize: 13, fontWeight: '700' },
  dropdownItemStock: { fontSize: 12, fontWeight: '600' },
  addRowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderTopWidth: 1,
  },
  addRowText: { fontSize: 13, fontWeight: '800' },
  noteCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  noteLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  noteInput: { fontSize: 14, paddingVertical: 4 },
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
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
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
