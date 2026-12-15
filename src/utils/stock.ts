import {
  ProductoStock,
  TipoMedidaStock,
  TipoMovimientoStock,
  UnidadStock,
} from '../types/stock';

/**
 * Convierte una cantidad de peso ('kg' o 'g') a gramos enteros
 * para evitar errores de punto flotante (ej. 10 - 0.2 = 9.800000000000001).
 */
export function toGrams(cantidad: number, unidad: UnidadStock): number {
  if (unidad === 'g') return Math.round(cantidad);
  if (unidad === 'kg') return Math.round(cantidad * 1000);
  return Math.round(cantidad);
}

/**
 * Convierte una cantidad ingresada en 'unidad', 'kg' o 'g' a la unidad base del producto:
 * - UNIDAD -> 'unidad'
 * - PESO   -> 'kg' (con precisión de hasta 3 decimales = 1 gramo)
 */
export function convertToBaseUnit(
  cantidad: number,
  unidad: UnidadStock,
  tipoMedida: TipoMedidaStock
): number {
  if (tipoMedida === 'UNIDAD') {
    return Math.round(cantidad * 100) / 100;
  }
  if (unidad === 'g') {
    return Math.round(cantidad) / 1000;
  }
  return Math.round(cantidad * 1000) / 1000;
}

/**
 * Calcula el nuevo stock tras una ENTRADA o SALIDA evitando errores de punto flotante.
 */
export function applyStockDelta(
  stockActualBase: number,
  cantidad: number,
  unidad: UnidadStock,
  tipoMedida: TipoMedidaStock,
  tipoMovimiento: TipoMovimientoStock
): number {
  const sign = tipoMovimiento === 'ENTRADA' ? 1 : -1;
  if (tipoMedida === 'UNIDAD') {
    const delta = Math.round(cantidad * 100);
    const current = Math.round(stockActualBase * 100);
    return (current + sign * delta) / 100;
  }
  const currentGrams = Math.round(stockActualBase * 1000);
  const deltaGrams = toGrams(cantidad, unidad);
  return (currentGrams + sign * deltaGrams) / 1000;
}

/**
 * Formatea un número limpio sin ceros innecesarios (ej. 10 -> "10", 9.8 -> "9,8", 0.25 -> "0,25").
 */
export function formatCleanNumber(value: number, maxDecimals = 3): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  return rounded.toLocaleString('es-PY', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/**
 * Formatea el stock actual de un producto para mostrarlo al usuario de forma natural.
 * Si es PESO y tiene menos de 1 kg (y > 0), lo muestra en gramos (ej: "800 g").
 */
export function formatStockQuantity(
  stockBase: number,
  tipoMedida: TipoMedidaStock
): string {
  if (tipoMedida === 'UNIDAD') {
    const rounded = Math.round(stockBase * 100) / 100;
    const label = Math.abs(rounded) === 1 ? 'unidad' : 'unidades';
    return `${formatCleanNumber(rounded, 2)} ${label}`;
  }

  const grams = Math.round(stockBase * 1000);
  if (grams > 0 && grams < 1000) {
    return `${formatCleanNumber(grams, 0)} g`;
  }
  return `${formatCleanNumber(grams / 1000, 3)} kg`;
}

/**
 * Formatea la cantidad de un movimiento tal como fue cargada (ej. "200 g", "10 kg", "5 u").
 */
export function formatMovementQuantity(
  cantidad: number,
  unidad: UnidadStock
): string {
  if (unidad === 'unidad') {
    const label = Math.abs(cantidad) === 1 ? 'u' : 'u';
    return `${formatCleanNumber(cantidad, 2)} ${label}`;
  }
  return `${formatCleanNumber(cantidad, 3)} ${unidad}`;
}

export function getAllowedUnits(tipoMedida: TipoMedidaStock): UnidadStock[] {
  return tipoMedida === 'PESO' ? ['kg', 'g'] : ['unidad'];
}

export function isStockBajo(producto: ProductoStock): boolean {
  return producto.stockMinimo > 0 && producto.stockActual <= producto.stockMinimo;
}

/**
 * Parsea un número ingresado en formato paraguayo/estándar:
 * - "1.500"   -> 1500
 * - "1.500,5" -> 1500.5
 * - "1,5"     -> 1.5
 * - "1.5"     -> 1.5
 */
export function parseStockQuantityInput(raw: string): number {
  const clean = String(raw || '').trim().replace(/\s+/g, '');
  if (!clean) return 0;

  let normalized = clean;
  if (clean.includes(',')) {
    normalized = clean.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    normalized = clean.replace(/\./g, '');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
