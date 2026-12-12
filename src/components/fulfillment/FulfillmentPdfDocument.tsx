import React from 'react';
import path from 'path';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import {
  FulfillmentOrderSummary,
  getFulfillmentOrderParcelStats,
  buildSameRecipientOrderMap,
} from '@/types/fulfillment';

function buildFulfillmentPickingList(orders: FulfillmentOrderSummary[]) {
  const map = new Map<string, { name: string; variant?: string; quantity: number }>();
  for (const order of orders) {
    for (const item of order.items || []) {
      const name = String(item.name || 'Produs').trim();
      const variant = item.variant ? String(item.variant).trim() : '';
      const key = `${name}::${variant}`.toLowerCase();
      const qty = Number(item.quantity || 1);
      const existing = map.get(key);
      if (existing) {
        existing.quantity += qty;
      } else {
        map.set(key, { name, variant: variant || undefined, quantity: qty });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.quantity - a.quantity);
}

export interface FulfillmentPdfOrder extends FulfillmentOrderSummary {
  createdAtIso: string;
}

const fontPath = path.join(process.cwd(), 'public', 'fonts', 'Geist-Regular.ttf');
Font.register({
  family: 'Geist',
  src: fontPath,
});

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontFamily: 'Geist',
    fontSize: 9,
    color: '#0f172a',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottom: '2pt solid #e32f8c',
    paddingBottom: 10,
    marginBottom: 12,
  },
  brandTag: {
    fontSize: 8,
    color: '#e32f8c',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    fontSize: 16,
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 8,
    color: '#64748b',
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: '#f8fafc',
    border: '1pt solid #e2e8f0',
    borderRadius: 6,
    padding: 8,
  },
  kpiLabel: {
    fontSize: 7,
    color: '#64748b',
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 14,
    color: '#0f172a',
    marginTop: 2,
  },
  kpiSub: {
    fontSize: 7,
    color: '#64748b',
    marginTop: 1,
  },
  giftAlertBox: {
    backgroundColor: '#fdf2f8',
    border: '1.5pt solid #e32f8c',
    borderRadius: 6,
    padding: 9,
    marginBottom: 12,
  },
  giftAlertTitle: {
    fontSize: 9,
    color: '#be185d',
    marginBottom: 4,
  },
  giftAlertLine: {
    fontSize: 8,
    color: '#831843',
    marginTop: 2,
  },
  sectionHeader: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    padding: '6 10',
    borderRadius: 5,
    fontSize: 9,
    marginBottom: 8,
    marginTop: 4,
  },
  pickingTable: {
    border: '1pt solid #cbd5e1',
    borderRadius: 6,
    marginBottom: 14,
    overflow: 'hidden',
  },
  pickingRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderBottom: '1pt solid #cbd5e1',
    padding: '5 8',
    fontSize: 7.5,
    color: '#475569',
    textTransform: 'uppercase',
  },
  pickingRow: {
    flexDirection: 'row',
    borderBottom: '0.5pt solid #e2e8f0',
    padding: '5 8',
    fontSize: 8.5,
    alignItems: 'center',
  },
  dayBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderLeft: '3pt solid #e32f8c',
    padding: '6 10',
    marginTop: 10,
    marginBottom: 8,
    borderRadius: 4,
  },
  dayTitle: {
    fontSize: 10,
    color: '#0f172a',
  },
  dayCount: {
    fontSize: 8,
    color: '#475569',
  },
  card: {
    border: '1pt solid #cbd5e1',
    borderRadius: 6,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardHighlight: {
    border: '1.5pt solid #e32f8c',
    borderRadius: 6,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderBottom: '1pt solid #e2e8f0',
    padding: '6 10',
  },
  cardHeaderHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fdf2f8',
    borderBottom: '1pt solid #fbcfe8',
    padding: '6 10',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  pillDark: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    fontSize: 7,
    padding: '2 5',
    borderRadius: 3,
  },
  pillPink: {
    backgroundColor: '#e32f8c',
    color: '#ffffff',
    fontSize: 7,
    padding: '2 6',
    borderRadius: 3,
  },
  pillGift: {
    backgroundColor: '#be185d',
    color: '#ffffff',
    fontSize: 7,
    padding: '2 6',
    borderRadius: 3,
  },
  pillPriority: {
    backgroundColor: '#ffedd5',
    color: '#9a3412',
    fontSize: 7,
    padding: '2 5',
    borderRadius: 3,
  },
  pillCod: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    border: '0.5pt solid #fcd34d',
    fontSize: 7.5,
    padding: '2 6',
    borderRadius: 4,
  },
  pillPaid: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    border: '0.5pt solid #86efac',
    fontSize: 7.5,
    padding: '2 6',
    borderRadius: 4,
  },
  multiBanner: {
    backgroundColor: '#eef2ff',
    borderBottom: '1pt solid #c7d2fe',
    padding: '4 10',
    fontSize: 7.5,
    color: '#312e81',
  },
  siblingBanner: {
    backgroundColor: '#fffbeb',
    borderBottom: '1pt solid #fde68a',
    padding: '4 10',
    fontSize: 7.5,
    color: '#92400e',
  },
  cardBody: {
    padding: '8 10',
  },
  twoCols: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  col: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 6.5,
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 1,
  },
  fieldMain: {
    fontSize: 9,
    color: '#0f172a',
  },
  fieldSub: {
    fontSize: 7.5,
    color: '#475569',
    marginTop: 1,
  },
  giftBox: {
    backgroundColor: '#fdf2f8',
    border: '1pt solid #f472b6',
    borderLeft: '3pt solid #e32f8c',
    borderRadius: 4,
    padding: '5 8',
    marginBottom: 6,
  },
  giftTitle: {
    fontSize: 7.5,
    color: '#be185d',
  },
  giftMsg: {
    fontSize: 8.5,
    color: '#831843',
    marginTop: 2,
  },
  itemsBox: {
    borderTop: '0.5pt solid #e2e8f0',
    paddingTop: 5,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2.5,
    borderBottom: '0.5pt solid #f1f5f9',
  },
  qtyBadge: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    fontSize: 7.5,
    padding: '1.5 5',
    borderRadius: 3,
    marginRight: 6,
  },
  footer: {
    position: 'absolute',
    bottom: 12,
    left: 24,
    right: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7,
    color: '#94a3b8',
  },
});

