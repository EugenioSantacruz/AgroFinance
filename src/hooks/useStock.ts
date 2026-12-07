import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  anularMovimientoStock,
  crearProductoStock,
  fetchStockDashboard,
  registrarMovimientoStock,
} from '../services/stockApi';
import {
  AnularMovimientoStockInput,
  CrearProductoStockInput,
  RegistrarMovimientoStockInput,
} from '../types/stock';

export const STOCK_QUERY_KEY = ['stock-dashboard'] as const;

export function useStockDashboard() {
  return useQuery({
    queryKey: STOCK_QUERY_KEY,
    queryFn: fetchStockDashboard,
  });
}

export function useCrearProductoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CrearProductoStockInput) => crearProductoStock(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useRegistrarMovimientoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RegistrarMovimientoStockInput) =>
      registrarMovimientoStock(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useAnularMovimientoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AnularMovimientoStockInput) =>
      anularMovimientoStock(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}
