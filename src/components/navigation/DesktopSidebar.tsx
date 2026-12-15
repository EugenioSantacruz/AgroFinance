import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Eye,
  EyeOff,
  History,
  Landmark,
  Moon,
  Package,
  PackagePlus,
  Plus,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Coins,
} from 'lucide-react-native';
import { APP_CONFIG } from '../../constants/config';
import { useTheme } from '../../context/ThemeContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { SyncStatus } from '../ui/SyncStatus';

interface NavItem {
  id: string;
  name: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ size: number; color: string }>;
  path: string;
}

const STOCK_NAV_ITEMS: NavItem[] = [
  {
    id: 'stock',
    name: 'stock',
    label: 'Inventario',
    subtitle: 'Existencias y alertas de stock',
    icon: Package,
    path: '/(tabs)/stock',
  },
  {
    id: 'stock-historial',
    name: 'stock-historial',
    label: 'Movimientos',
    subtitle: 'Historial de ingresos y egresos',
    icon: History,
    path: '/(tabs)/stock-historial',
  },
];

const NAV_ITEMS: NavItem[] = [
  {
    id: 'patrimonio',
    name: 'index',
    label: 'Patrimonio',
    subtitle: 'Consolidado Bimoneda & Cuentas',
    icon: Landmark,
    path: '/(tabs)',
  },
  {
    id: 'historial',
    name: 'historial',
    label: 'Movimientos',
    subtitle: 'Ingresos, Gastos y Pagos',
    icon: Receipt,
    path: '/(tabs)/historial',
  },
  {
    id: 'resumen',
    name: 'resumen',
    label: 'Agenda & Caja',
    subtitle: 'Flujo 30D & Vencimientos',
    icon: CalendarClock,
    path: '/(tabs)/resumen',
  },
  {
    id: 'ajustes',
    name: 'ajustes',
    label: 'Ajustes',
    subtitle: 'Campaña, Tasas & Sistema',
    icon: SlidersHorizontal,
    path: '/(tabs)/ajustes',
  },
];

