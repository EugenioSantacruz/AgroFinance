import React from 'react';
import { Redirect } from 'expo-router';

export default function StockProductoModalRedirect() {
  return <Redirect href={'/(tabs)/stock-producto' as never} />;
}
