/**
 * AGROFINANCE PARAGUAY - WRITE SERVICES (TRANSACCIONES ATÓMICAS BIMONEDA)
 */

function registrarMovimientoAtomico(payload) {
  const sheetMov = getSheetByNameSafe(SHEET_NAMES.MOVIMIENTOS);
  const sheetCta = getSheetByNameSafe(SHEET_NAMES.CUENTAS);
  const cot = getCotizacionVigente();
  const tasa = Number(payload.tasaCambio) || cot.referenciaBCP;

  const moneda = String(payload.moneda || 'PYG');
  const monto = Number(payload.monto) || 0;
  if (monto <= 0) throw new Error('El monto debe ser mayor a cero.');

  const montoPYG = moneda === 'PYG' ? Math.round(monto) : Math.round(monto * tasa);
  const montoUSD = moneda === 'USD' ? Number(monto.toFixed(2)) : Number((monto / tasa).toFixed(2));
  const id = 'MOV-' + new Date().getTime();
  const fecha = payload.fecha || formatDateDDMMYYYY(new Date());

  // Actualizar saldo de la cuenta
  const ctaRows = sheetCta.getDataRange().getValues();
  let cuentaEncontrada = false;
  let nuevoSaldo = 0;

  for (let i = 1; i < ctaRows.length; i++) {
    if (String(ctaRows[i][0]) === String(payload.cuentaId)) {
      cuentaEncontrada = true;
      const tipoCuenta = String(ctaRows[i][2]);
      const monedaCuenta = String(ctaRows[i][3]);
      const montoEnMonedaCuenta = monedaCuenta === moneda
        ? monto
        : (monedaCuenta === 'USD' ? montoUSD : montoPYG);

      if (tipoCuenta === 'TARJETA_AGRO') {
        const deudaActual = Number(ctaRows[i][6]) || 0;
        const nuevaDeuda = payload.tipo === 'GASTO' ? deudaActual + montoEnMonedaCuenta : Math.max(0, deudaActual - montoEnMonedaCuenta);
        sheetCta.getRange(i + 1, 7).setValue(nuevaDeuda);
        nuevoSaldo = (Number(ctaRows[i][5]) || 0) - nuevaDeuda;
      } else {
        const saldoActual = Number(ctaRows[i][4]) || 0;
        nuevoSaldo = payload.tipo === 'INGRESO' ? saldoActual + montoEnMonedaCuenta : saldoActual - montoEnMonedaCuenta;
        sheetCta.getRange(i + 1, 5).setValue(nuevoSaldo);
      }
      break;
    }
  }

  if (!cuentaEncontrada) throw new Error('Cuenta no encontrada: ' + payload.cuentaId);

  sheetMov.appendRow([
    id,
    fecha,
    payload.tipo,
    payload.cuentaId,
    payload.cuentaDestinoId || '',
    payload.campanaId || 'GENERAL',
    payload.macroCategoria || 'LABORES_COMBUSTIBLE',
    payload.subCategoria || 'Operativo',
    payload.concepto || '',
    moneda,
    monto,
    tasa,
    montoPYG,
    montoUSD,
    payload.litrosGasoil || '',
    payload.precioLitro || '',
    payload.toneladasCabezas || '',
    payload.comprobanteNro || ''
  ]);

  return { id: id, fecha: fecha, montoPYG: montoPYG, montoUSD: montoUSD, nuevoSaldo: nuevoSaldo };
}

