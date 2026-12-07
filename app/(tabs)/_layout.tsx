import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import {
  Plus,
  Landmark,
  Receipt,
  CalendarClock,
  SlidersHorizontal,
  Package,
  History,
} from 'lucide-react-native';
import { APP_CONFIG } from '../../src/constants/config';
import { useTheme } from '../../src/context/ThemeContext';
import { useBreakpoint } from '../../src/hooks/useBreakpoint';
import { DesktopSidebar } from '../../src/components/navigation/DesktopSidebar';

export default function TabsLayout() {
  const { theme } = useTheme();
  const { isDesktop } = useBreakpoint();
  const router = useRouter();

  const stockOnly = APP_CONFIG.STOCK_ONLY_MODE;

  return (
    <View style={{ flex: 1, flexDirection: isDesktop ? 'row' : 'column' }}>
      {/* Sidebar persistente en Desktop */}
      {isDesktop ? <DesktopSidebar /> : null}

      <View style={{ flex: 1, minWidth: 0 }}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.primary,
            tabBarInactiveTintColor: theme.textMuted,
            tabBarStyle: isDesktop
              ? { display: 'none' }
              : {
                  backgroundColor: theme.surface,
                  borderTopColor: theme.border,
                  height: 62,
                  paddingBottom: 8,
                  paddingTop: 6,
                },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '700',
            },
          }}
        >
          <Tabs.Screen
            name="stock"
            options={{
              title: 'Stock',
              href: stockOnly ? undefined : null,
              tabBarIcon: ({ color, size }) => (
                <Package size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="stock-historial"
            options={{
              title: 'Entradas / Salidas',
              href: stockOnly ? undefined : null,
              tabBarIcon: ({ color, size }) => (
                <History size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="stock-movimiento"
            options={{
              title: 'Registrar',
              href: null,
            }}
          />
          <Tabs.Screen
            name="stock-producto"
            options={{
              title: 'Nuevo Producto',
              href: null,
            }}
          />
          <Tabs.Screen
            name="index"
            options={{
              title: 'Patrimonio',
              href: stockOnly ? null : undefined,
              tabBarIcon: ({ color, size }) => (
                <Landmark size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="historial"
            options={{
              title: 'Movimientos',
              href: stockOnly ? null : undefined,
              tabBarIcon: ({ color, size }) => (
                <Receipt size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="resumen"
            options={{
              title: 'Agenda & Caja',
              href: stockOnly ? null : undefined,
              tabBarIcon: ({ color, size }) => (
                <CalendarClock size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="ajustes"
            options={{
              title: 'Ajustes',
              href: stockOnly ? null : undefined,
              tabBarIcon: ({ color, size }) => (
                <SlidersHorizontal size={size} color={color} />
              ),
            }}
          />
        </Tabs>

        {/* Botón flotante sólo en Mobile; en Desktop está integrado en el Sidebar */}
        {!isDesktop && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              stockOnly ? 'Registrar entrada o salida' : 'Registrar movimiento'
            }
            onPress={() =>
              router.push(
                (stockOnly
                  ? '/(tabs)/stock-movimiento'
                  : '/(modals)/registrar') as never
              )
            }
            style={{
              position: 'absolute',
              right: 20,
              bottom: 80,
              width: 56,
              height: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.primary,
              elevation: 6,
              shadowColor: '#000',
              shadowOpacity: 0.25,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
            }}
          >
            <Plus size={26} color="#FFFFFF" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
