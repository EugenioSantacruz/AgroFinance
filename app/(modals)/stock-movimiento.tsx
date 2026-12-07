import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function StockMovimientoModalRedirect() {
  const params = useLocalSearchParams<{ productoId?: string; tipo?: string }>();
  const qs = new URLSearchParams();
  if (params.productoId) qs.set('productoId', params.productoId);
  if (params.tipo) qs.set('tipo', params.tipo);
  const query = qs.toString();
  return (
    <Redirect
      href={`/(tabs)/stock-movimiento${query ? `?${query}` : ''}` as never}
    />
  );
}
