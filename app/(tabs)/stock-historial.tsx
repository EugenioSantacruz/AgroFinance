import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { SkeletonList, SyncStatus } from '../../src/components/ui';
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
import { getTodayDDMMYYYY } from '../../src/utils/dates';

type FiltroTipo = 'TODOS' | 'ENTRADA' | 'SALIDA';
type FiltroFecha = 'HOY' | '7D' | 'TODOS';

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

  const confirmarAnulacion = (mov: MovimientoStock) => {
    const ejecutar = () => {
      anularMutation.mutate(
        { movimientoId: mov.id },
        {
          onError: (err) => {
            const msg = err instanceof Error ? err.message : String(err);
            if (Platform.OS === 'web') {
              window.alert(msg);
            } else {
              Alert.alert('No se pudo anular', msg);
            }
          },
        }
      );
    };

    const mensaje = `¿Anular ${mov.tipo.toLowerCase()} de ${formatMovementQuantity(
      mov.cantidad,
      mov.unidad
    )} en "${mov.productoNombre}"? Se revertirá el stock.`;

    if (Platform.OS === 'web') {
      if (window.confirm(mensaje)) ejecutar();
    } else {
      Alert.alert('Anular movimiento', mensaje, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Anular', style: 'destructive', onPress: ejecutar },
      ]);
    }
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
          <View style={styles.titleRow}>
            <History size={20} color={theme.primary} />
            <Text style={[styles.topTitle, { color: theme.textPrimary }]}>
              Entradas y Salidas
            </Text>
          </View>
          <Text style={[styles.topSubtitle, { color: theme.textMuted }]}>
            {movimientosFiltrados.length}{' '}
            {movimientosFiltrados.length === 1 ? 'movimiento' : 'movimientos'}
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <SyncStatus isSyncing={isRefetching} />
          {isDesktop && (
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/stock-movimiento' as never)}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Registrar</Text>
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
        <View style={styles.filterSection}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Search size={16} color={theme.textMuted} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar por producto o nota..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { color: theme.textPrimary }]}
            />
          </View>

          <View style={styles.filtersRowWrap}>
            <View style={styles.chipsRow}>
              {(
                [
                  { id: 'TODOS', label: 'Todos' },
                  { id: 'ENTRADA', label: 'Entradas (+)' },
                  { id: 'SALIDA', label: 'Salidas (-)' },
                ] as { id: FiltroTipo; label: string }[]
              ).map((c) => {
                const active = tipoFiltro === c.id;
                const activeColor =
                  c.id === 'ENTRADA'
                    ? theme.success
                    : c.id === 'SALIDA'
                    ? theme.danger
                    : theme.primary;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setTipoFiltro(c.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? activeColor : theme.surface,
                        borderColor: active ? activeColor : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.chipsRow}>
              {(
                [
                  { id: 'HOY', label: 'Hoy' },
                  { id: '7D', label: '7 días' },
                  { id: 'TODOS', label: 'Todo el historial' },
                ] as { id: FiltroFecha; label: string }[]
              ).map((f) => {
                const active = fechaFiltro === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setFechaFiltro(f.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? theme.primarySoft
                          : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: active
                            ? theme.primary
                            : theme.textSecondary,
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

        {isLoading || isRefetching ? (
          <SkeletonList rows={4} />
        ) : movimientosFiltrados.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <History size={30} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Sin movimientos registrados
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Cuando registres una entrada o salida de stock aparecerá acá.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {movimientosFiltrados.map((mov) => {
              const esEntrada = mov.tipo === 'ENTRADA';
              const accentColor = esEntrada ? theme.success : theme.danger;
              const tipoMedida =
                productosMap.get(mov.productoId) ||
                (mov.unidad === 'unidad' ? 'UNIDAD' : 'PESO');
              return (
                <View
                  key={mov.id}
                  style={[
                    styles.movCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderLeftColor: accentColor,
                      borderLeftWidth: 4,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: esEntrada
                          ? theme.successSoft
                          : theme.dangerSoft,
                      },
                    ]}
                  >
                    {esEntrada ? (
                      <ArrowDownLeft size={18} color={accentColor} />
                    ) : (
                      <ArrowUpRight size={18} color={accentColor} />
                    )}
                  </View>

                  <View style={styles.movInfo}>
                    <View style={styles.movTopLine}>
                      <Text
                        style={[
                          styles.movProdName,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {mov.productoNombre}
                      </Text>
                      <Text style={[styles.movQty, { color: accentColor }]}>
                        {esEntrada ? '+' : '-'}
                        {formatMovementQuantity(mov.cantidad, mov.unidad)}
                      </Text>
                    </View>

                    <View style={styles.movMetaRow}>
                      <Text
                        style={[styles.movMeta, { color: theme.textMuted }]}
                      >
                        {mov.fecha} · {mov.hora}
                      </Text>
                      <Text
                        style={[
                          styles.movResultante,
                          { color: theme.textSecondary },
                        ]}
                      >
                        → Quedó{' '}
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

                  <TouchableOpacity
                    onPress={() => confirmarAnulacion(mov)}
                    style={[
                      styles.deleteBtn,
                      { backgroundColor: theme.surfaceMuted },
                    ]}
                    accessibilityLabel="Anular movimiento"
                  >
                    <Trash2 size={15} color={theme.textMuted} />
                  </TouchableOpacity>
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topTitle: { fontSize: 18, fontWeight: '900' },
  topSubtitle: { fontSize: 12, fontWeight: '600' },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 100,
    gap: SPACING.lg,
  },
  filterSection: { gap: SPACING.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  filtersRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  centerState: { paddingVertical: 60, alignItems: 'center' },
  emptyCard: {
    padding: SPACING.xxl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  list: { gap: 10 },
  movCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  movInfo: { flex: 1, gap: 3 },
  movTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  movProdName: { fontSize: 15, fontWeight: '800', flex: 1 },
  movQty: { fontSize: 17, fontWeight: '900' },
  movMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  movMeta: { fontSize: 12, fontWeight: '600' },
  movResultante: { fontSize: 12, fontWeight: '700' },
  movNota: { fontSize: 12, fontStyle: 'italic', marginTop: 2 },
  deleteBtn: { padding: 8, borderRadius: RADIUS.sm },
});
