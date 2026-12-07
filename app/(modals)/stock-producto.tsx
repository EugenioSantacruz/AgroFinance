import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Package,
  Plus,
  Scale,
  X,
} from 'lucide-react-native';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/context/ThemeContext';
import { useCrearProductoStock } from '../../src/hooks/useStock';
import {
  ProductoStock,
  TipoMedidaStock,
  UnidadStock,
} from '../../src/types/stock';
import { formatStockQuantity } from '../../src/utils/stock';

export default function StockProductoModal() {
  const router = useRouter();
  const { theme } = useTheme();
  const crearMutation = useCrearProductoStock();
  const nombreInputRef = useRef<any>(null);

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipoMedida, setTipoMedida] = useState<TipoMedidaStock>('PESO');
  const [stockInicialText, setStockInicialText] = useState('');
  const [unidadInicial, setUnidadInicial] = useState<UnidadStock>('kg');
  const [stockMinimoText, setStockMinimoText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [creadosSesion, setCreadosSesion] = useState<ProductoStock[]>([]);
  const [ultimoGuardadoMsg, setUltimoGuardadoMsg] = useState('');

  const handleSelectTipo = (t: TipoMedidaStock) => {
    setTipoMedida(t);
    setUnidadInicial(t === 'PESO' ? 'kg' : 'unidad');
  };

  const handleGuardar = (cerrarAlTerminar: boolean) => {
    setErrorMsg('');
    setUltimoGuardadoMsg('');

    if (!nombre.trim()) {
      setErrorMsg('Ingresá el nombre del producto.');
      return;
    }

    const stockInicial = Number(stockInicialText.replace(',', '.')) || 0;
    const stockMinimo = Number(stockMinimoText.replace(',', '.')) || 0;

    crearMutation.mutate(
      {
        nombre: nombre.trim(),
        categoria: categoria.trim() || 'General',
        tipoMedida,
        stockInicial,
        unidadInicial,
        stockMinimo,
      },
      {
        onSuccess: (nuevo) => {
          if (cerrarAlTerminar) {
            router.back();
            return;
          }
          setCreadosSesion((prev) => [nuevo, ...prev]);
          setUltimoGuardadoMsg(
            `"${nuevo.nombre}" guardado (${formatStockQuantity(
              nuevo.stockActual,
              nuevo.tipoMedida
            )})`
          );
          // Limpiar campos para cargar el siguiente en 1 segundo
          setNombre('');
          setStockInicialText('');
          setStockMinimoText('');
          setTimeout(() => {
            nombreInputRef.current?.focus();
          }, 80);
        },
        onError: (err) =>
          setErrorMsg(err instanceof Error ? err.message : String(err)),
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Agregar Productos
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {creadosSesion.length > 0
              ? `${creadosSesion.length} ${
                  creadosSesion.length === 1
                    ? 'producto agregado'
                    : 'productos agregados'
                } recién`
              : 'Cargá uno o varios productos seguidos'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <X size={20} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {ultimoGuardadoMsg ? (
          <View
            style={[
              styles.successBanner,
              {
                backgroundColor: theme.successSoft,
                borderColor: theme.success,
              },
            ]}
          >
            <CheckCircle2 size={18} color={theme.success} />
            <Text style={[styles.successBannerText, { color: theme.success }]}>
              {ultimoGuardadoMsg}. ¡Listo para cargar el siguiente!
            </Text>
          </View>
        ) : null}

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          NOMBRE DEL PRODUCTO
        </Text>
        <TextInput
          ref={nombreInputRef}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Ej: Semilla de Soja, Bolsas, Urea..."
          placeholderTextColor={theme.textMuted}
          returnKeyType="next"
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderStrong,
              color: theme.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          CATEGORÍA (OPCIONAL)
        </Text>
        <TextInput
          value={categoria}
          onChangeText={setCategoria}
          placeholder="Ej: Insumos, Granos, General"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          ¿CÓMO SE MIDE ESTE PRODUCTO?
        </Text>
        <View style={styles.typeRow}>
          <TouchableOpacity
            onPress={() => handleSelectTipo('PESO')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipoMedida === 'PESO' ? theme.primary : theme.surface,
                borderColor:
                  tipoMedida === 'PESO' ? theme.primary : theme.border,
              },
            ]}
          >
            <Scale
              size={18}
              color={tipoMedida === 'PESO' ? '#FFFFFF' : theme.primary}
            />
            <Text
              style={[
                styles.typeBtnText,
                {
                  color: tipoMedida === 'PESO' ? '#FFFFFF' : theme.textPrimary,
                },
              ]}
            >
              Por Peso (kg / g)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleSelectTipo('UNIDAD')}
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  tipoMedida === 'UNIDAD' ? theme.primary : theme.surface,
                borderColor:
                  tipoMedida === 'UNIDAD' ? theme.primary : theme.border,
              },
            ]}
          >
            <Package
              size={18}
              color={tipoMedida === 'UNIDAD' ? '#FFFFFF' : theme.primary}
            />
            <Text
              style={[
                styles.typeBtnText,
                {
                  color:
                    tipoMedida === 'UNIDAD' ? '#FFFFFF' : theme.textPrimary,
                },
              ]}
            >
              Por Unidad
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          STOCK INICIAL (OPCIONAL)
        </Text>
        <View style={styles.qtyRow}>
          <TextInput
            value={stockInicialText}
            onChangeText={setStockInicialText}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
          />
          {tipoMedida === 'PESO' ? (
            <View style={styles.unitGroup}>
              {(['kg', 'g'] as UnidadStock[]).map((u) => {
                const active = unidadInicial === u;
                return (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setUnidadInicial(u)}
                    style={[
                      styles.unitBtn,
                      {
                        backgroundColor: active
                          ? theme.primary
                          : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.unitBtnText,
                        { color: active ? '#FFFFFF' : theme.textPrimary },
                      ]}
                    >
                      {u}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View
              style={[
                styles.unitBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[styles.unitBtnText, { color: theme.textSecondary }]}
              >
                unidad
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.label, { color: theme.textSecondary }]}>
          ALERTA DE STOCK MÍNIMO EN {tipoMedida === 'PESO' ? 'KG' : 'UNIDADES'}{' '}
          (OPCIONAL)
        </Text>
        <TextInput
          value={stockMinimoText}
          onChangeText={setStockMinimoText}
          keyboardType="decimal-pad"
          placeholder="0 (sin alerta)"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />

        {errorMsg ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: theme.danger,
              },
            ]}
          >
            <AlertCircle size={18} color={theme.danger} />
            <Text style={[styles.errorText, { color: theme.danger }]}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        {/* Botones de acción: Guardar y cargar otro (rápido) o Guardar y salir */}
        <View style={styles.actionsStack}>
          <TouchableOpacity
            onPress={() => handleGuardar(false)}
            disabled={crearMutation.isPending}
            style={[
              styles.submitBtn,
              {
                backgroundColor: theme.primary,
                opacity: crearMutation.isPending ? 0.6 : 1,
              },
            ]}
          >
            {crearMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Plus size={18} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>
                  Guardar y agregar otro
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleGuardar(true)}
            disabled={crearMutation.isPending}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderStrong,
                opacity: crearMutation.isPending ? 0.6 : 1,
              },
            ]}
          >
            <Check size={16} color={theme.textPrimary} />
            <Text
              style={[styles.secondaryBtnText, { color: theme.textPrimary }]}
            >
              Guardar y volver al Stock
            </Text>
          </TouchableOpacity>
        </View>

        {/* Lista compacta de productos cargados en esta sesión */}
        {creadosSesion.length > 0 && (
          <View
            style={[
              styles.sessionListCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sessionTitle, { color: theme.textMuted }]}>
              AGREGADOS EN ESTA SESIÓN ({creadosSesion.length})
            </Text>
            {creadosSesion.map((p) => (
              <View key={p.id} style={styles.sessionRow}>
                <Text
                  style={[styles.sessionName, { color: theme.textPrimary }]}
                >
                  {p.nombre}
                </Text>
                <Text
                  style={[styles.sessionQty, { color: theme.primary }]}
                >
                  {formatStockQuantity(p.stockActual, p.tipoMedida)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '900' },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  closeBtn: { padding: 8, borderRadius: RADIUS.full },
  content: {
    padding: SPACING.lg,
    gap: 12,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 48,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  successBannerText: { fontSize: 13, fontWeight: '800', flex: 1 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginTop: 4 },
  input: {
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  typeBtnText: { fontSize: 14, fontWeight: '800' },
  qtyRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  unitGroup: { flexDirection: 'row', gap: 6 },
  unitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  unitBtnText: { fontSize: 14, fontWeight: '800' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, fontWeight: '700', flex: 1 },
  actionsStack: { gap: 10, marginTop: 6 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
  sessionListCard: {
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 6,
    marginTop: 4,
  },
  sessionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  sessionName: { fontSize: 13, fontWeight: '700' },
  sessionQty: { fontSize: 13, fontWeight: '800' },
});
