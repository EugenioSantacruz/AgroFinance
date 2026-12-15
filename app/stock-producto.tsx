import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ArrowLeft,
  Check,
  CheckCircle2,
  Package,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react-native';
import { ConfirmModal, HamsterLoader, SkeletonForm } from '../src/components/ui';
import { RADIUS, SPACING } from '../src/constants/theme';
import { useTheme } from '../src/context/ThemeContext';
import { useBreakpoint } from '../src/hooks/useBreakpoint';
import {
  useCrearProductoStock,
  useEditarProductoStock,
  useStockDashboard,
} from '../src/hooks/useStock';
import {
  ProductoStock,
  TipoMedidaStock,
  UnidadStock,
} from '../src/types/stock';
import {
  formatStockQuantity,
  parseStockQuantityInput,
} from '../src/utils/stock';

const webNoOutline =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {};

export default function StockProductoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ productoId?: string }>();
  const { theme } = useTheme();
  const { contentMaxWidth } = useBreakpoint();
  const { data, isLoading } = useStockDashboard();
  const crearMutation = useCrearProductoStock();
  const editarMutation = useEditarProductoStock();
  const nombreInputRef = useRef<any>(null);

  const productoEditando = useMemo(
    () =>
      params.productoId
        ? (data?.productos || []).find((p) => p.id === params.productoId)
        : undefined,
    [data?.productos, params.productoId]
  );

  const esEdicion = Boolean(params.productoId);

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipoMedida, setTipoMedida] = useState<TipoMedidaStock>('PESO');
  const [stockInicialText, setStockInicialText] = useState('');
  const [unidadInicial, setUnidadInicial] = useState<UnidadStock>('kg');
  const [stockMinimoText, setStockMinimoText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [creadosSesion, setCreadosSesion] = useState<ProductoStock[]>([]);
  const [ultimoGuardadoMsg, setUltimoGuardadoMsg] = useState('');
  const [confirmEliminarVisible, setConfirmEliminarVisible] = useState(false);

  useEffect(() => {
    if (productoEditando) {
      setNombre(productoEditando.nombre);
      setCategoria(productoEditando.categoria || 'General');
      setTipoMedida(productoEditando.tipoMedida);
      setUnidadInicial(
        productoEditando.tipoMedida === 'PESO' ? 'kg' : 'unidad'
      );
      setStockInicialText(String(productoEditando.stockActual));
      setStockMinimoText(
        productoEditando.stockMinimo > 0
          ? String(productoEditando.stockMinimo)
          : ''
      );
      setErrorMsg('');
      setUltimoGuardadoMsg('');
    } else if (!params.productoId) {
      setNombre('');
      setCategoria('');
      setStockInicialText('');
      setStockMinimoText('');
      setErrorMsg('');
    }
  }, [productoEditando, params.productoId]);

  const volverAlStock = () => router.replace('/(tabs)/stock' as never);

  const handleSelectTipo = (t: TipoMedidaStock) => {
    if (esEdicion) return;
    setTipoMedida(t);
    setUnidadInicial(t === 'PESO' ? 'kg' : 'unidad');
  };

  const handleGuardar = (cerrarAlTerminar: boolean) => {
    setErrorMsg('');
    setUltimoGuardadoMsg('');

    if (!nombre.trim()) {
      setErrorMsg('Ingresá el nombre del producto.');
      return;
    }

    const stockNum = parseStockQuantityInput(stockInicialText);
    const stockMinimo = parseStockQuantityInput(stockMinimoText);

    if (esEdicion && params.productoId) {
      const stockCambio =
        productoEditando !== undefined &&
        Math.abs(stockNum - productoEditando.stockActual) > 0.0001;

      editarMutation.mutate(
        {
          productoId: params.productoId,
          nombre: nombre.trim(),
          categoria: categoria.trim() || 'General',
          ...(stockCambio
            ? { stockActual: stockNum, unidadAjuste: unidadInicial }
            : {}),
          stockMinimo,
        },
        {
          onSuccess: () => volverAlStock(),
          onError: (err) =>
            setErrorMsg(err instanceof Error ? err.message : String(err)),
        }
      );
      return;
    }

    crearMutation.mutate(
      {
        nombre: nombre.trim(),
        categoria: categoria.trim() || 'General',
        tipoMedida,
        stockInicial: stockNum,
        unidadInicial,
        stockMinimo,
      },
      {
        onSuccess: (nuevo) => {
          if (cerrarAlTerminar) {
            volverAlStock();
            return;
          }
          setCreadosSesion((prev) => [nuevo, ...prev]);
          setUltimoGuardadoMsg(
            `"${nuevo.nombre}" guardado (${formatStockQuantity(
              nuevo.stockActual,
              nuevo.tipoMedida
            )})`
          );
          setNombre('');
          setStockInicialText('');
          setStockMinimoText('');
          setTimeout(() => {
            nombreInputRef.current?.focus();
          }, 80);
        },
        onError: (err) =>
          setErrorMsg(err instanceof Error ? err.message : String(err)),
      }
    );
  };

  const confirmarArchivar = () => {
    if (!params.productoId || !productoEditando) return;
    setConfirmEliminarVisible(true);
  };

  const ejecutarArchivar = () => {
    if (!params.productoId) return;
    editarMutation.mutate(
      { productoId: params.productoId, activo: false },
      {
        onSuccess: () => {
          setConfirmEliminarVisible(false);
          volverAlStock();
        },
        onError: (err) => {
          setConfirmEliminarVisible(false);
          setErrorMsg(err instanceof Error ? err.message : String(err));
        },
      }
    );
  };

  const isPending = crearMutation.isPending || editarMutation.isPending;

  return (
    <View style={[styles.shell, { backgroundColor: theme.background }]}>
      <View style={styles.mainArea}>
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
                {esEdicion ? 'Editar Producto' : 'Alta de Productos'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                {esEdicion
                  ? 'Actualice datos, stock mínimo o ajuste de inventario'
                  : creadosSesion.length > 0
                  ? `${creadosSesion.length} ${
                      creadosSesion.length === 1
                        ? 'producto registrado'
                        : 'productos registrados'
                    } en esta sesión`
                  : 'Registre uno o varios artículos en el catálogo'}
              </Text>
            </View>
          </View>

          {esEdicion && productoEditando && (
            <TouchableOpacity
              onPress={confirmarArchivar}
              style={[
                styles.deleteHeaderBtn,
                { backgroundColor: theme.dangerSoft },
              ]}
            >
              <Trash2 size={15} color={theme.danger} />
              <Text style={[styles.deleteHeaderText, { color: theme.danger }]}>
                Eliminar
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollBody,
            { maxWidth: contentMaxWidth, alignSelf: 'center', width: '100%' },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            {esEdicion && isLoading && !productoEditando ? (
              <SkeletonForm rows={4} />
            ) : (
              <>
            {ultimoGuardadoMsg ? (
              <View
                style={[
                  styles.successBanner,
                  {
                    backgroundColor: theme.successSoft,
                    borderColor: theme.success,
                  },
                ]}
              >
                <CheckCircle2 size={18} color={theme.success} />
                <Text
                  style={[styles.successBannerText, { color: theme.success }]}
                >
                  {ultimoGuardadoMsg}. Listo para registrar el siguiente artículo.
                </Text>
              </View>
            ) : null}

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                NOMBRE DEL PRODUCTO
              </Text>
              <TextInput
                ref={nombreInputRef}
                value={nombre}
                onChangeText={setNombre}
                placeholder="Ej: Semilla de Soja, Bolsas, Urea..."
                placeholderTextColor={theme.textMuted}
                returnKeyType="next"
                style={[
                  styles.input,
                  webNoOutline,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.borderStrong,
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
                  webNoOutline,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
                ]}
              />

              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {esEdicion
                  ? 'TIPO DE MEDIDA (FIJO)'
                  : '¿CÓMO SE MIDE ESTE PRODUCTO?'}
              </Text>
              <View style={[styles.typeRow, esEdicion && { opacity: 0.7 }]}>
                <TouchableOpacity
                  disabled={esEdicion}
                  onPress={() => handleSelectTipo('PESO')}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor:
                        tipoMedida === 'PESO'
                          ? theme.primary
                          : theme.background,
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
                        color:
                          tipoMedida === 'PESO' ? '#FFFFFF' : theme.textPrimary,
                      },
                    ]}
                  >
                    Por Peso (kg / g)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={esEdicion}
                  onPress={() => handleSelectTipo('UNIDAD')}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor:
                        tipoMedida === 'UNIDAD'
                          ? theme.primary
                          : theme.background,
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
                          tipoMedida === 'UNIDAD'
                            ? '#FFFFFF'
                            : theme.textPrimary,
                      },
                    ]}
                  >
                    Por Unidad
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {esEdicion
                  ? 'AJUSTE DE STOCK ACTUAL (CONTEO FÍSICO)'
                  : 'STOCK INICIAL (OPCIONAL)'}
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
                    webNoOutline,
                    {
                      flex: 1,
                      backgroundColor: theme.background,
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
                                : theme.background,
                              borderColor: active
                                ? theme.primary
                                : theme.border,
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
                      style={[
                        styles.unitBtnText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      unidad
                    </Text>
                  </View>
                )}
              </View>

              <Text style={[styles.label, { color: theme.textSecondary }]}>
                ALERTA DE STOCK MÍNIMO EN{' '}
                {tipoMedida === 'PESO' ? 'KG' : 'UNIDADES'} (OPCIONAL)
              </Text>
              <TextInput
                value={stockMinimoText}
                onChangeText={setStockMinimoText}
                keyboardType="decimal-pad"
                placeholder="0 (sin alerta)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  webNoOutline,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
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

            {esEdicion ? (
              <TouchableOpacity
                onPress={() => handleGuardar(true)}
                disabled={isPending}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: theme.primary,
                    opacity: isPending ? 0.6 : 1,
                  },
                ]}
              >
                {isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Check size={18} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>Guardar Cambios</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <View style={styles.actionsStack}>
                <TouchableOpacity
                  onPress={() => handleGuardar(false)}
                  disabled={isPending}
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: isPending ? 0.6 : 1,
                    },
                  ]}
                >
                  {isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Plus size={18} color="#FFFFFF" />
                      <Text style={styles.submitBtnText}>
                        Guardar y agregar otro
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleGuardar(true)}
                  disabled={isPending}
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.borderStrong,
                      opacity: isPending ? 0.6 : 1,
                    },
                  ]}
                >
                  <Check size={16} color={theme.textPrimary} />
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      { color: theme.textPrimary },
                    ]}
                  >
                    Guardar y volver al Stock
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {!esEdicion && creadosSesion.length > 0 && (
              <View
                style={[
                  styles.sessionListCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.sessionTitle, { color: theme.textMuted }]}>
                  AGREGADOS EN ESTA SESIÓN ({creadosSesion.length})
                </Text>
                {creadosSesion.map((p) => (
                  <View key={p.id} style={styles.sessionRow}>
                    <Text
                      style={[styles.sessionName, { color: theme.textPrimary }]}
                    >
                      {p.nombre}
                    </Text>
                    <Text style={[styles.sessionQty, { color: theme.primary }]}>
                      {formatStockQuantity(p.stockActual, p.tipoMedida)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
              </>
            )}
          </View>
        </ScrollView>
      </View>
      {isPending && (
        <HamsterLoader
          message={
            esEdicion
              ? 'Guardando cambios en el catálogo...'
              : 'Registrando producto en inventario...'
          }
        />
      )}
      <ConfirmModal
        visible={confirmEliminarVisible}
        title="Eliminar producto"
        message={
          productoEditando
            ? `¿Eliminar "${productoEditando.nombre}" del inventario?`
            : ''
        }
        tone="danger"
        confirmLabel="Eliminar"
        loading={editarMutation.isPending}
        onConfirm={ejecutarArchivar}
        onCancel={() => setConfirmEliminarVisible(false)}
      />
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
    gap: 10,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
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
  deleteHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  deleteHeaderText: { fontSize: 12, fontWeight: '800' },
  title: { fontSize: 18, fontWeight: '900', letterSpacing: -0.2 },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  scrollBody: {
    padding: SPACING.lg,
    paddingBottom: 80,
  },
  formContainer: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 10,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  successBannerText: { fontSize: 13, fontWeight: '800', flex: 1 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginTop: 4 },
  input: {
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 14,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  typeBtnText: { fontSize: 14, fontWeight: '800' },
  qtyRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  unitGroup: { flexDirection: 'row', gap: 6 },
  unitBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnText: { fontSize: 14, fontWeight: '800' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, fontWeight: '700', flex: 1 },
  actionsStack: { gap: 10 },
  submitBtn: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  secondaryBtn: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
  sessionListCard: {
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 6,
  },
  sessionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  sessionName: { fontSize: 13, fontWeight: '700' },
  sessionQty: { fontSize: 13, fontWeight: '800' },
});