function registrarTransferenciaBimoneda(payload) {
  const sheetMov = getSheetByNameSafe(SHEET_NAMES.MOVIMIENTOS);
  const sheetCta = getSheetByNameSafe(SHEET_NAMES.CUENTAS);
  const tasa = Number(payload.tasaCambio) || getCotizacionVigente().referenciaBCP;
  const fecha = payload.fecha || formatDateDDMMYYYY(new Date());
  const id = 'TRF-' + new Date().getTime();

  const ctaRows = sheetCta.getDataRange().getValues();
  let idxOrigen = -1;
  let idxDestino = -1;

  for (let i = 1; i < ctaRows.length; i++) {
    if (String(ctaRows[i][0]) === String(payload.cuentaOrigenId)) idxOrigen = i;
    if (String(ctaRows[i][0]) === String(payload.cuentaDestinoId)) idxDestino = i;
  }

  if (idxOrigen === -1 || idxDestino === -1) {
    throw new Error('Debe seleccionar cuentas origen y destino válidas.');
  }

  const monedaOrigen = String(ctaRows[idxOrigen][3]);
  const monedaDestino = String(ctaRows[idxDestino][3]);
  const montoOrigen = Number(payload.montoOrigen) || 0;

  const montoPYG = monedaOrigen === 'PYG' ? Math.round(montoOrigen) : Math.round(montoOrigen * tasa);
  const montoUSD = monedaOrigen === 'USD' ? Number(montoOrigen.toFixed(2)) : Number((montoOrigen / tasa).toFixed(2));
  const montoAcreditarDestino = monedaDestino === 'PYG' ? montoPYG : montoUSD;

  const saldoOrigen = Number(ctaRows[idxOrigen][4]) || 0;
  const saldoDestino = Number(ctaRows[idxDestino][4]) || 0;

  sheetCta.getRange(idxOrigen + 1, 5).setValue(saldoOrigen - montoOrigen);
  sheetCta.getRange(idxDestino + 1, 5).setValue(saldoDestino + montoAcreditarDestino);

  sheetMov.appendRow([
    id,
    fecha,
    'TRANSFERENCIA',
    payload.cuentaOrigenId,
    payload.cuentaDestinoId,
    payload.campanaId || 'GENERAL',
    'FINANCIERO_IMPUESTOS',
    'Transferencia / Cambio Divisa',
    payload.concepto || 'Transferencia entre cuentas',
    monedaOrigen,
    montoOrigen,
    tasa,
    montoPYG,
    montoUSD,
    '',
    '',
    '',
    ''
  ]);

  return { id: id, fecha: fecha, montoPYG: montoPYG, montoUSD: montoUSD };
}

function pagarTarjetaAgroAtomico(payload) {
  return registrarTransferenciaBimoneda({
    cuentaOrigenId: payload.cuentaOrigenId,
    cuentaDestinoId: payload.tarjetaId,
    montoOrigen: payload.monto,
    tasaCambio: payload.tasaCambio,
    concepto: payload.concepto || 'Pago de Tarjeta Agro / Línea Rural'
  });
}

function pagarCuotaPrestamoAtomico(payload) {
  return registrarMovimientoAtomico({
    tipo: 'PAGO_CUOTA',
    cuentaId: payload.cuentaOrigenId,
    campanaId: payload.campanaId || 'GENERAL',
    macroCategoria: 'FINANCIERO_IMPUESTOS',
    subCategoria: 'Amortización Prenda / Préstamo',
    concepto: payload.concepto || 'Pago cuota de financiación agro',
    moneda: payload.moneda,
    monto: payload.monto,
    tasaCambio: payload.tasaCambio
  });
}

function ajustarSaldoCuentaAtomico(payload) {
  const sheetCta = getSheetByNameSafe(SHEET_NAMES.CUENTAS);
  const rows = sheetCta.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(payload.cuentaId)) {
      sheetCta.getRange(i + 1, 5).setValue(Number(payload.nuevoSaldo));
      return { cuentaId: payload.cuentaId, nuevoSaldo: Number(payload.nuevoSaldo) };
    }
  }
  throw new Error('Cuenta no encontrada para conciliación.');
}

// ============================================================================
// MÓDULO SIMPLE DE STOCK (UNIDADES, KG Y G)
// ============================================================================

