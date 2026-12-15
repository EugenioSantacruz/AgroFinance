import React, { useMemo, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
  Search,
} from 'lucide-react-native';
import {
  SkeletonKpiStrip,
  SkeletonTable,
  SyncStatus,
} from '../../src/components/ui';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import { useBreakpoint } from '../../src/hooks/useBreakpoint';
import { useStockDashboard } from '../../src/hooks/useStock';
import { ProductoStock } from '../../src/types/stock';
import {
  formatMovementQuantity,
  formatStockQuantity,
  isStockBajo,
} from '../../src/utils/stock';
import { formatMoney } from '../../src/utils/formatters';

type FiltroStock = 'TODOS' | 'PESO' | 'UNIDAD' | 'BAJO';
type OrdenStock = 'PRIORIDAD' | 'AZ';

const webNoOutline =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {};

export default function StockDashboardScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isDesktop, contentMaxWidth } = useBreakpoint();
  const { data, isLoading, isError, error, isRefetching, refetch } =
    useStockDashboard();

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroStock>('TODOS');
  const [orden, setOrden] = useState<OrdenStock>('PRIORIDAD');

  const productos = data?.productos || [];
  const resumen = data?.resumen;

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const list = productos.filter((p) => {
      if (filtro === 'PESO' && p.tipoMedida !== 'PESO') return false;
      if (filtro === 'UNIDAD' && p.tipoMedida !== 'UNIDAD') return false;
      if (filtro === 'BAJO' && !isStockBajo(p)) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        (p.categoria || '').toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (orden === 'PRIORIDAD') {
        const rank = (p: ProductoStock) =>
          p.stockActual <= 0 ? 0 : isStockBajo(p) ? 1 : 2;
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
      }
      return a.nombre.localeCompare(b.nombre, 'es');
    });
  }, [productos, busqueda, filtro, orden]);

  const abrirMovimiento = (
    productoId?: string,
    tipo: 'ENTRADA' | 'SALIDA' = 'ENTRADA'
  ) => {
    const params = new URLSearchParams();
    if (productoId) params.set('productoId', productoId);
    params.set('tipo', tipo);
    router.push(`/stock-movimiento?${params.toString()}` as never);
  };

  const stockBajoCount = resumen?.productosStockBajo ?? 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* Top Bar Corporativa */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.topBarLeft}>
          <Text style={[styles.topTitle, { color: theme.textPrimary }]}>
            Gestión de Inventario
          </Text>
          <Text style={[styles.topSubtitle, { color: theme.textMuted }]}>
            {productos.length}{' '}
            {productos.length === 1
              ? 'artículo registrado en depósito'
              : 'artículos registrados en depósito'}
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <SyncStatus isSyncing={isRefetching} />
          {isDesktop && (
            <>
              <TouchableOpacity
                onPress={() => router.push('/stock-producto' as never)}
                activeOpacity={0.8}
                style={[
                  styles.headerOutlineBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderStrong,
                  },
                ]}
              >
                <PackagePlus size={15} color={theme.textPrimary} />
                <Text
                  style={[
                    styles.headerOutlineBtnText,
                    { color: theme.textPrimary },
                  ]}
                >
                  Nuevo Producto
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => abrirMovimiento(undefined, 'SALIDA')}
                activeOpacity={0.8}
                style={[
                  styles.headerOutlineBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderStrong,
                  },
                ]}
              >
                <ArrowUpRight size={15} color={theme.danger} />
                <Text
                  style={[
                    styles.headerOutlineBtnText,
                    { color: theme.textPrimary },
                  ]}
                >
                  Registrar Egreso
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => abrirMovimiento(undefined, 'ENTRADA')}
                activeOpacity={0.85}
                style={[
                  styles.headerPrimaryBtn,
                  { backgroundColor: theme.primary },
                ]}
              >
                <ArrowDownLeft size={15} color="#FFFFFF" />
                <Text style={styles.headerPrimaryBtnText}>
                  Registrar Ingreso
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: contentMaxWidth, alignSelf: 'center', width: '100%' },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
          />
        }
      >
        {/* Acciones rápidas en Mobile */}
        {!isDesktop && (
          <View style={styles.mobileActionsRow}>
            <TouchableOpacity
              onPress={() => abrirMovimiento(undefined, 'ENTRADA')}
              activeOpacity={0.85}
              style={[
                styles.mobilePrimaryBtn,
                { backgroundColor: theme.primary },
              ]}
            >
              <ArrowDownLeft size={16} color="#FFFFFF" />
              <Text style={styles.mobilePrimaryBtnText}>Registrar Ingreso</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => abrirMovimiento(undefined, 'SALIDA')}
              activeOpacity={0.85}
              style={[
                styles.mobileOutlineBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.borderStrong,
                },
              ]}
            >
              <ArrowUpRight size={16} color={theme.danger} />
              <Text
                style={[
                  styles.mobileOutlineBtnText,
                  { color: theme.textPrimary },
                ]}
              >
                Registrar Egreso
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Aviso de error de conexión */}
        {isError && (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: theme.danger,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.errorBannerTitle, { color: theme.danger }]}>
                No se pudo sincronizar con el servidor
              </Text>
              <Text style={[styles.errorBannerSub, { color: theme.textSecondary }]}>
                {error instanceof Error
                  ? error.message
                  : 'Verifique su conexión a internet e intente nuevamente.'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => refetch()}
              style={[styles.retryBtn, { borderColor: theme.danger }]}
            >
              <Text style={[styles.retryBtnText, { color: theme.danger }]}>
                Reintentar
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* KPI Strip Sobria */}
        {isLoading ? (
          <SkeletonKpiStrip count={5} isDesktop={isDesktop} />
        ) : (
        <View
          style={[
            styles.kpiGrid,
            !isDesktop && { flexDirection: 'column' },
          ]}
        >
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                VENTAS REGISTRADAS
              </Text>
              <Banknote size={14} color={theme.primary} />
            </View>
            <Text
              style={[
                styles.kpiValue,
                styles.tabularNums,
                { color: theme.textPrimary },
              ]}
              numberOfLines={1}
            >
              {formatMoney(resumen?.totalVentasPYG || 0, 'PYG')}
            </Text>
            <Text
              style={[styles.kpiMeta, styles.tabularNums, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              Hoy: {formatMoney(resumen?.ventasHoyPYG || 0, 'PYG')}
            </Text>
          </View>
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                CATÁLOGO ACTIVO
              </Text>
              <Package size={14} color={theme.textMuted} />
            </View>
            <Text
              style={[
                styles.kpiValue,
                styles.tabularNums,
                { color: theme.textPrimary },
              ]}
            >
              {productos.length}
            </Text>
            <Text style={[styles.kpiMeta, { color: theme.textSecondary }]}>
              {productos.length === 1
                ? 'Producto con seguimiento'
                : 'Productos con seguimiento'}
            </Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                ÚLTIMO INGRESO
              </Text>
              <ArrowDownLeft size={14} color={theme.success} />
            </View>
            {resumen?.ultimaEntrada ? (
              <>
                <Text
                  style={[
                    styles.kpiValue,
                    styles.tabularNums,
                    { color: theme.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  +
                  {formatMovementQuantity(
                    resumen.ultimaEntrada.cantidad,
                    resumen.ultimaEntrada.unidad
                  )}
                </Text>
                <Text
                  style={[styles.kpiMeta, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {resumen.ultimaEntrada.productoNombre} ·{' '}
                  {resumen.ultimaEntrada.fecha}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.kpiValue, { color: theme.textMuted }]}>
                  —
                </Text>
                <Text style={[styles.kpiMeta, { color: theme.textMuted }]}>
                  Sin ingresos registrados
                </Text>
              </>
            )}
          </View>

          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                ÚLTIMO EGRESO
              </Text>
              <ArrowUpRight size={14} color={theme.danger} />
            </View>
            {resumen?.ultimaSalida ? (
              <>
                <Text
                  style={[
                    styles.kpiValue,
                    styles.tabularNums,
                    { color: theme.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  -
                  {formatMovementQuantity(
                    resumen.ultimaSalida.cantidad,
                    resumen.ultimaSalida.unidad
                  )}
                </Text>
                <Text
                  style={[styles.kpiMeta, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {resumen.ultimaSalida.productoNombre}
                  {resumen.ultimaSalida.montoVenta &&
                  resumen.ultimaSalida.montoVenta > 0
                    ? ` · ${formatMoney(resumen.ultimaSalida.montoVenta, 'PYG')}`
                    : ` · ${resumen.ultimaSalida.fecha}`}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.kpiValue, { color: theme.textMuted }]}>
                  —
                </Text>
                <Text style={[styles.kpiMeta, { color: theme.textMuted }]}>
                  Sin egresos registrados
                </Text>
              </>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={stockBajoCount > 0 ? 0.75 : 1}
            onPress={() => {
              if (stockBajoCount > 0) {
                setFiltro((prev) => (prev === 'BAJO' ? 'TODOS' : 'BAJO'));
              }
            }}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.surface,
                borderColor:
                  filtro === 'BAJO'
                    ? theme.warning
                    : stockBajoCount > 0
                    ? theme.borderStrong
                    : theme.border,
              },
            ]}
          >
            <View style={styles.kpiHeader}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                ALERTAS DE STOCK
              </Text>
              {stockBajoCount > 0 ? (
                <AlertTriangle size={14} color={theme.warning} />
              ) : (
                <CheckCircle2 size={14} color={theme.success} />
              )}
            </View>
            <Text
              style={[
                styles.kpiValue,
                styles.tabularNums,
                {
                  color:
                    stockBajoCount > 0 ? theme.warning : theme.textPrimary,
                },
              ]}
            >
              {stockBajoCount}
            </Text>
            <Text style={[styles.kpiMeta, { color: theme.textSecondary }]}>
              {stockBajoCount > 0
                ? filtro === 'BAJO'
                  ? 'Filtro activo · Ver todos'
                  : 'Bajo mínimo · Clic para filtrar'
                : 'Niveles de stock en orden'}
            </Text>
          </TouchableOpacity>
        </View>
        )}

        {/* Barra de herramientas de tabla / inventario */}
        <View
          style={[
            styles.toolbarCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View
            style={[
              styles.toolbarTop,
              !isDesktop && { flexDirection: 'column', alignItems: 'stretch' },
            ]}
          >
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                },
              ]}
            >
              <Search size={15} color={theme.textMuted} />
              <TextInput
                value={busqueda}
                onChangeText={setBusqueda}
                placeholder="Buscar por nombre o categoría..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.searchInput,
                  webNoOutline,
                  { color: theme.textPrimary },
                ]}
              />
            </View>

            <View style={styles.toolbarRight}>
              <View
                style={[
                  styles.segmentedTrack,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.border,
                  },
                ]}
              >
                {(
                  [
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'PESO', label: 'Peso (kg/g)' },
                    { id: 'UNIDAD', label: 'Unidad' },
                    {
                      id: 'BAJO',
                      label:
                        stockBajoCount > 0
                          ? `Bajo (${stockBajoCount})`
                          : 'Stock bajo',
                    },
                  ] as { id: FiltroStock; label: string }[]
                ).map((tab) => {
                  const active = filtro === tab.id;
                  return (
                    <TouchableOpacity
                      key={tab.id}
                      onPress={() => setFiltro(tab.id)}
                      style={[
                        styles.segmentedBtn,
                        active && {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentedText,
                          {
                            color: active
                              ? theme.textPrimary
                              : theme.textSecondary,
                            fontWeight: active ? '700' : '500',
                          },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                onPress={() =>
                  setOrden((o) => (o === 'PRIORIDAD' ? 'AZ' : 'PRIORIDAD'))
                }
                style={[
                  styles.sortBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderStrong,
                  },
                ]}
              >
                <ArrowUpDown size={13} color={theme.textSecondary} />
                <Text
                  style={[styles.sortBtnText, { color: theme.textPrimary }]}
                >
                  {orden === 'PRIORIDAD' ? 'Prioridad' : 'A–Z'}
                </Text>
              </TouchableOpacity>

              {!isDesktop && (
                <TouchableOpacity
                  onPress={() => router.push('/stock-producto' as never)}
                  style={[
                    styles.sortBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.borderStrong,
                    },
                  ]}
                >
                  <PackagePlus size={13} color={theme.primary} />
                  <Text style={[styles.sortBtnText, { color: theme.primary }]}>
                    Nuevo
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Contenido Principal: Tabla Corporativa en Desktop / Lista Estructurada en Mobile */}
        {isLoading ? (
          <SkeletonTable rows={5} columns={6} isDesktop={isDesktop} />
        ) : productosFiltrados.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Package size={30} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No se encontraron productos
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Ajuste los filtros de búsqueda o registre un nuevo artículo en el
              catálogo.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/stock-producto' as never)}
              style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
            >
              <PackagePlus size={15} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Registrar Producto</Text>
            </TouchableOpacity>
          </View>
        ) : isDesktop ? (
          /* DESKTOP: TABLA CORPORATIVA */
          <View
            style={[
              styles.tableContainer,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.tableHeader,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.th,
                  { flex: 2.2, color: theme.textMuted },
                ]}
              >
                PRODUCTO
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 0.9, color: theme.textMuted },
                ]}
              >
                MEDIDA
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.3, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                EXISTENCIA
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.0, paddingLeft: 16, color: theme.textMuted },
                ]}
              >
                ESTADO
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.4, color: theme.textMuted },
                ]}
              >
                ÚLTIMO INGRESO
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.4, color: theme.textMuted },
                ]}
              >
                ÚLTIMO EGRESO
              </Text>
              <Text
                style={[
                  styles.th,
                  { width: 204, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                ACCIONES
              </Text>
            </View>

            {productosFiltrados.map((prod: ProductoStock, idx: number) => {
              const bajo = isStockBajo(prod);
              const sinStock = prod.stockActual <= 0;
              const isLast = idx === productosFiltrados.length - 1;

              const statusColor = sinStock
                ? theme.danger
                : bajo
                ? theme.warning
                : theme.success;
              const statusBg = sinStock
                ? theme.dangerSoft
                : bajo
                ? theme.warningSoft
                : theme.successSoft;
              const statusLabel = sinStock
                ? 'Sin stock'
                : bajo
                ? 'Stock bajo'
                : 'Disponible';

              return (
                <View
                  key={prod.id}
                  style={[
                    styles.tableRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.border,
                    },
                  ]}
                >
                  {/* Producto */}
                  <View style={{ flex: 2.2, paddingRight: 10 }}>
                    <Text
                      style={[styles.tdPrimary, { color: theme.textPrimary }]}
                      numberOfLines={1}
                    >
                      {prod.nombre}
                    </Text>
                    <Text
                      style={[styles.tdSecondary, { color: theme.textMuted }]}
                      numberOfLines={1}
                    >
                      {prod.categoria || 'General'}
                    </Text>
                  </View>

                  {/* Medida */}
                  <View style={{ flex: 0.9, alignItems: 'flex-start' }}>
                    <View
                      style={[
                        styles.unitTag,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitTagText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {prod.tipoMedida === 'PESO' ? 'kg / g' : 'Unidad'}
                      </Text>
                    </View>
                  </View>

                  {/* Existencia */}
                  <View style={{ flex: 1.3, alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.tdNumber,
                        styles.tabularNums,
                        {
                          color: sinStock
                            ? theme.danger
                            : bajo
                            ? theme.warning
                            : theme.textPrimary,
                        },
                      ]}
                    >
                      {formatStockQuantity(prod.stockActual, prod.tipoMedida)}
                    </Text>
                    {prod.stockMinimo > 0 && (
                      <Text
                        style={[
                          styles.tdSecondary,
                          styles.tabularNums,
                          { color: theme.textMuted },
                        ]}
                      >
                        Mín: {formatStockQuantity(prod.stockMinimo, prod.tipoMedida)}
                      </Text>
                    )}
                  </View>

                  {/* Estado */}
                  <View
                    style={{
                      flex: 1.0,
                      paddingLeft: 16,
                      alignItems: 'flex-start',
                    }}
                  >
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusBg },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: statusColor },
                        ]}
                      />
                      <Text
                        style={[styles.statusText, { color: statusColor }]}
                      >
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  {/* Último Ingreso */}
                  <View style={{ flex: 1.4, paddingRight: 8 }}>
                    {prod.ultimaEntradaCantidad !== undefined &&
                    prod.ultimaEntradaUnidad ? (
                      <>
                        <Text
                          style={[
                            styles.tdMovQty,
                            styles.tabularNums,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          +
                          {formatMovementQuantity(
                            prod.ultimaEntradaCantidad,
                            prod.ultimaEntradaUnidad
                          )}
                        </Text>
                        <Text
                          style={[
                            styles.tdSecondary,
                            { color: theme.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {prod.ultimaEntradaFecha || '—'}
                        </Text>
                      </>
                    ) : (
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        —
                      </Text>
                    )}
                  </View>

                  {/* Último Egreso */}
                  <View style={{ flex: 1.4, paddingRight: 8 }}>
                    {prod.ultimaSalidaCantidad !== undefined &&
                    prod.ultimaSalidaUnidad ? (
                      <>
                        <Text
                          style={[
                            styles.tdMovQty,
                            styles.tabularNums,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          -
                          {formatMovementQuantity(
                            prod.ultimaSalidaCantidad,
                            prod.ultimaSalidaUnidad
                          )}
                        </Text>
                        <Text
                          style={[
                            styles.tdSecondary,
                            { color: theme.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {prod.ultimaSalidaFecha || '—'}
                        </Text>
                      </>
                    ) : (
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        —
                      </Text>
                    )}
                  </View>

                  {/* Acciones */}
                  <View style={styles.tableActions}>
                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'ENTRADA')}
                      activeOpacity={0.75}
                      style={[
                        styles.rowActionBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                    >
                      <ArrowDownLeft size={13} color={theme.success} />
                      <Text
                        style={[
                          styles.rowActionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Ingreso
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'SALIDA')}
                      activeOpacity={0.75}
                      style={[
                        styles.rowActionBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                    >
                      <ArrowUpRight size={13} color={theme.danger} />
                      <Text
                        style={[
                          styles.rowActionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Egreso
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() =>
                        router.push(
                          `/stock-producto?productoId=${prod.id}` as never
                        )
                      }
                      activeOpacity={0.75}
                      style={[
                        styles.rowIconBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                      accessibilityLabel={`Editar ${prod.nombre}`}
                    >
                      <Pencil size={13} color={theme.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* MOBILE: LISTA COMPACTA CORPORATIVA */
          <View style={styles.mobileList}>
            {productosFiltrados.map((prod: ProductoStock) => {
              const bajo = isStockBajo(prod);
              const sinStock = prod.stockActual <= 0;
              const statusColor = sinStock
                ? theme.danger
                : bajo
                ? theme.warning
                : theme.success;
              const statusBg = sinStock
                ? theme.dangerSoft
                : bajo
                ? theme.warningSoft
                : theme.successSoft;
              const statusLabel = sinStock
                ? 'Sin stock'
                : bajo
                ? 'Stock bajo'
                : 'Disponible';

              return (
                <View
                  key={prod.id}
                  style={[
                    styles.mobileCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.mobileCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.tdPrimary,
                          { color: theme.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {prod.nombre}
                      </Text>
                      <Text
                        style={[styles.tdSecondary, { color: theme.textMuted }]}
                      >
                        {prod.categoria || 'General'} ·{' '}
                        {prod.tipoMedida === 'PESO' ? 'kg / g' : 'Unidad'}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 3 }}>
                      <Text
                        style={[
                          styles.mobileStockNum,
                          styles.tabularNums,
                          {
                            color: sinStock
                              ? theme.danger
                              : bajo
                              ? theme.warning
                              : theme.textPrimary,
                          },
                        ]}
                      >
                        {formatStockQuantity(prod.stockActual, prod.tipoMedida)}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusBg },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: statusColor },
                          ]}
                        />
                        <Text
                          style={[styles.statusText, { color: statusColor }]}
                        >
                          {statusLabel}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.mobileMovStrip,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.mobileMovText,
                        styles.tabularNums,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      Últ. ingreso:{' '}
                      <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                        {prod.ultimaEntradaCantidad !== undefined &&
                        prod.ultimaEntradaUnidad
                          ? `+${formatMovementQuantity(
                              prod.ultimaEntradaCantidad,
                              prod.ultimaEntradaUnidad
                            )}`
                          : '—'}
                      </Text>
                    </Text>
                    <Text
                      style={[
                        styles.mobileMovText,
                        styles.tabularNums,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      Últ. egreso:{' '}
                      <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                        {prod.ultimaSalidaCantidad !== undefined &&
                        prod.ultimaSalidaUnidad
                          ? `-${formatMovementQuantity(
                              prod.ultimaSalidaCantidad,
                              prod.ultimaSalidaUnidad
                            )}`
                          : '—'}
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.mobileCardActions}>
                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'ENTRADA')}
                      style={[
                        styles.mobileCardBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                    >
                      <ArrowDownLeft size={14} color={theme.success} />
                      <Text
                        style={[
                          styles.rowActionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Ingreso
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'SALIDA')}
                      style={[
                        styles.mobileCardBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                    >
                      <ArrowUpRight size={14} color={theme.danger} />
                      <Text
                        style={[
                          styles.rowActionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Egreso
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        router.push(
                          `/stock-producto?productoId=${prod.id}` as never
                        )
                      }
                      style={[
                        styles.rowIconBtn,
                        {
                          height: 36,
                          width: 36,
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                    >
                      <Pencil size={14} color={theme.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabularNums: { fontVariant: ['tabular-nums'] },
  topBar: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  topBarLeft: { gap: 2 },
  topTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  topSubtitle: { fontSize: 12, fontWeight: '500' },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  headerOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  headerOutlineBtnText: { fontSize: 12, fontWeight: '600' },
  headerPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  headerPrimaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 100,
    gap: SPACING.md,
  },
  mobileActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mobilePrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  mobilePrimaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  mobileOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  mobileOutlineBtnText: { fontSize: 13, fontWeight: '600' },
  kpiGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 4,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  kpiMeta: {
    fontSize: 11,
    fontWeight: '500',
  },
  toolbarCard: {
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  toolbarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 13, padding: 0 },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  segmentedTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 2,
  },
  segmentedBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentedText: { fontSize: 12 },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  sortBtnText: { fontSize: 12, fontWeight: '600' },
  tableContainer: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  tdPrimary: { fontSize: 14, fontWeight: '600' },
  tdSecondary: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  tdNumber: { fontSize: 14, fontWeight: '700' },
  tdMovQty: { fontSize: 12, fontWeight: '600' },
  unitTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  unitTagText: { fontSize: 11, fontWeight: '600' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '600' },
  tableActions: {
    width: 204,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  rowActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 30,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  rowActionText: { fontSize: 11, fontWeight: '600' },
  rowIconBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    padding: SPACING.xxl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center', maxWidth: 340 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    marginTop: 6,
  },
  emptyBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  mobileList: { gap: 10 },
  mobileCard: {
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 10,
  },
  mobileCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  mobileStockNum: { fontSize: 18, fontWeight: '700' },
  mobileMovStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 8,
  },
  mobileMovText: { fontSize: 11, flex: 1 },
  mobileCardActions: { flexDirection: 'row', gap: 8 },
  mobileCardBtn: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  errorBannerTitle: { fontSize: 13, fontWeight: '700' },
  errorBannerSub: { fontSize: 12, marginTop: 2 },
  retryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  retryBtnText: { fontSize: 12, fontWeight: '600' },
});
