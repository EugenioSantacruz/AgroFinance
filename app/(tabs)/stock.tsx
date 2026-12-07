import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
  Scale,
  Search,
} from 'lucide-react-native';
import { SkeletonBox, SyncStatus } from '../../src/components/ui';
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

type FiltroStock = 'TODOS' | 'PESO' | 'UNIDAD' | 'BAJO';
type OrdenStock = 'PRIORIDAD' | 'AZ';

export default function StockDashboardScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isDesktop, contentMaxWidth } = useBreakpoint();
  const { data, isLoading, isRefetching, refetch } = useStockDashboard();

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
    router.push(`/(tabs)/stock-movimiento?${params.toString()}` as never);
  };

  const stockBajoCount = resumen?.productosStockBajo ?? 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.topBarLeft}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.brandDot,
                { backgroundColor: theme.primarySoft },
              ]}
            >
              <Package size={18} color={theme.primary} />
            </View>
            <View>
              <Text style={[styles.topTitle, { color: theme.textPrimary }]}>
                Control de Stock
              </Text>
              <Text style={[styles.topSubtitle, { color: theme.textMuted }]}>
                {productos.length}{' '}
                {productos.length === 1
                  ? 'producto activo'
                  : 'productos activos'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.topBarRight}>
          <SyncStatus isSyncing={isRefetching} />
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
        {/* 1. ACCIONES PROTAGONISTAS: Entrada / Salida (50% / 50%) */}
        <View style={styles.heroActionsRow}>
          <TouchableOpacity
            onPress={() => abrirMovimiento(undefined, 'ENTRADA')}
            activeOpacity={0.86}
            style={[styles.heroActionBtn, { backgroundColor: theme.success }]}
          >
            <View style={styles.heroActionIconBox}>
              <ArrowDownLeft size={22} color={theme.success} strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroActionTitle}>+ Registrar Entrada</Text>
              <Text style={styles.heroActionSub}>Sumar mercadería</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => abrirMovimiento(undefined, 'SALIDA')}
            activeOpacity={0.86}
            style={[styles.heroActionBtn, { backgroundColor: theme.danger }]}
          >
            <View style={styles.heroActionIconBox}>
              <ArrowUpRight size={22} color={theme.danger} strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroActionTitle}>- Registrar Salida</Text>
              <Text style={styles.heroActionSub}>Descontar venta / uso</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. RESUMEN DE ÚLTIMOS MOVIMIENTOS Y ALERTAS */}
        <View
          style={[
            styles.summaryGrid,
            !isDesktop && { flexDirection: 'column' },
          ]}
        >
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderLeftColor: theme.success,
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                ÚLTIMA ENTRADA
              </Text>
              <ArrowDownLeft size={15} color={theme.success} />
            </View>
            {resumen?.ultimaEntrada ? (
              <>
                <Text
                  style={[styles.summaryBigValue, { color: theme.success }]}
                  numberOfLines={1}
                >
                  +
                  {formatMovementQuantity(
                    resumen.ultimaEntrada.cantidad,
                    resumen.ultimaEntrada.unidad
                  )}
                </Text>
                <Text
                  style={[styles.summaryDetail, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {resumen.ultimaEntrada.productoNombre}
                </Text>
                <Text style={[styles.summaryTime, { color: theme.textMuted }]}>
                  {resumen.ultimaEntrada.fecha} · {resumen.ultimaEntrada.hora}
                </Text>
              </>
            ) : (
              <Text style={[styles.summaryEmpty, { color: theme.textMuted }]}>
                Sin entradas aún
              </Text>
            )}
          </View>

          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderLeftColor: theme.danger,
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                ÚLTIMA SALIDA
              </Text>
              <ArrowUpRight size={15} color={theme.danger} />
            </View>
            {resumen?.ultimaSalida ? (
              <>
                <Text
                  style={[styles.summaryBigValue, { color: theme.danger }]}
                  numberOfLines={1}
                >
                  -
                  {formatMovementQuantity(
                    resumen.ultimaSalida.cantidad,
                    resumen.ultimaSalida.unidad
                  )}
                </Text>
                <Text
                  style={[styles.summaryDetail, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {resumen.ultimaSalida.productoNombre}
                </Text>
                <Text style={[styles.summaryTime, { color: theme.textMuted }]}>
                  {resumen.ultimaSalida.fecha} · {resumen.ultimaSalida.hora}
                </Text>
              </>
            ) : (
              <Text style={[styles.summaryEmpty, { color: theme.textMuted }]}>
                Sin salidas aún
              </Text>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={stockBajoCount > 0 ? 0.75 : 1}
            onPress={() => {
              if (stockBajoCount > 0) setFiltro('BAJO');
            }}
            style={[
              styles.summaryCard,
              {
                backgroundColor:
                  stockBajoCount > 0 ? theme.warningSoft : theme.surface,
                borderColor:
                  stockBajoCount > 0 ? theme.warning : theme.border,
                borderLeftColor:
                  stockBajoCount > 0 ? theme.warning : theme.primary,
                borderLeftWidth: 4,
              },
            ]}
          >
            <View style={styles.summaryHeader}>
              <Text
                style={[
                  styles.summaryLabel,
                  {
                    color:
                      stockBajoCount > 0 ? theme.warning : theme.textMuted,
                  },
                ]}
              >
                ESTADO DEL STOCK
              </Text>
              {stockBajoCount > 0 ? (
                <AlertTriangle size={15} color={theme.warning} />
              ) : (
                <CheckCircle2 size={15} color={theme.primary} />
              )}
            </View>
            <Text
              style={[
                styles.summaryBigValue,
                {
                  color:
                    stockBajoCount > 0 ? theme.warning : theme.textPrimary,
                },
              ]}
            >
              {stockBajoCount > 0
                ? `${stockBajoCount} con stock bajo`
                : 'Todo en orden'}
            </Text>
            <Text
              style={[
                styles.summaryTime,
                {
                  color:
                    stockBajoCount > 0 ? theme.warning : theme.textMuted,
                },
              ]}
            >
              {stockBajoCount > 0
                ? 'Tocá para filtrar los productos bajos'
                : `${productos.length} ${
                    productos.length === 1
                      ? 'producto disponible'
                      : 'productos disponibles'
                  }`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 3. ENCABEZADO DE INVENTARIO + BOTÓN NUEVO PRODUCTO + BUSCADOR */}
        <View style={styles.inventoryHeaderRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Inventario Actual
            </Text>
            <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
              Stock disponible por producto
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/stock-producto' as never)}
            activeOpacity={0.85}
            style={[
              styles.addProductCta,
              {
                backgroundColor: theme.primarySoft,
                borderColor: theme.primary,
              },
            ]}
          >
            <PackagePlus size={16} color={theme.primary} />
            <Text style={[styles.addProductCtaText, { color: theme.primary }]}>
              + Nuevo Producto
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterSection}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Search size={17} color={theme.textMuted} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar mercadería..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { color: theme.textPrimary }]}
            />
          </View>

          <View style={styles.filterChipsWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {(
                [
                  { id: 'TODOS', label: 'Todos' },
                  { id: 'PESO', label: 'Por Peso (kg / g)' },
                  { id: 'UNIDAD', label: 'Por Unidad' },
                  {
                    id: 'BAJO',
                    label:
                      stockBajoCount > 0
                        ? `Stock Bajo (${stockBajoCount})`
                        : 'Stock Bajo',
                  },
                ] as { id: FiltroStock; label: string }[]
              ).map((chip) => {
                const active = filtro === chip.id;
                return (
                  <TouchableOpacity
                    key={chip.id}
                    onPress={() => setFiltro(chip.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.primary : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              onPress={() =>
                setOrden((o) => (o === 'PRIORIDAD' ? 'AZ' : 'PRIORIDAD'))
              }
              style={[
                styles.sortBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <ArrowUpDown size={13} color={theme.textSecondary} />
              <Text
                style={[styles.sortBtnText, { color: theme.textSecondary }]}
              >
                {orden === 'PRIORIDAD' ? 'Urgentes primero' : 'Orden A–Z'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. INVENTARIO ACTUAL */}
        {isLoading || isRefetching ? (
          <View style={styles.productsGrid}>
            {[1, 2, 3].map((k) => (
              <View
                key={k}
                style={[
                  styles.productCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <SkeletonBox width="45%" height={18} />
                <SkeletonBox width="35%" height={32} />
                <SkeletonBox width="100%" height={44} borderRadius={10} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <SkeletonBox width="100%" height={44} borderRadius={10} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SkeletonBox width="100%" height={44} borderRadius={10} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : productosFiltrados.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Package size={36} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No hay productos para mostrar
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Agregá tu primer producto para empezar a controlar entradas y
              salidas.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/stock-producto' as never)}
              style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
            >
              <PackagePlus size={16} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Crear Producto</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={[
              styles.productsGrid,
              isDesktop && styles.productsGridDesktop,
            ]}
          >
            {productosFiltrados.map((prod: ProductoStock) => {
              const bajo = isStockBajo(prod);
              const sinStock = prod.stockActual <= 0;
              const statusColor = sinStock
                ? theme.danger
                : bajo
                ? theme.warning
                : theme.primary;

              return (
                <View
                  key={prod.id}
                  style={[
                    styles.productCard,
                    isDesktop && styles.productCardDesktop,
                    {
                      backgroundColor: theme.surface,
                      borderColor: bajo
                        ? theme.warning
                        : sinStock
                        ? theme.danger
                        : theme.border,
                    },
                  ]}
                >
                  <View style={styles.productHeader}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.productName,
                          { color: theme.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {prod.nombre}
                      </Text>
                      <Text
                        style={[
                          styles.productCategory,
                          { color: theme.textMuted },
                        ]}
                      >
                        {prod.categoria || 'General'}
                      </Text>
                    </View>

                    <View style={styles.cardHeaderRight}>
                      <View
                        style={[
                          styles.measureBadge,
                          { backgroundColor: theme.surfaceMuted },
                        ]}
                      >
                        {prod.tipoMedida === 'PESO' ? (
                          <Scale size={12} color={theme.textSecondary} />
                        ) : (
                          <Package size={12} color={theme.textSecondary} />
                        )}
                        <Text
                          style={[
                            styles.measureBadgeText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {prod.tipoMedida === 'PESO' ? 'kg / g' : 'Unidad'}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() =>
                          router.push(
                            `/(tabs)/stock-producto?productoId=${prod.id}` as never
                          )
                        }
                        style={[
                          styles.editIconBtn,
                          { backgroundColor: theme.surfaceMuted },
                        ]}
                        accessibilityLabel={`Editar ${prod.nombre}`}
                      >
                        <Pencil size={13} color={theme.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.protagonistRow}>
                    <View>
                      <Text
                        style={[styles.stockCaption, { color: theme.textMuted }]}
                      >
                        DISPONIBLE AHORA
                        {prod.stockMinimo > 0
                          ? ` · Mín: ${formatStockQuantity(
                              prod.stockMinimo,
                              prod.tipoMedida
                            )}`
                          : ''}
                      </Text>
                      <Text
                        style={[
                          styles.stockHeroNumber,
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
                    </View>

                    {(bajo || sinStock) && (
                      <View
                        style={[
                          styles.alertPill,
                          {
                            backgroundColor: sinStock
                              ? theme.dangerSoft
                              : theme.warningSoft,
                          },
                        ]}
                      >
                        <AlertTriangle size={12} color={statusColor} />
                        <Text
                          style={[styles.alertPillText, { color: statusColor }]}
                        >
                          {sinStock ? 'Sin stock' : 'Stock bajo'}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View
                    style={[
                      styles.lastMovsContainer,
                      { backgroundColor: theme.surfaceMuted },
                    ]}
                  >
                    <View style={styles.lastMovItem}>
                      <ArrowDownLeft size={13} color={theme.success} />
                      <Text
                        style={[
                          styles.lastMovText,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        Entrada:{' '}
                        <Text
                          style={{ fontWeight: '800', color: theme.textPrimary }}
                        >
                          {prod.ultimaEntradaCantidad !== undefined &&
                          prod.ultimaEntradaUnidad
                            ? `+${formatMovementQuantity(
                                prod.ultimaEntradaCantidad,
                                prod.ultimaEntradaUnidad
                              )}`
                            : '—'}
                        </Text>
                        {prod.ultimaEntradaFecha
                          ? ` (${prod.ultimaEntradaFecha})`
                          : ''}
                      </Text>
                    </View>

                    <View style={styles.lastMovItem}>
                      <ArrowUpRight size={13} color={theme.danger} />
                      <Text
                        style={[
                          styles.lastMovText,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        Salida:{' '}
                        <Text
                          style={{ fontWeight: '800', color: theme.textPrimary }}
                        >
                          {prod.ultimaSalidaCantidad !== undefined &&
                          prod.ultimaSalidaUnidad
                            ? `-${formatMovementQuantity(
                                prod.ultimaSalidaCantidad,
                                prod.ultimaSalidaUnidad
                              )}`
                            : '—'}
                        </Text>
                        {prod.ultimaSalidaFecha
                          ? ` (${prod.ultimaSalidaFecha})`
                          : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'ENTRADA')}
                      activeOpacity={0.8}
                      style={[
                        styles.cardActionBtn,
                        {
                          backgroundColor: theme.successSoft,
                          borderColor: theme.success,
                        },
                      ]}
                    >
                      <ArrowDownLeft size={16} color={theme.success} />
                      <Text
                        style={[
                          styles.cardActionText,
                          { color: theme.success },
                        ]}
                      >
                        + Entrada
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => abrirMovimiento(prod.id, 'SALIDA')}
                      activeOpacity={0.8}
                      style={[
                        styles.cardActionBtn,
                        {
                          backgroundColor: theme.dangerSoft,
                          borderColor: theme.danger,
                        },
                      ]}
                    >
                      <ArrowUpRight size={16} color={theme.danger} />
                      <Text
                        style={[
                          styles.cardActionText,
                          { color: theme.danger },
                        ]}
                      >
                        - Salida
                      </Text>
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
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  topBarLeft: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandDot: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 18, fontWeight: '900', letterSpacing: -0.2 },
  topSubtitle: { fontSize: 12, fontWeight: '600' },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newProductBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  newProductBtnText: { fontSize: 12, fontWeight: '700' },
  inventoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  sectionSub: { fontSize: 12, fontWeight: '600' },
  addProductCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  addProductCtaText: { fontSize: 13, fontWeight: '800' },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 110,
    gap: SPACING.lg,
  },
  heroActionsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  heroActionBtn: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  heroActionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActionTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  heroActionSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  summaryCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  summaryBigValue: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  summaryDetail: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  summaryEmpty: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  filterSection: { gap: SPACING.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  filterChipsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  sortBtnText: { fontSize: 12, fontWeight: '700' },
  cardHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editIconBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerState: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  stateText: { fontSize: 13, fontWeight: '600' },
  emptyCard: {
    padding: SPACING.xxl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 340 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  emptyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  productsGrid: { gap: SPACING.md },
  productsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  productCard: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 14,
  },
  productCardDesktop: {
    width: '48.8%',
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  productName: { fontSize: 16, fontWeight: '800' },
  productCategory: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  measureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  measureBadgeText: { fontSize: 11, fontWeight: '700' },
  protagonistRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  stockCaption: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  stockHeroNumber: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 2,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  alertPillText: { fontSize: 11, fontWeight: '800' },
  lastMovsContainer: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  lastMovItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lastMovText: { fontSize: 12, fontWeight: '500', flex: 1 },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  cardActionText: { fontSize: 13, fontWeight: '800' },
});