function formatRoDayKey(iso: string): string {
  if (!iso) return 'Dată necunoscută';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Dată necunoscută';
  return d.toLocaleDateString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatRoDayLabel(iso: string): string {
  if (!iso) return 'Dată necunoscută';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Dată necunoscută';
  return d.toLocaleDateString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function FulfillmentPdfDocument({ orders }: { orders: FulfillmentPdfOrder[] }) {
  const pickingList = buildFulfillmentPickingList(orders);
  const totalPieces = pickingList.reduce((acc, p) => acc + p.quantity, 0);
  const codOrders = orders.filter((o) => String(o.paymentMethod || '').toLowerCase() === 'cod');
  const cardOrders = orders.length - codOrders.length;
  const giftOrders = orders.filter((o) => o.giftPackaging || o.giftMessage);
  const multiOrders = orders.filter((o) => getFulfillmentOrderParcelStats(o.items).isMultiProductParcel);
  const sameRecipientMap = buildSameRecipientOrderMap(orders);

  const generatedAt = new Date().toLocaleString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Group orders by day (preserving newest-first day order)
  const dayMap = new Map<string, { label: string; orders: FulfillmentPdfOrder[] }>();
  for (const order of orders) {
    const key = formatRoDayKey(order.createdAtIso);
    if (!dayMap.has(key)) {
      dayMap.set(key, { label: formatRoDayLabel(order.createdAtIso), orders: [] });
    }
    dayMap.get(key)!.orders.push(order);
  }
  const dayGroups = Array.from(dayMap.entries());

  let runningParcelIndex = 0;

  return (
    <Document title={`Fulfillment TrenZone - ${generatedAt}`}>
      <Page size="A4" style={styles.page}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTag}>TRENZONE • LOGISTICĂ &amp; FULFILLMENT</Text>
            <Text style={styles.title}>Listă Comenzi pentru Ambalare</Text>
            <Text style={styles.subtitle}>Generat la: {generatedAt} • Grupate pe zile (1 card = 1 colet)</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 10, color: '#0f172a' }}>{orders.length} comenzi</Text>
            <Text style={{ fontSize: 7.5, color: '#64748b' }}>{dayGroups.length} {dayGroups.length === 1 ? 'zi' : 'zile'}</Text>
          </View>
        </View>

        {/* KPI SUMMARY */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Comenzi Totale</Text>
            <Text style={styles.kpiValue}>{orders.length}</Text>
            <Text style={styles.kpiSub}>{multiOrders.length} cu mai multe produse</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Articole de Cules</Text>
            <Text style={[styles.kpiValue, { color: '#e32f8c' }]}>{totalPieces} buc.</Text>
            <Text style={styles.kpiSub}>{pickingList.length} tipuri SKU</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Ramburs / Card</Text>
            <Text style={styles.kpiValue}>{codOrders.length} COD</Text>
            <Text style={styles.kpiSub}>{cardOrders} achitate card</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Ambalare Cadou</Text>
            <Text style={[styles.kpiValue, { color: giftOrders.length > 0 ? '#be185d' : '#0f172a' }]}>
              {giftOrders.length}
            </Text>
            <Text style={styles.kpiSub}>cu etichetă cadou</Text>
          </View>
        </View>

        {/* GIFT ALERT SUMMARY */}
        {giftOrders.length > 0 && (
          <View style={styles.giftAlertBox}>
            <Text style={styles.giftAlertTitle}>
              ATENȚIE AMBALARE CADOU: {giftOrders.length} {giftOrders.length === 1 ? 'comandă necesită' : 'comenzi necesită'} ambalare cadou
            </Text>
            {giftOrders.map((go, idx) => (
              <Text key={go.id || idx} style={styles.giftAlertLine}>
                • {go.id} — {go.customer} {go.giftMessage ? '(are mesaj cadou)' : '(fără mesaj)'}
              </Text>
            ))}
          </View>
        )}

        {/* PICKING LIST */}
        <Text style={styles.sectionHeader}>
          1. SUMAR CULES ARTICOLE DIN DEPOZIT (PICKING LIST) — TOTAL {totalPieces} BUC.
        </Text>
        <View style={styles.pickingTable}>
          <View style={styles.pickingRowHeader}>
            <Text style={{ width: '8%' }}>#</Text>
            <Text style={{ width: '74%' }}>Produs &amp; Variantă</Text>
            <Text style={{ width: '18%', textAlign: 'right' }}>Cantitate</Text>
          </View>
          {pickingList.map((row, idx) => (
            <View key={idx} style={styles.pickingRow} wrap={false}>
              <Text style={{ width: '8%', color: '#64748b' }}>{idx + 1}.</Text>
              <Text style={{ width: '74%', color: '#0f172a' }}>
                {row.name}
                {row.variant ? ` (${row.variant})` : ''}
              </Text>
              <Text style={{ width: '18%', textAlign: 'right', color: '#e32f8c' }}>{row.quantity} buc.</Text>
            </View>
          ))}
        </View>

        {/* ORDERS BY DAY */}
        <Text style={styles.sectionHeader}>
          2. COMENZI ÎMPĂRȚITE PE ZILE (DETALII AMBALARE COLETE)
        </Text>

        {dayGroups.map(([dayKey, group]) => (
          <View key={dayKey}>
            <View style={styles.dayBanner} wrap={false}>
              <Text style={styles.dayTitle}>
                ZIUA: {dayKey} ({group.label})
              </Text>
              <Text style={styles.dayCount}>
                {group.orders.length} {group.orders.length === 1 ? 'comandă' : 'comenzi'}
              </Text>
            </View>

            {group.orders.map((order) => {
              runningParcelIndex += 1;
              const isCod = String(order.paymentMethod || '').toLowerCase() === 'cod';
              const parcelStats = getFulfillmentOrderParcelStats(order.items || []);
              const siblingOrders = sameRecipientMap.get(order.id) || [];
              const isGift = Boolean(order.giftPackaging || order.giftMessage);
              const highlight = isGift || parcelStats.isMultiProductParcel;

              return (
                <View key={order.supabaseId || order.id} style={highlight ? styles.cardHighlight : styles.card} wrap={false}>
                  <View style={highlight ? styles.cardHeaderHighlight : styles.cardHeader}>
                    <View style={styles.headerLeft}>
                      <Text style={styles.pillDark}>COLET #{runningParcelIndex}</Text>
                      <Text style={{ fontSize: 10, color: '#0f172a' }}>{order.id}</Text>
                      <Text style={{ fontSize: 7.5, color: '#64748b' }}>{order.date}</Text>
                      {parcelStats.isMultiProductParcel ? (
                        <Text style={styles.pillPink}>
                          {parcelStats.distinctItemsCount} PRODUSE · {parcelStats.totalPiecesCount} BUC. (1 COLET)
                        </Text>
                      ) : (
                        <Text style={{ fontSize: 7.5, color: '#475569' }}>1 buc. (1 colet)</Text>
                      )}
                      {isGift && <Text style={styles.pillGift}>AMBALAJ CADOU</Text>}
                      {order.priorityProcessing && <Text style={styles.pillPriority}>PRIORITAR</Text>}
                    </View>
                    <View>
                      {isCod ? (
                        <Text style={styles.pillCod}>RAMBURS: {order.total}</Text>
                      ) : (
                        <Text style={styles.pillPaid}>ACHITAT CARD (0 DE ÎNCASAT)</Text>
                      )}
                    </View>
                  </View>

                  {parcelStats.isMultiProductParcel && (
                    <View style={styles.multiBanner}>
                      <Text>
                        ACEEAȘI LIVRARE: Puneți TOATE cele {parcelStats.distinctItemsCount} articole ({parcelStats.totalPiecesCount} buc.) de mai jos într-un SINGUR colet pentru {order.customer}.
                      </Text>
                    </View>
                  )}

                  {siblingOrders.length > 0 && (
                    <View style={styles.siblingBanner}>
                      <Text>
                        Atenție: același destinatar ({order.customer}) mai apare și în comanda {siblingOrders.join(', ')}.
                      </Text>
                    </View>
                  )}

                  <View style={styles.cardBody}>
                    <View style={styles.twoCols}>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>Destinatar</Text>
                        <Text style={styles.fieldMain}>{order.customer}</Text>
                        <Text style={styles.fieldSub}>Tel: {order.customerPhone}</Text>
                        {order.customerEmail && order.customerEmail !== 'N/A' && (
                          <Text style={styles.fieldSub}>{order.customerEmail}</Text>
                        )}
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>
                          Adresă ({order.shippingType === 'pudo' ? 'Easybox / Locker' : 'Curier Domiciliu'})
                        </Text>
                        <Text style={styles.fieldMain}>{order.address}</Text>
                        <Text style={styles.fieldSub}>
                          {order.city}
                          {order.zip ? ` • CP: ${order.zip}` : ''} • {order.country || 'RO'}
                        </Text>
                      </View>
                    </View>

                    {isGift && (
                      <View style={styles.giftBox}>
                        <Text style={styles.giftTitle}>AMBALARE CADOU OBLIGATORIE</Text>
                        <Text style={styles.giftMsg}>
                          {order.giftMessage ? `Mesaj cadou: ${order.giftMessage}` : 'Fără mesaj'}
                        </Text>
                      </View>
                    )}

                    <View style={styles.itemsBox}>
                      {order.items.map((item, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.itemRow,
                            idx === order.items.length - 1 ? { borderBottom: 'none' } : {},
                          ]}
                        >
                          <Text style={styles.qtyBadge}>{item.quantity}x</Text>
                          <Text style={{ fontSize: 8.5, color: '#0f172a', flex: 1 }}>
                            {item.name}
                            {item.variant ? ` — ${item.variant}` : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>TrenZone • Raport Fulfillment PDF</Text>
          <Text render={({ pageNumber, totalPages }) => `Pagina ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