function convertirCantidadStockBase(cantidad, unidad, tipoMedida) {
  if (tipoMedida === 'UNIDAD') {
    if (unidad !== 'unidad') {
      throw new Error('Este producto se maneja por unidad.');
    }
    return Math.round(cantidad * 100) / 100;
  }
  if (unidad !== 'kg' && unidad !== 'g') {
    throw new Error('Este producto se maneja por peso (kg o g).');
  }
  if (unidad === 'g') {
    return Math.round(cantidad) / 1000;
  }
  return Math.round(cantidad * 1000) / 1000;
}

function aplicarDeltaStockBase(stockActual, cantidad, unidad, tipoMedida, tipoMov) {
  const sign = tipoMov === 'ENTRADA' ? 1 : -1;
  if (tipoMedida === 'UNIDAD') {
    return (Math.round(stockActual * 100) + sign * Math.round(cantidad * 100)) / 100;
  }
  const actualGramos = Math.round(stockActual * 1000);
  const deltaGramos = unidad === 'g' ? Math.round(cantidad) : Math.round(cantidad * 1000);
  return (actualGramos + sign * deltaGramos) / 1000;
}

function formatHoraHHMM(dateObj) {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  return h + ':' + m;
}

function crearProductoStockAtomico(payload) {
  const nombre = String(payload.nombre || '').trim();
  if (!nombre) throw new Error('El nombre del producto es obligatorio.');

  const tipoMedida = String(payload.tipoMedida || 'UNIDAD') === 'PESO' ? 'PESO' : 'UNIDAD';
  const unidadInicial = payload.unidadInicial || (tipoMedida === 'PESO' ? 'kg' : 'unidad');
  const stockInicialRaw = Number(payload.stockInicial) || 0;
  const stockInicialBase = stockInicialRaw > 0
    ? convertirCantidadStockBase(stockInicialRaw, unidadInicial, tipoMedida)
    : 0;
  const stockMinimo = Number(payload.stockMinimo) || 0;
  const categoria = String(payload.categoria || 'General').trim() || 'General';

  const sheetProd = getOrCreateStockSheet(SHEET_NAMES.STOCK_PRODUCTOS, SCHEMA.STOCK_PRODUCTOS);
  const sheetMov = getOrCreateStockSheet(SHEET_NAMES.STOCK_MOVIMIENTOS, SCHEMA.STOCK_MOVIMIENTOS);

  const now = new Date();
  const id = 'STK-' + now.getTime();
  const fecha = formatDateDDMMYYYY(now);
  const hora = formatHoraHHMM(now);

  sheetProd.appendRow([
    id,
    nombre,
    categoria,
    tipoMedida,
    stockInicialBase,
    stockMinimo,
    stockInicialBase > 0 ? fecha : '',
    stockInicialBase > 0 ? hora : '',
    stockInicialBase > 0 ? stockInicialRaw : '',
    stockInicialBase > 0 ? unidadInicial : '',
    '',
    '',
    '',
    '',
    'TRUE'
  ]);

  if (stockInicialBase > 0) {
    sheetMov.appendRow([
      'SMOV-' + now.getTime(),
      fecha,
      hora,
      id,
      nombre,
      'ENTRADA',
      stockInicialRaw,
      unidadInicial,
      stockInicialBase,
      stockInicialBase,
      'Stock inicial',
      'FALSE',
      ''
    ]);
  }

  return {
    id: id,
    nombre: nombre,
    categoria: categoria,
    tipoMedida: tipoMedida,
    stockActual: stockInicialBase,
    stockMinimo: stockMinimo,
    activo: true
  };
}