export const DesktopSidebar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, isDark, toggleTheme } = useTheme();
  const {
    isPrivate,
    togglePrivacy,
    displayCurrency,
    toggleDisplayCurrency,
  } = usePrivacy();

  const stockOnly = APP_CONFIG.STOCK_ONLY_MODE;
  const visibleNavItems = stockOnly ? STOCK_NAV_ITEMS : NAV_ITEMS;

  const isItemActive = (item: NavItem) => {
    if (item.name === 'index') {
      return (
        pathname === '/' ||
        pathname === '/(tabs)' ||
        pathname === '/(tabs)/index'
      );
    }
    if (item.name === 'stock') {
      return (
        pathname === '/' ||
        pathname === '/(tabs)' ||
        pathname === '/(tabs)/stock' ||
        pathname === '/stock' ||
        pathname.includes('stock-producto')
      );
    }
    if (item.name === 'stock-historial') {
      return (
        pathname.includes('stock-historial') ||
        pathname.includes('stock-movimiento')
      );
    }
    return pathname.includes(item.name);
  };

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: theme.surface,
          borderRightColor: theme.border,
        },
      ]}
    >
      {/* Brand Header */}
      <View
        style={[
          styles.brandContainer,
          { borderBottomWidth: 1, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.brandRow}>
          <View
            style={[
              styles.brandIconBox,
              { backgroundColor: theme.primary },
            ]}
          >
            <ShieldCheck size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>
              AgroFinance
            </Text>
            <Text style={[styles.brandSubtitle, { color: theme.textMuted }]}>
              {stockOnly ? 'GESTIÓN DE INVENTARIO' : 'GESTIÓN FINANCIERA PY'}
            </Text>
          </View>
        </View>

        {/* Campaña badge (oculto en modo solo stock) */}
        {!stockOnly && (
          <View
            style={[
              styles.campanaBadge,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
          >
            <View
              style={[styles.campanaDot, { backgroundColor: theme.primary }]}
            />
            <Text
              style={[styles.campanaText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              Campaña 2025/2026
            </Text>
          </View>
        )}
      </View>

      {/* Botón Principal */}
      <View style={styles.actionContainer}>
        {stockOnly ? (
          <View style={styles.stockQuickStack}>
            <TouchableOpacity
              onPress={() =>
                router.push('/stock-movimiento?tipo=ENTRADA' as never)
              }
              activeOpacity={0.85}
              style={[
                styles.stockActionPrimary,
                { backgroundColor: theme.primary },
              ]}
            >
              <ArrowDownLeft size={15} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.stockActionPrimaryText}>
                Registrar Ingreso
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                router.push('/stock-movimiento?tipo=SALIDA' as never)
              }
              activeOpacity={0.85}
              style={[
                styles.stockActionSecondary,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.borderStrong,
                },
              ]}
            >
              <ArrowUpRight
                size={15}
                color={theme.textPrimary}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.stockActionSecondaryText,
                  { color: theme.textPrimary },
                ]}
              >
                Registrar Egreso
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => router.push('/(modals)/registrar' as never)}
            activeOpacity={0.85}
            style={[
              styles.registerBtn,
              {
                backgroundColor: theme.primary,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Registrar nuevo movimiento"
          >
            <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.registerBtnText}>Registrar Movimiento</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Navegación Principal */}
      <View style={styles.navSection}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          {stockOnly ? 'CONTROL DE STOCK' : 'MÓDULOS DEL SISTEMA'}
        </Text>
        <View style={styles.navList}>
          {visibleNavItems.map((item) => {
            const active = isItemActive(item);
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => router.replace(item.path as never)}
                activeOpacity={0.78}
                style={[
                  styles.navItem,
                  active && {
                    backgroundColor: theme.surfaceMuted,
                    borderLeftColor: theme.primary,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Icon
                  size={20}
                  color={active ? theme.primary : theme.textSecondary}
                />
                <View style={styles.navItemContent}>
                  <Text
                    style={[
                      styles.navItemLabel,
                      {
                        color: active ? theme.textPrimary : theme.textSecondary,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.navItemSub,
                      {
                        color: active ? theme.textSecondary : theme.textMuted,
                      },
                    ]}
                  >
                    {item.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Accesos Rápidos Extras */}
      <View style={styles.quickLinksSection}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          ACCIONES RÁPIDAS
        </Text>
        {stockOnly ? (
          <View style={{ gap: 6 }}>
            <TouchableOpacity
              onPress={() => router.push('/stock-producto' as never)}
              style={[
                styles.smallQuickBtn,
                { backgroundColor: theme.surfaceMuted },
              ]}
            >
              <PackagePlus size={14} color={theme.textSecondary} />
              <Text
                style={[styles.smallQuickText, { color: theme.textPrimary }]}
              >
                Nuevo Producto
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            <TouchableOpacity
              onPress={() => router.push('/(modals)/transferir' as never)}
              style={[
                styles.smallQuickBtn,
                { backgroundColor: theme.surfaceMuted },
              ]}
            >
              <Text
                style={[styles.smallQuickText, { color: theme.textPrimary }]}
              >
                ⇄ Transferir entre Cuentas
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/(modals)/cotizacion' as never)}
              style={[
                styles.smallQuickBtn,
                { backgroundColor: theme.surfaceMuted },
              ]}
            >
              <Coins size={14} color={theme.textSecondary} />
              <Text
                style={[styles.smallQuickText, { color: theme.textPrimary }]}
              >
                Tasa BCP / Cotización
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={{ flex: 1 }} />

      {/* Sidebar Footer: Herramientas del Sistema */}
      <View
        style={[
          styles.footerContainer,
          { borderTopColor: theme.border },
        ]}
      >
        {/* Sync Status */}
        <View style={styles.footerRow}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]}>
            Conexión
          </Text>
          <SyncStatus />
        </View>

        {/* Currency Switcher (oculto en modo solo stock) */}
        {!stockOnly && (
          <View style={styles.footerRow}>
            <Text style={[styles.footerLabel, { color: theme.textMuted }]}>
              Moneda Vista
            </Text>
            <TouchableOpacity
              onPress={toggleDisplayCurrency}
              activeOpacity={0.8}
              style={[
                styles.footerTogglePill,
                {
                  backgroundColor:
                    displayCurrency === 'USD'
                      ? theme.usdBadgeBg
                      : theme.pygBadgeBg,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color:
                    displayCurrency === 'USD'
                      ? theme.usdBadgeText
                      : theme.pygBadgeText,
                }}
              >
                {displayCurrency === 'USD' ? '$ USD' : 'Gs. PYG'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Controls Row: Privacy & Theme */}
        <View style={styles.controlsRow}>
          {!stockOnly && (
            <TouchableOpacity
              onPress={togglePrivacy}
              activeOpacity={0.8}
              style={[
                styles.controlBtn,
                { backgroundColor: theme.surfaceMuted },
              ]}
              accessibilityRole="button"
              accessibilityLabel={isPrivate ? 'Mostrar montos' : 'Ocultar montos'}
            >
              {isPrivate ? (
                <EyeOff size={16} color={theme.textPrimary} />
              ) : (
                <Eye size={16} color={theme.textPrimary} />
              )}
              <Text
                style={[styles.controlBtnText, { color: theme.textPrimary }]}
              >
                {isPrivate ? 'Oculto' : 'Visible'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.8}
            style={[
              styles.controlBtn,
              { backgroundColor: theme.surfaceMuted },
            ]}
            accessibilityRole="button"
            accessibilityLabel={isDark ? 'Modo claro' : 'Modo oscuro'}
          >
            {isDark ? (
              <Sun size={16} color={theme.accentGold} />
            ) : (
              <Moon size={16} color={theme.textPrimary} />
            )}
            <Text style={[styles.controlBtnText, { color: theme.textPrimary }]}>
              {isDark ? 'Claro' : 'Oscuro'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    height: '100%',
    borderRightWidth: 1,
    flexDirection: 'column',
    zIndex: 10,
  },
  brandContainer: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIconBox: {
    width: 34,
    height: 34,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.7,
    marginTop: 1,
  },
  campanaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  campanaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  campanaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    marginBottom: 14,
  },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  registerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  stockQuickStack: {
    gap: 8,
  },
  stockActionPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  stockActionPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  stockActionSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  stockActionSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  navSection: {
    paddingHorizontal: 12,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  navList: {
    gap: 3,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  navItemContent: {
    flex: 1,
    gap: 1,
  },
  navItemLabel: {
    fontSize: 13,
  },
  navItemSub: {
    fontSize: 10,
  },
  quickLinksSection: {
    paddingHorizontal: 12,
    marginTop: 20,
    gap: 6,
  },
  smallQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  smallQuickText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerContainer: {
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerTogglePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  controlBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
