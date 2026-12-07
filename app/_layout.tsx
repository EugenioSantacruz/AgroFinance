import React from 'react';
import { Platform, View } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/context/ThemeContext';
import { PrivacyProvider } from '../src/context/PrivacyContext';
import { BiometricProvider } from '../src/context/BiometricContext';
import { DesktopSidebar } from '../src/components/navigation/DesktopSidebar';
import { useBreakpoint } from '../src/hooks/useBreakpoint';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3,
      retry: 1,
    },
  },
});

function RootShell() {
  const { isDesktop } = useBreakpoint();
  const pathname = usePathname();
  const isModal = pathname.includes('(modals)');

  return (
    <View style={{ flex: 1, flexDirection: isDesktop ? 'row' : 'column' }}>
      {isDesktop && !isModal ? <DesktopSidebar /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: Platform.OS === 'web' ? 'none' : 'default',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="(modals)/registrar"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/liquidar"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/crear-cuenta"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/accion-rapida"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/transferir"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/pagar-tarjeta"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/ajustar-saldo"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/cotizacion"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/comprobante"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/stock-movimiento"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="(modals)/stock-producto"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="stock-movimiento" />
          <Stack.Screen name="stock-producto" />
        </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <PrivacyProvider>
          <BiometricProvider>
            <RootShell />
          </BiometricProvider>
        </PrivacyProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