function registrarMovimientoStockAtomico(payload) {
  const sheetProd = getOrCreateStockSheet(SHEET_NAMES.STOCK_PRODUCTOS, SCHEMA.STOCK_PRODUCTOS);
  const sheetMov = getOrCreateStockSheet(SHEET_NAMES.STOCK_MOVIMIENTOS, SCHEMA.STOCK_MOVIMIENTOS);

  const cantidad = Number(payload.cantidad) || 0;
  if (cantidad <= 0) throw new Error('La cantidad debe ser mayor a cero.');

  const tipoMov = String(payload.tipo) === 'SALIDA' ? 'SALIDA' : 'ENTRADA';
  const rows = sheetProd.getDataRange().getValues();
  let rowIndex = -1;
  let producto = null;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(payload.productoId)) {
      rowIndex = i + 1;
      producto = rows[i];
      break;
    }
  }

  if (!producto) throw new Error('Producto no encontrado: ' + payload.productoId);

  const tipoMedida = String(producto[3] || 'UNIDAD') === 'PESO' ? 'PESO' : 'UNIDAD';
  const unidad = String(payload.unidad || (tipoMedida === 'PESO' ? 'kg' : 'unidad'));
  const cantidadBase = convertirCantidadStockBase(cantidad, unidad, tipoMedida);
  const stockActual = Number(producto[4]) || 0;
  const nuevoStock = aplicarDeltaStockBase(stockActual, cantidad, unidad, tipoMedida, tipoMov);

  if (nuevoStock < 0) {
    throw new Error('Stock insuficiente. Disponible: ' + stockActual + (tipoMedida === 'PESO' ? ' kg' : ' u'));
  }

  const now = new Date();
  const fecha = payload.fecha || formatDateDDMMYYYY(now);
  const hora = payload.hora || formatHoraHHMM(now);
  const movId = 'SMOV-' + now.getTime();
  const productoNombre = String(producto[1]);
  const montoVenta = tipoMov === 'SALIDA' ? Math.round(Number(payload.montoVenta) || 0) : 0;

  sheetProd.getRange(rowIndex, 5).setValue(nuevoStock);
  if (tipoMov === 'ENTRADA') {
    sheetProd.getRange(rowIndex, 7, 1, 4).setValues([[fecha, hora, cantidad, unidad]]);
  } else {
    sheetProd.getRange(rowIndex, 11, 1, 4).setValues([[fecha, hora, cantidad, unidad]]);
  }

  sheetMov.appendRow([
    movId,
    fecha,
    hora,
    String(producto[0]),
    productoNombre,
    tipoMov,
    cantidad,
    unidad,
    cantidadBase,
    nuevoStock,
    payload.nota || '',
    'FALSE',
    montoVenta > 0 ? montoVenta : ''
  ]);

  return {
    id: movId,
    fecha: fecha,
    hora: hora,
    productoId: String(producto[0]),
    productoNombre: productoNombre,
    tipo: tipoMov,
    cantidad: cantidad,
    unidad: unidad,
    cantidadBase: cantidadBase,
    stockResultante: nuevoStock,
    montoVenta: montoVenta > 0 ? montoVenta : undefined,
    nota: payload.nota || ''
  };
}

function anularMovimientoStockAtomico(payload) {
  const sheetProd = getOrCreateStockSheet(SHEET_NAMES.STOCK_PRODUCTOS, SCHEMA.STOCK_PRODUCTOS);
  const sheetMov = getOrCreateStockSheet(SHEET_NAMES.STOCK_MOVIMIENTOS, SCHEMA.STOCK_MOVIMIENTOS);

  const movRows = sheetMov.getDataRange().getValues();
  let movRowIdx = -1;
  let movRow = null;
  for (let i = 1; i < movRows.length; i++) {
    if (String(movRows[i][0]) === String(payload.movimientoId)) {
      movRowIdx = i + 1;
      movRow = movRows[i];
      break;
    }
  }
  if (!movRow || String(movRow[11]).toUpperCase() === 'TRUE') {
    throw new Error('Movimiento de stock no encontrado o ya anulado.');
  }

  const productoId = String(movRow[3]);
  const tipoMov = String(movRow[5]);
  const cantidad = Number(movRow[6]) || 0;
  const unidad = String(movRow[7]);

  const prodRows = sheetProd.getDataRange().getValues();
  for (let i = 1; i < prodRows.length; i++) {
    if (String(prodRows[i][0]) === productoId) {
      const tipoMedida = String(prodRows[i][3] || 'UNIDAD') === 'PESO' ? 'PESO' : 'UNIDAD';
      const stockActual = Number(prodRows[i][4]) || 0;
      const tipoReverso = tipoMov === 'ENTRADA' ? 'SALIDA' : 'ENTRADA';
      const stockRevertido = aplicarDeltaStockBase(stockActual, cantidad, unidad, tipoMedida, tipoReverso);
      if (stockRevertido < 0) {
        throw new Error('No se puede anular esta entrada porque el stock quedaría negativo.');
      }
      sheetProd.getRange(i + 1, 5).setValue(stockRevertido);
      break;
    }
  }

  sheetMov.getRange(movRowIdx, 12).setValue('TRUE');
  return { ok: true, movimientoId: payload.movimientoId };
}

