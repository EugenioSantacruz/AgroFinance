import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Plus,
  Search,
  Trash2,
} from 'lucide-react-native';
import {
  ConfirmModal,
  SkeletonTable,
  SyncStatus,
} from '../../src/components/ui';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import { useBreakpoint } from '../../src/hooks/useBreakpoint';
import {
  useAnularMovimientoStock,
  useStockDashboard,
} from '../../src/hooks/useStock';
import { MovimientoStock } from '../../src/types/stock';
import {
  formatMovementQuantity,
  formatStockQuantity,
} from '../../src/utils/stock';
import { formatMoney } from '../../src/utils/formatters';
import { getTodayDDMMYYYY } from '../../src/utils/dates';

type FiltroTipo = 'TODOS' | 'ENTRADA' | 'SALIDA';
type FiltroFecha = 'HOY' | '7D' | 'TODOS';

const webNoOutline =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {};

function parseDDMMYYYYToTime(str: string): number | null {
  const parts = str.split('-');
  if (parts.length !== 3) return null;
  const d = Number(parts[0]);
  const m = Number(parts[1]);
  const y = Number(parts[2]);
  if (!d || !m || !y) return null;
  return new Date(y, m - 1, d).getTime();
}

export default function StockHistorialScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isDesktop, contentMaxWidth } = useBreakpoint();
  const { data, isLoading, isRefetching, refetch } = useStockDashboard();
  const anularMutation = useAnularMovimientoStock();

  const [tipoFiltro, setTipoFiltro] = useState<FiltroTipo>('TODOS');
  const [fechaFiltro, setFechaFiltro] = useState<FiltroFecha>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [movPendienteAnular, setMovPendienteAnular] =
    useState<MovimientoStock | null>(null);
  const [errorModalMsg, setErrorModalMsg] = useState<string | null>(null);

  const productosMap = useMemo(() => {
    const map = new Map<string, 'UNIDAD' | 'PESO'>();
    (data?.productos || []).forEach((p) => map.set(p.id, p.tipoMedida));
    return map;
  }, [data?.productos]);

  const movimientosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const hoyStr = getTodayDDMMYYYY();
    const now = new Date();
    const hoyStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const hace7Dias = hoyStart - 6 * 24 * 60 * 60 * 1000;

    return (data?.movimientos || []).filter((m) => {
      if (tipoFiltro !== 'TODOS' && m.tipo !== tipoFiltro) return false;
      if (fechaFiltro === 'HOY' && m.fecha !== hoyStr) return false;
      if (fechaFiltro === '7D') {
        const t = parseDDMMYYYYToTime(m.fecha);
        if (t === null || t < hace7Dias) return false;
      }
      if (!q) return true;
      return (
        m.productoNombre.toLowerCase().includes(q) ||
        (m.nota || '').toLowerCase().includes(q)
      );
    });
  }, [data?.movimientos, tipoFiltro, fechaFiltro, busqueda]);

  const totalVentasFiltradas = useMemo(() => {
    return movimientosFiltrados.reduce((sum, m) => {
      if (m.anulado || m.tipo !== 'SALIDA') return sum;
      return sum + (Number(m.montoVenta) || 0);
    }, 0);
  }, [movimientosFiltrados]);

  const confirmarAnulacion = (mov: MovimientoStock) => {
    setMovPendienteAnular(mov);
  };

  const ejecutarAnulacionConfirmada = () => {
    if (!movPendienteAnular) return;
    anularMutation.mutate(
      { movimientoId: movPendienteAnular.id },
      {
        onSuccess: () => {
          setMovPendienteAnular(null);
        },
        onError: (err) => {
          const msg = err instanceof Error ? err.message : String(err);
          setMovPendienteAnular(null);
          setErrorModalMsg(msg);
        },
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.topBarLeft}>
          <Text style={[styles.topTitle, { color: theme.textPrimary }]}>
            Registro de Movimientos
          </Text>
          <Text style={[styles.topSubtitle, { color: theme.textMuted }]}>
            {movimientosFiltrados.length}{' '}
            {movimientosFiltrados.length === 1
              ? 'operación registrada'
              : 'operaciones registradas'}
            {totalVentasFiltradas > 0
              ? ` · Ventas: ${formatMoney(totalVentasFiltradas, 'PYG')}`
              : ''}
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <SyncStatus isSyncing={isRefetching} />
          {isDesktop && (
            <TouchableOpacity
              onPress={() => router.push('/stock-movimiento' as never)}
              activeOpacity={0.85}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            >
              <Plus size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Registrar Movimiento</Text>
            </TouchableOpacity>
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
        {/* Barra de Filtros */}
        <View
          style={[
            styles.toolbarCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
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
              placeholder="Buscar por producto o referencia..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                webNoOutline,
                { color: theme.textPrimary },
              ]}
            />
          </View>

          <View style={styles.filtersRowWrap}>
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
                  { id: 'ENTRADA', label: 'Ingresos' },
                  { id: 'SALIDA', label: 'Egresos' },
                ] as { id: FiltroTipo; label: string }[]
              ).map((c) => {
                const active = tipoFiltro === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setTipoFiltro(c.id)}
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
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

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
                  { id: 'HOY', label: 'Hoy' },
                  { id: '7D', label: 'Últimos 7 días' },
                  { id: 'TODOS', label: 'Histórico' },
                ] as { id: FiltroFecha; label: string }[]
              ).map((f) => {
                const active = fechaFiltro === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setFechaFiltro(f.id)}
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
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {isLoading ? (
          <SkeletonTable rows={5} columns={6} isDesktop={isDesktop} />
        ) : movimientosFiltrados.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <History size={28} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Sin movimientos registrados
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Los ingresos y egresos de mercadería aparecerán listados en este
              registro.
            </Text>
          </View>
        ) : isDesktop ? (
          /* DESKTOP: TABLA DE AUDITORÍA */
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
              <Text style={[styles.th, { flex: 1.2, color: theme.textMuted }]}>
                FECHA / HORA
              </Text>
              <Text style={[styles.th, { flex: 0.9, color: theme.textMuted }]}>
                TIPO
              </Text>
              <Text style={[styles.th, { flex: 1.8, color: theme.textMuted }]}>
                PRODUCTO
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.1, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                CANTIDAD
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.2, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                SALDO RESULTANTE
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.1, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                VENTA (GS.)
              </Text>
              <Text
                style={[
                  styles.th,
                  { flex: 1.4, paddingLeft: 16, color: theme.textMuted },
                ]}
              >
                OBSERVACIÓN
              </Text>
              <Text
                style={[
                  styles.th,
                  { width: 64, textAlign: 'right', color: theme.textMuted },
                ]}
              >
                ACCIÓN
              </Text>
            </View>

            {movimientosFiltrados.map((mov, idx) => {
              const esEntrada = mov.tipo === 'ENTRADA';
              const esAnulado = Boolean(mov.anulado);
              const accentColor = esAnulado
                ? theme.textMuted
                : esEntrada
                ? theme.success
                : theme.danger;
              const badgeBg = esAnulado
                ? theme.surfaceMuted
                : esEntrada
                ? theme.successSoft
                : theme.dangerSoft;
              const tipoMedida =
                productosMap.get(mov.productoId) ||
                (mov.unidad === 'unidad' ? 'UNIDAD' : 'PESO');
              const isLast = idx === movimientosFiltrados.length - 1;
              const strikeStyle = esAnulado
                ? ({ textDecorationLine: 'line-through', opacity: 0.6 } as const)
                : undefined;

              return (
                <View
                  key={mov.id}
                  style={[
                    styles.tableRow,
                    esAnulado && { opacity: 0.65 },
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1.2 }}>
                    <Text
                      style={[
                        styles.tdPrimary,
                        styles.tabularNums,
                        strikeStyle,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {mov.fecha}
                    </Text>
                    <Text
                      style={[
                        styles.tdSecondary,
                        styles.tabularNums,
                        { color: theme.textMuted },
                      ]}
                    >
                      {mov.hora}
                    </Text>
                  </View>

                  <View style={{ flex: 0.9, alignItems: 'flex-start' }}>
                    <View
                      style={[styles.typeBadge, { backgroundColor: badgeBg }]}
                    >
                      {!esAnulado &&
                        (esEntrada ? (
                          <ArrowDownLeft size={11} color={accentColor} />
                        ) : (
                          <ArrowUpRight size={11} color={accentColor} />
                        ))}
                      <Text
                        style={[styles.typeBadgeText, { color: accentColor }]}
                      >
                        {esAnulado
                          ? 'ANULADO'
                          : esEntrada
                          ? 'INGRESO'
                          : 'EGRESO'}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flex: 1.8, paddingRight: 10 }}>
                    <Text
                      style={[
                        styles.tdPrimary,
                        strikeStyle,
                        { color: theme.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {mov.productoNombre}
                    </Text>
                  </View>

                  <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.tdQty,
                        styles.tabularNums,
                        strikeStyle,
                        { color: accentColor },
                      ]}
                    >
                      {esEntrada ? '+' : '-'}
                      {formatMovementQuantity(mov.cantidad, mov.unidad)}
                    </Text>
                  </View>

                  <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.tdPrimary,
                        styles.tabularNums,
                        strikeStyle,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {formatStockQuantity(mov.stockResultante, tipoMedida)}
                    </Text>
                  </View>

                  <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.tdPrimary,
                        styles.tabularNums,
                        strikeStyle,
                        {
                          color:
                            mov.montoVenta && mov.montoVenta > 0
                              ? theme.textPrimary
                              : theme.textMuted,
                        },
                      ]}
                    >
                      {mov.montoVenta && mov.montoVenta > 0
                        ? formatMoney(mov.montoVenta, 'PYG')
                        : '—'}
                    </Text>
                  </View>

                  <View style={{ flex: 1.4, paddingLeft: 16 }}>
                    <Text
                      style={[styles.tdSecondary, { color: theme.textSecondary }]}
                      numberOfLines={2}
                    >
                      {mov.nota || '—'}
                    </Text>
                  </View>

                  <View style={{ width: 64, alignItems: 'flex-end' }}>
                    {!esAnulado && (
                      <TouchableOpacity
                        disabled={anularMutation.isPending}
                        onPress={() => confirmarAnulacion(mov)}
                        style={[
                          styles.deleteBtn,
                          {
                            backgroundColor: theme.surface,
                            borderColor: theme.borderStrong,
                          },
                        ]}
                        accessibilityLabel="Anular movimiento"
                      >
                        {anularMutation.isPending &&
                        anularMutation.variables?.movimientoId === mov.id ? (
                          <ActivityIndicator size="small" color={theme.primary} />
                        ) : (
                          <Trash2 size={13} color={theme.textSecondary} />
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* MOBILE: LISTA COMPACTA */
          <View style={styles.list}>
            {movimientosFiltrados.map((mov) => {
              const esEntrada = mov.tipo === 'ENTRADA';
              const esAnulado = Boolean(mov.anulado);
              const accentColor = esAnulado
                ? theme.textMuted
                : esEntrada
                ? theme.success
                : theme.danger;
              const badgeBg = esAnulado
                ? theme.surfaceMuted
                : esEntrada
                ? theme.successSoft
                : theme.dangerSoft;
              const tipoMedida =
                productosMap.get(mov.productoId) ||
                (mov.unidad === 'unidad' ? 'UNIDAD' : 'PESO');
              const strikeStyle = esAnulado
                ? ({ textDecorationLine: 'line-through', opacity: 0.6 } as const)
                : undefined;
              return (
                <View
                  key={mov.id}
                  style={[
                    styles.movCard,
                    esAnulado && { opacity: 0.65 },
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.movInfo}>
                    <View style={styles.movTopLine}>
                      <View style={styles.movTitleWrap}>
                        <View
                          style={[
                            styles.typeBadge,
                            { backgroundColor: badgeBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.typeBadgeText,
                              { color: accentColor },
                            ]}
                          >
                            {esAnulado
                              ? 'ANULADO'
                              : esEntrada
                              ? 'INGRESO'
                              : 'EGRESO'}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.movProdName,
                            strikeStyle,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {mov.productoNombre}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.movQty,
                          styles.tabularNums,
                          strikeStyle,
                          { color: accentColor },
                        ]}
                      >
                        {esEntrada ? '+' : '-'}
                        {formatMovementQuantity(mov.cantidad, mov.unidad)}
                      </Text>
                    </View>

                    <View style={styles.movMetaRow}>
                      <Text
                        style={[
                          styles.movMeta,
                          styles.tabularNums,
                          { color: theme.textMuted },
                        ]}
                      >
                        {mov.fecha} · {mov.hora}
                      </Text>
                      <Text
                        style={[
                          styles.movResultante,
                          styles.tabularNums,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {mov.montoVenta && mov.montoVenta > 0
                          ? `${formatMoney(mov.montoVenta, 'PYG')} · `
                          : ''}
                        Saldo:{' '}
                        {formatStockQuantity(mov.stockResultante, tipoMedida)}
                      </Text>
                    </View>

                    {mov.nota ? (
                      <Text
                        style={[
                          styles.movNota,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {mov.nota}
                      </Text>
                    ) : null}
                  </View>

                  {!esAnulado && (
                    <TouchableOpacity
                      disabled={anularMutation.isPending}
                      onPress={() => confirmarAnulacion(mov)}
                      style={[
                        styles.deleteBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.borderStrong,
                        },
                      ]}
                      accessibilityLabel="Anular movimiento"
                    >
                      {anularMutation.isPending &&
                      anularMutation.variables?.movimientoId === mov.id ? (
                        <ActivityIndicator size="small" color={theme.primary} />
                      ) : (
                        <Trash2 size={14} color={theme.textSecondary} />
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ConfirmModal
        visible={Boolean(movPendienteAnular)}
        title="Anular movimiento"
        message={
          movPendienteAnular
            ? `¿Anular ${
                movPendienteAnular.tipo === 'ENTRADA' ? 'ingreso' : 'egreso'
              } de ${formatMovementQuantity(
                movPendienteAnular.cantidad,
                movPendienteAnular.unidad
              )} en "${
                movPendienteAnular.productoNombre
              }"? Se revertirá el saldo en inventario.`
            : ''
        }
        tone="danger"
        confirmLabel="Anular movimiento"
        loading={anularMutation.isPending}
        onConfirm={ejecutarAnulacionConfirmada}
        onCancel={() => setMovPendienteAnular(null)}
      />

      <ConfirmModal
        visible={Boolean(errorModalMsg)}
        title="No se pudo anular"
        message={errorModalMsg || ''}
        tone="danger"
        onCancel={() => setErrorModalMsg(null)}
      />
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
    gap: 10,
  },
  topBarLeft: { gap: 2 },
  topTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  topSubtitle: { fontSize: 12, fontWeight: '500' },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 100,
    gap: SPACING.md,
  },
  toolbarCard: {
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 13, padding: 0 },
  filtersRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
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
    paddingVertical: 11,
  },
  tdPrimary: { fontSize: 13, fontWeight: '600' },
  tdSecondary: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  tdQty: { fontSize: 13, fontWeight: '700' },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  typeBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  emptyCard: {
    padding: SPACING.xxl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center', maxWidth: 340 },
  list: { gap: 8 },
  movCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  movInfo: { flex: 1, gap: 4 },
  movTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  movTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  movProdName: { fontSize: 14, fontWeight: '600', flex: 1 },
  movQty: { fontSize: 14, fontWeight: '700' },
  movMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  movMeta: { fontSize: 11, fontWeight: '500' },
  movResultante: { fontSize: 11, fontWeight: '600' },
  movNota: { fontSize: 11, marginTop: 2 },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
