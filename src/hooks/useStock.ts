import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  anularMovimientoStock,
  crearProductoStock,
  editarProductoStock,
  fetchStockDashboard,
  registrarMovimientoStock,
  registrarMovimientosStockLote,
} from '../services/stockApi';
import {
  AnularMovimientoStockInput,
  CrearProductoStockInput,
  EditarProductoStockInput,
  RegistrarMovimientoStockInput,
  RegistrarMovimientosStockLoteInput,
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
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useRegistrarMovimientoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RegistrarMovimientoStockInput) =>
      registrarMovimientoStock(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useRegistrarMovimientosStockLote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RegistrarMovimientosStockLoteInput) =>
      registrarMovimientosStockLote(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useAnularMovimientoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AnularMovimientoStockInput) =>
      anularMovimientoStock(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}

export function useEditarProductoStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: EditarProductoStockInput) =>
      editarProductoStock(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: STOCK_QUERY_KEY });
    },
  });
}