function registrarMovimientosStockLoteAtomico(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    throw new Error('Agregá al menos un producto a la lista.');
  }

  const tipoMov = String(payload.tipo) === 'SALIDA' ? 'SALIDA' : 'ENTRADA';
  const nota = payload.nota ? String(payload.nota) : '';
  const sheetProd = getOrCreateStockSheet(SHEET_NAMES.STOCK_PRODUCTOS, SCHEMA.STOCK_PRODUCTOS);
  const sheetMov = getOrCreateStockSheet(SHEET_NAMES.STOCK_MOVIMIENTOS, SCHEMA.STOCK_MOVIMIENTOS);

  const prodRows = sheetProd.getDataRange().getValues();
  const prodMap = {};
  for (let i = 1; i < prodRows.length; i++) {
    const id = String(prodRows[i][0]);
    if (id) {
      prodMap[id] = {
        rowIndex: i + 1,
        nombre: String(prodRows[i][1]),
        tipoMedida: String(prodRows[i][3] || 'UNIDAD') === 'PESO' ? 'PESO' : 'UNIDAD',
        stockActual: Number(prodRows[i][4]) || 0
      };
    }
  }

  const now = new Date();
  const fecha = payload.fecha || formatDateDDMMYYYY(now);
  const hora = payload.hora || formatHoraHHMM(now);
  const baseTs = now.getTime();
  const resultados = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const prod = prodMap[String(item.productoId)];
    if (!prod) {
      throw new Error('Producto no encontrado: ' + item.productoId);
    }
    const cantidad = Number(item.cantidad) || 0;
    if (cantidad <= 0) {
      throw new Error('La cantidad para "' + prod.nombre + '" debe ser mayor a cero.');
    }
    const unidad = String(item.unidad || (prod.tipoMedida === 'PESO' ? 'kg' : 'unidad'));
    const cantidadBase = convertirCantidadStockBase(cantidad, unidad, prod.tipoMedida);
    const nuevoStock = aplicarDeltaStockBase(prod.stockActual, cantidad, unidad, prod.tipoMedida, tipoMov);

    if (nuevoStock < 0) {
      throw new Error('Stock insuficiente para "' + prod.nombre + '". Disponible: ' + prod.stockActual + (prod.tipoMedida === 'PESO' ? ' kg' : ' u'));
    }

    prod.stockActual = nuevoStock;
    const movId = 'SMOV-' + baseTs + '-' + (idx + 1);
    const montoVenta = tipoMov === 'SALIDA' ? Math.round(Number(item.montoVenta) || 0) : 0;

    resultados.push({
      id: movId,
      fecha: fecha,
      hora: hora,
      productoId: String(item.productoId),
      productoNombre: prod.nombre,
      tipo: tipoMov,
      cantidad: cantidad,
      unidad: unidad,
      cantidadBase: cantidadBase,
      stockResultante: nuevoStock,
      montoVenta: montoVenta > 0 ? montoVenta : undefined,
      nota: nota,
      rowIndex: prod.rowIndex
    });
  }

  // Aplicar todas las actualizaciones al sheet de productos y movimientos
  for (let i = 0; i < resultados.length; i++) {
    const r = resultados[i];
    sheetProd.getRange(r.rowIndex, 5).setValue(r.stockResultante);
    if (tipoMov === 'ENTRADA') {
      sheetProd.getRange(r.rowIndex, 7, 1, 4).setValues([[r.fecha, r.hora, r.cantidad, r.unidad]]);
    } else {
      sheetProd.getRange(r.rowIndex, 11, 1, 4).setValues([[r.fecha, r.hora, r.cantidad, r.unidad]]);
    }
    sheetMov.appendRow([
      r.id,
      r.fecha,
      r.hora,
      r.productoId,
      r.productoNombre,
      r.tipo,
      r.cantidad,
      r.unidad,
      r.cantidadBase,
      r.stockResultante,
      r.nota,
      'FALSE',
      r.montoVenta || ''
    ]);
  }

  return resultados;
}

