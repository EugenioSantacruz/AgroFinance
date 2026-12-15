import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG } from '../constants/config';
import { GasResponse } from '../types/api';
import {
  AnularMovimientoStockInput,
  CrearProductoStockInput,
  EditarProductoStockInput,
  MovimientoStock,
  ProductoStock,
  RegistrarMovimientoStockInput,
  RegistrarMovimientosStockLoteInput,
  ResumenStock,
  StockDashboardPayload,
} from '../types/stock';
import { getTodayDDMMYYYY } from '../utils/dates';
import {
  applyStockDelta,
  convertToBaseUnit,
  getCurrentTimeHHMM,
} from '../utils/stock';

interface LocalStockState {
  productos: ProductoStock[];
  movimientos: MovimientoStock[];
}

const INITIAL_PRODUCTOS: ProductoStock[] = [
  {
    id: 'STK-01',
    nombre: 'Semilla de Soja',
    categoria: 'Granos & Semillas',
    tipoMedida: 'PESO',
    stockActual: 9.8,
    stockMinimo: 2,
    ultimaEntradaFecha: getTodayDDMMYYYY(),
    ultimaEntradaHora: '08:30',
    ultimaEntradaCantidad: 10,
    ultimaEntradaUnidad: 'kg',
    ultimaSalidaFecha: getTodayDDMMYYYY(),
    ultimaSalidaHora: '11:15',
    ultimaSalidaCantidad: 200,
    ultimaSalidaUnidad: 'g',
    activo: true,
  },
  {
    id: 'STK-02',
    nombre: 'Fertilizante Urea',
    categoria: 'Insumos',
    tipoMedida: 'PESO',
    stockActual: 25,
    stockMinimo: 5,
    ultimaEntradaFecha: getTodayDDMMYYYY(),
    ultimaEntradaHora: '09:00',
    ultimaEntradaCantidad: 25,
    ultimaEntradaUnidad: 'kg',
    activo: true,
  },
  {
    id: 'STK-03',
    nombre: 'Bolsas de Balanceado',
    categoria: 'General',
    tipoMedida: 'UNIDAD',
    stockActual: 18,
    stockMinimo: 5,
    ultimaEntradaFecha: getTodayDDMMYYYY(),
    ultimaEntradaHora: '08:00',
    ultimaEntradaCantidad: 20,
    ultimaEntradaUnidad: 'unidad',
    ultimaSalidaFecha: getTodayDDMMYYYY(),
    ultimaSalidaHora: '10:40',
    ultimaSalidaCantidad: 2,
    ultimaSalidaUnidad: 'unidad',
    activo: true,
  },
];

const INITIAL_MOVIMIENTOS: MovimientoStock[] = [
  {
    id: 'SMOV-03',
    fecha: getTodayDDMMYYYY(),
    hora: '11:15',
    productoId: 'STK-01',
    productoNombre: 'Semilla de Soja',
    tipo: 'SALIDA',
    cantidad: 200,
    unidad: 'g',
    cantidadBase: 0.2,
    stockResultante: 9.8,
    nota: 'Muestra / venta fraccionada',
    anulado: false,
  },
  {
    id: 'SMOV-02',
    fecha: getTodayDDMMYYYY(),
    hora: '10:40',
    productoId: 'STK-03',
    productoNombre: 'Bolsas de Balanceado',
    tipo: 'SALIDA',
    cantidad: 2,
    unidad: 'unidad',
    cantidadBase: 2,
    stockResultante: 18,
    nota: 'Entrega cliente',
    anulado: false,
  },
  {
    id: 'SMOV-01',
    fecha: getTodayDDMMYYYY(),
    hora: '08:30',
    productoId: 'STK-01',
    productoNombre: 'Semilla de Soja',
    tipo: 'ENTRADA',
    cantidad: 10,
    unidad: 'kg',
    cantidadBase: 10,
    stockResultante: 10,
    nota: 'Compra proveedor',
    anulado: false,
  },
];

let memoryStockStore: LocalStockState | null = null;

async function getLocalStockStore(): Promise<LocalStockState> {
  if (memoryStockStore) return memoryStockStore;
  try {
    const raw = await AsyncStorage.getItem(
      APP_CONFIG.STORAGE_KEYS.STOCK_STATE_CACHE
    );
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStockState>;
      memoryStockStore = {
        productos: parsed.productos || [...INITIAL_PRODUCTOS],
        movimientos: parsed.movimientos || [...INITIAL_MOVIMIENTOS],
      };
      return memoryStockStore;
    }
  } catch {
    // Fallback a semilla
  }
  memoryStockStore = {
    productos: [...INITIAL_PRODUCTOS],
    movimientos: [...INITIAL_MOVIMIENTOS],
  };
  return memoryStockStore;
}

