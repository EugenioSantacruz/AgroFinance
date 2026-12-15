export type TipoMedidaStock = 'UNIDAD' | 'PESO';

export type UnidadStock = 'unidad' | 'kg' | 'g';

export type TipoMovimientoStock = 'ENTRADA' | 'SALIDA';

export interface ProductoStock {
  id: string;
  nombre: string;
  categoria?: string;
  tipoMedida: TipoMedidaStock;
  /** Stock actual en unidad base: 'unidad' para UNIDAD, 'kg' para PESO */
  stockActual: number;
  stockMinimo: number;
  ultimaEntradaFecha?: string;
  ultimaEntradaHora?: string;
  ultimaEntradaCantidad?: number;
  ultimaEntradaUnidad?: UnidadStock;
  ultimaSalidaFecha?: string;
  ultimaSalidaHora?: string;
  ultimaSalidaCantidad?: number;
  ultimaSalidaUnidad?: UnidadStock;
  activo: boolean;
}

export interface MovimientoStock {
  id: string;
  fecha: string;
  hora: string;
  productoId: string;
  productoNombre: string;
  tipo: TipoMovimientoStock;
  /** Cantidad ingresada por el usuario en la unidad elegida */
  cantidad: number;
  unidad: UnidadStock;
  /** Cantidad convertida a la unidad base del producto ('unidad' o 'kg') */
  cantidadBase: number;
  /** Stock resultante luego del movimiento en unidad base */
  stockResultante: number;
  /** Monto de venta en Guaraníes (opcional, para egresos/ventas) */
  montoVenta?: number;
  nota?: string;
  anulado?: boolean;
}

export interface ResumenStock {
  totalProductos: number;
  productosStockBajo: number;
  totalEntradas: number;
  totalSalidas: number;
  totalVentasPYG?: number;
  ventasHoyPYG?: number;
  ultimaEntrada?: MovimientoStock;
  ultimaSalida?: MovimientoStock;
}

export interface StockDashboardPayload {
  productos: ProductoStock[];
  movimientos: MovimientoStock[];
  resumen: ResumenStock;
}

export interface CrearProductoStockInput {
  nombre: string;
  categoria?: string;
  tipoMedida: TipoMedidaStock;
  stockInicial?: number;
  unidadInicial?: UnidadStock;
  stockMinimo?: number;
}

export interface RegistrarMovimientoStockInput {
  productoId: string;
  tipo: TipoMovimientoStock;
  cantidad: number;
  unidad: UnidadStock;
  montoVenta?: number;
  nota?: string;
  fecha?: string;
  hora?: string;
}

export interface MovimientoStockLoteItemInput {
  productoId: string;
  cantidad: number;
  unidad: UnidadStock;
  montoVenta?: number;
}

export interface RegistrarMovimientosStockLoteInput {
  tipo: TipoMovimientoStock;
  nota?: string;
  fecha?: string;
  hora?: string;
  items: MovimientoStockLoteItemInput[];
}

export interface AnularMovimientoStockInput {
  movimientoId: string;
}

export interface EditarProductoStockInput {
  productoId: string;
  nombre?: string;
  categoria?: string;
  stockActual?: number;
  unidadAjuste?: UnidadStock;
  stockMinimo?: number;
  activo?: boolean;
}