function editarProductoStockAtomico(payload) {
  const productoId = String(payload.productoId || '').trim();
  if (!productoId) throw new Error('ID de producto requerido.');

  const sheetProd = getOrCreateStockSheet(SHEET_NAMES.STOCK_PRODUCTOS, SCHEMA.STOCK_PRODUCTOS);
  const rows = sheetProd.getDataRange().getValues();
  let rowIndex = -1;
  let rowData = null;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === productoId) {
      rowIndex = i + 1;
      rowData = rows[i];
      break;
    }
  }

  if (!rowData) throw new Error('Producto no encontrado: ' + productoId);

  const nombre = payload.nombre !== undefined ? String(payload.nombre).trim() : String(rowData[1]);
  if (!nombre) throw new Error('El nombre del producto es obligatorio.');

  const categoria = payload.categoria !== undefined ? (String(payload.categoria).trim() || 'General') : String(rowData[2] || 'General');
  const tipoMedida = String(rowData[3] || 'UNIDAD') === 'PESO' ? 'PESO' : 'UNIDAD';
  const stockMinimo = payload.stockMinimo !== undefined ? (Number(payload.stockMinimo) || 0) : (Number(rowData[5]) || 0);

  const prevStock = Number(rowData[4]) || 0;
  let stockActual = prevStock;
  if (payload.stockActual !== undefined && payload.stockActual !== null) {
    const unidadAjuste = payload.unidadAjuste || (tipoMedida === 'PESO' ? 'kg' : 'unidad');
    stockActual = convertirCantidadStockBase(Number(payload.stockActual) || 0, unidadAjuste, tipoMedida);
  }

  const activo = payload.activo === false ? 'FALSE' : 'TRUE';

  sheetProd.getRange(rowIndex, 2).setValue(nombre);
  sheetProd.getRange(rowIndex, 3).setValue(categoria);
  sheetProd.getRange(rowIndex, 5).setValue(stockActual);
  sheetProd.getRange(rowIndex, 6).setValue(stockMinimo);
  sheetProd.getRange(rowIndex, 15).setValue(activo);

  const delta = tipoMedida === 'PESO'
    ? Math.round((stockActual - prevStock) * 1000) / 1000
    : Math.round((stockActual - prevStock) * 100) / 100;

  if (delta !== 0) {
    const sheetMov = getOrCreateStockSheet(SHEET_NAMES.STOCK_MOVIMIENTOS, SCHEMA.STOCK_MOVIMIENTOS);
    const now = new Date();
    const tipoAjuste = delta > 0 ? 'ENTRADA' : 'SALIDA';
    const absDelta = Math.abs(delta);
    const unidadBase = tipoMedida === 'PESO' ? 'kg' : 'unidad';
    sheetMov.appendRow([
      'SMOV-' + now.getTime(),
      formatDateDDMMYYYY(now),
      formatHoraHHMM(now),
      productoId,
      nombre,
      tipoAjuste,
      absDelta,
      unidadBase,
      absDelta,
      stockActual,
      'Ajuste manual de inventario',
      'FALSE',
      ''
    ]);
  }

  return {
    id: productoId,
    nombre: nombre,
    categoria: categoria,
    tipoMedida: tipoMedida,
    stockActual: stockActual,
    stockMinimo: stockMinimo,
    activo: activo === 'TRUE'
  };
}