async function saveLocalStockStore(state: LocalStockState): Promise<void> {
  memoryStockStore = state;
  try {
    await AsyncStorage.setItem(
      APP_CONFIG.STORAGE_KEYS.STOCK_STATE_CACHE,
      JSON.stringify(state)
    );
  } catch {
    // Ignorar error de almacenamiento
  }
}

function buildResumen(
  productos: ProductoStock[],
  movimientos: MovimientoStock[]
): ResumenStock {
  const activos = productos.filter((p) => p.activo);
  const movsActivos = movimientos.filter((m) => !m.anulado);
  const entradas = movsActivos.filter((m) => m.tipo === 'ENTRADA');
  const salidas = movsActivos.filter((m) => m.tipo === 'SALIDA');
  const hoy = getTodayDDMMYYYY();
  const totalVentasPYG = salidas.reduce(
    (sum, m) => sum + (Number(m.montoVenta) || 0),
    0
  );
  const ventasHoyPYG = salidas.reduce(
    (sum, m) =>
      m.fecha === hoy ? sum + (Number(m.montoVenta) || 0) : sum,
    0
  );
  return {
    totalProductos: activos.length,
    productosStockBajo: activos.filter(
      (p) => p.stockMinimo > 0 && p.stockActual <= p.stockMinimo
    ).length,
    totalEntradas: entradas.length,
    totalSalidas: salidas.length,
    totalVentasPYG,
    ventasHoyPYG,
    ultimaEntrada: entradas[0],
    ultimaSalida: salidas[0],
  };
}

async function parseGasResponse<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  const json = JSON.parse(rawText) as GasResponse<T>;
  if (!res.ok || !json.ok || json.data === undefined) {
    throw new Error(json.error || 'Error en Google Apps Script (Stock)');
  }
  return json.data;
}

export async function fetchStockDashboard(): Promise<StockDashboardPayload> {
  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getStockDashboard`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const payload = await parseGasResponse<StockDashboardPayload>(res);
    // Guardar copia real en caché local (solo respaldo, nunca datos de demo)
    await saveLocalStockStore({
      productos: payload.productos,
      movimientos: payload.movimientos,
    });
    return payload;
  }

  const store = await getLocalStockStore();
  const productos = store.productos.filter((p) => p.activo);
  return {
    productos,
    movimientos: store.movimientos,
    resumen: buildResumen(productos, store.movimientos),
  };
}

export async function crearProductoStock(
  input: CrearProductoStockInput
): Promise<ProductoStock> {
  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'crearProductoStock', payload: input }),
    });
    return parseGasResponse<ProductoStock>(res);
  }

  const nombre = input.nombre.trim();
  if (!nombre) throw new Error('El nombre del producto es obligatorio.');

  const store = await getLocalStockStore();
  const unidadInicial =
    input.unidadInicial || (input.tipoMedida === 'PESO' ? 'kg' : 'unidad');
  const stockInicialRaw = Number(input.stockInicial) || 0;
  const stockInicialBase =
    stockInicialRaw > 0
      ? convertToBaseUnit(stockInicialRaw, unidadInicial, input.tipoMedida)
      : 0;

  const fecha = getTodayDDMMYYYY();
  const hora = getCurrentTimeHHMM();
  const id = `STK-${Date.now()}`;

  const nuevo: ProductoStock = {
    id,
    nombre,
    categoria: input.categoria?.trim() || 'General',
    tipoMedida: input.tipoMedida,
    stockActual: stockInicialBase,
    stockMinimo: Number(input.stockMinimo) || 0,
    ...(stockInicialBase > 0
      ? {
          ultimaEntradaFecha: fecha,
          ultimaEntradaHora: hora,
          ultimaEntradaCantidad: stockInicialRaw,
          ultimaEntradaUnidad: unidadInicial,
        }
      : {}),
    activo: true,
  };

  const nuevosMovs = [...store.movimientos];
  if (stockInicialBase > 0) {
    nuevosMovs.unshift({
      id: `SMOV-${Date.now()}`,
      fecha,
      hora,
      productoId: id,
      productoNombre: nombre,
      tipo: 'ENTRADA',
      cantidad: stockInicialRaw,
      unidad: unidadInicial,
      cantidadBase: stockInicialBase,
      stockResultante: stockInicialBase,
      nota: 'Stock inicial',
      anulado: false,
    });
  }

  await saveLocalStockStore({
    productos: [nuevo, ...store.productos],
    movimientos: nuevosMovs,
  });

  return nuevo;
}

export async function registrarMovimientoStock(
  input: RegistrarMovimientoStockInput
): Promise<MovimientoStock> {
  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'registrarMovimientoStock',
        payload: input,
      }),
    });
    return parseGasResponse<MovimientoStock>(res);
  }

  const cantidad = Number(input.cantidad) || 0;
  if (cantidad <= 0) throw new Error('La cantidad debe ser mayor a cero.');

  const store = await getLocalStockStore();
  const prod = store.productos.find((p) => p.id === input.productoId);
  if (!prod) throw new Error('Producto no encontrado.');

  if (prod.tipoMedida === 'UNIDAD' && input.unidad !== 'unidad') {
    throw new Error('Este producto se controla por unidad.');
  }
  if (prod.tipoMedida === 'PESO' && input.unidad === 'unidad') {
    throw new Error('Este producto se controla por peso (kg o g).');
  }

  const nuevoStock = applyStockDelta(
    prod.stockActual,
    cantidad,
    input.unidad,
    prod.tipoMedida,
    input.tipo
  );

  if (nuevoStock < 0) {
    throw new Error('No hay stock suficiente para realizar esta salida.');
  }

  const cantidadBase = convertToBaseUnit(
    cantidad,
    input.unidad,
    prod.tipoMedida
  );
  const fecha = input.fecha || getTodayDDMMYYYY();
  const hora = input.hora || getCurrentTimeHHMM();

  const montoVenta =
    input.tipo === 'SALIDA' ? Math.round(Number(input.montoVenta) || 0) : 0;

  const nuevoMov: MovimientoStock = {
    id: `SMOV-${Date.now()}`,
    fecha,
    hora,
    productoId: prod.id,
    productoNombre: prod.nombre,
    tipo: input.tipo,
    cantidad,
    unidad: input.unidad,
    cantidadBase,
    stockResultante: nuevoStock,
    montoVenta: montoVenta > 0 ? montoVenta : undefined,
    nota: input.nota?.trim() || undefined,
    anulado: false,
  };

  const productosActualizados = store.productos.map((p) => {
    if (p.id !== prod.id) return p;
    if (input.tipo === 'ENTRADA') {
      return {
        ...p,
        stockActual: nuevoStock,
        ultimaEntradaFecha: fecha,
        ultimaEntradaHora: hora,
        ultimaEntradaCantidad: cantidad,
        ultimaEntradaUnidad: input.unidad,
      };
    }
    return {
      ...p,
      stockActual: nuevoStock,
      ultimaSalidaFecha: fecha,
      ultimaSalidaHora: hora,
      ultimaSalidaCantidad: cantidad,
      ultimaSalidaUnidad: input.unidad,
    };
  });

  await saveLocalStockStore({
    productos: productosActualizados,
    movimientos: [nuevoMov, ...store.movimientos],
  });

  return nuevoMov;
}

export async function anularMovimientoStock(
  input: AnularMovimientoStockInput
): Promise<{ ok: boolean; movimientoId: string }> {
  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'anularMovimientoStock',
        payload: input,
      }),
    });
    return parseGasResponse<{ ok: boolean; movimientoId: string }>(res);
  }

  const store = await getLocalStockStore();
  const mov = store.movimientos.find((m) => m.id === input.movimientoId);
  if (!mov || mov.anulado) {
    throw new Error('Movimiento no encontrado o ya anulado.');
  }

  const prod = store.productos.find((p) => p.id === mov.productoId);
  if (!prod) throw new Error('Producto asociado no encontrado.');

  const tipoReverso = mov.tipo === 'ENTRADA' ? 'SALIDA' : 'ENTRADA';
  const stockRevertido = applyStockDelta(
    prod.stockActual,
    mov.cantidad,
    mov.unidad,
    prod.tipoMedida,
    tipoReverso
  );

  if (stockRevertido < 0) {
    throw new Error(
      'No se puede anular esta entrada porque el stock quedaría negativo.'
    );
  }

  const productosActualizados = store.productos.map((p) =>
    p.id === prod.id ? { ...p, stockActual: stockRevertido } : p
  );
  const movimientosActualizados = store.movimientos.map((m) =>
    m.id === mov.id ? { ...m, anulado: true } : m
  );

  await saveLocalStockStore({
    productos: productosActualizados,
    movimientos: movimientosActualizados,
  });

  return { ok: true, movimientoId: mov.id };
}

export async function registrarMovimientosStockLote(
  input: RegistrarMovimientosStockLoteInput
): Promise<MovimientoStock[]> {
  if (!input.items || input.items.length === 0) {
    throw new Error('Agregá al menos un producto a la lista.');
  }

  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'registrarMovimientosStockLote',
        payload: input,
      }),
    });
    return parseGasResponse<MovimientoStock[]>(res);
  }

  const store = await getLocalStockStore();
  const fecha = input.fecha || getTodayDDMMYYYY();
  const hora = input.hora || getCurrentTimeHHMM();
  const baseTs = Date.now();

  const prodMap = new Map<string, ProductoStock>();
  store.productos.forEach((p) => prodMap.set(p.id, { ...p }));

  const nuevosMovs: MovimientoStock[] = [];

  input.items.forEach((item, idx) => {
    const prod = prodMap.get(item.productoId);
    if (!prod) throw new Error('Producto no encontrado.');

    const cantidad = Number(item.cantidad) || 0;
    if (cantidad <= 0) {
      throw new Error(`La cantidad para "${prod.nombre}" debe ser mayor a cero.`);
    }

    const nuevoStock = applyStockDelta(
      prod.stockActual,
      cantidad,
      item.unidad,
      prod.tipoMedida,
      input.tipo
    );

    if (nuevoStock < 0) {
      throw new Error(`Stock insuficiente para "${prod.nombre}".`);
    }

    prod.stockActual = nuevoStock;
    if (input.tipo === 'ENTRADA') {
      prod.ultimaEntradaFecha = fecha;
      prod.ultimaEntradaHora = hora;
      prod.ultimaEntradaCantidad = cantidad;
      prod.ultimaEntradaUnidad = item.unidad;
    } else {
      prod.ultimaSalidaFecha = fecha;
      prod.ultimaSalidaHora = hora;
      prod.ultimaSalidaCantidad = cantidad;
      prod.ultimaSalidaUnidad = item.unidad;
    }

    const montoVenta =
      input.tipo === 'SALIDA' ? Math.round(Number(item.montoVenta) || 0) : 0;

    nuevosMovs.push({
      id: `SMOV-${baseTs}-${idx + 1}`,
      fecha,
      hora,
      productoId: prod.id,
      productoNombre: prod.nombre,
      tipo: input.tipo,
      cantidad,
      unidad: item.unidad,
      cantidadBase: convertToBaseUnit(cantidad, item.unidad, prod.tipoMedida),
      stockResultante: nuevoStock,
      montoVenta: montoVenta > 0 ? montoVenta : undefined,
      nota: input.nota?.trim() || undefined,
      anulado: false,
    });
  });

  const productosActualizados = store.productos.map(
    (p) => prodMap.get(p.id) || p
  );

  await saveLocalStockStore({
    productos: productosActualizados,
    movimientos: [...nuevosMovs.slice().reverse(), ...store.movimientos],
  });

  return nuevosMovs;
}

export async function editarProductoStock(
  input: EditarProductoStockInput
): Promise<ProductoStock> {
  const gasUrl = APP_CONFIG.GAS_URL.trim();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'editarProductoStock', payload: input }),
    });
    return parseGasResponse<ProductoStock>(res);
  }

  const store = await getLocalStockStore();
  const prod = store.productos.find((p) => p.id === input.productoId);
  if (!prod) throw new Error('Producto no encontrado.');

  const nombre =
    input.nombre !== undefined ? input.nombre.trim() : prod.nombre;
  if (!nombre) throw new Error('El nombre del producto es obligatorio.');

  let stockActual = prod.stockActual;
  const nuevosMovs = [...store.movimientos];
  if (input.stockActual !== undefined) {
    const unidad =
      input.unidadAjuste || (prod.tipoMedida === 'PESO' ? 'kg' : 'unidad');
    const nuevoStock = convertToBaseUnit(
      Number(input.stockActual) || 0,
      unidad,
      prod.tipoMedida
    );
    const delta =
      prod.tipoMedida === 'PESO'
        ? Math.round((nuevoStock - prod.stockActual) * 1000) / 1000
        : Math.round((nuevoStock - prod.stockActual) * 100) / 100;

    if (delta !== 0) {
      const tipoAjuste = delta > 0 ? 'ENTRADA' : 'SALIDA';
      const absDelta = Math.abs(delta);
      nuevosMovs.unshift({
        id: `SMOV-${Date.now()}`,
        fecha: getTodayDDMMYYYY(),
        hora: getCurrentTimeHHMM(),
        productoId: prod.id,
        productoNombre: nombre,
        tipo: tipoAjuste,
        cantidad: absDelta,
        unidad: prod.tipoMedida === 'PESO' ? 'kg' : 'unidad',
        cantidadBase: absDelta,
        stockResultante: nuevoStock,
        nota: 'Ajuste manual de inventario',
        anulado: false,
      });
    }
    stockActual = nuevoStock;
  }

  const actualizado: ProductoStock = {
    ...prod,
    nombre,
    categoria:
      input.categoria !== undefined
        ? input.categoria.trim() || 'General'
        : prod.categoria,
    stockActual,
    stockMinimo:
      input.stockMinimo !== undefined
        ? Number(input.stockMinimo) || 0
        : prod.stockMinimo,
    activo: input.activo === false ? false : true,
  };

  await saveLocalStockStore({
    productos: store.productos.map((p) =>
      p.id === prod.id ? actualizado : p
    ),
    movimientos: nuevosMovs,
  });

  return actualizado;
}
