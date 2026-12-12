import React from 'react';
import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { isAdminAuthorized } from '@/app/actions/admin-auth';
import { getFulfillmentOrdersByIds } from '@/app/actions/admin-fulfillment';
import { FulfillmentPdfDocument } from '@/components/fulfillment/FulfillmentPdfDocument';

export async function POST(req: NextRequest) {
  const isAuthorized = await isAdminAuthorized();
  if (!isAuthorized) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const body = await req.json();
    const orderIds: string[] = Array.isArray(body?.orderIds) ? body.orderIds : [];
    if (orderIds.length === 0) {
      return NextResponse.json({ error: 'Nicio comandă selectată.' }, { status: 400 });
    }

    const orders = await getFulfillmentOrdersByIds(orderIds);
    if (orders.length === 0) {
      return NextResponse.json({ error: 'Nu există produse fizice în comenzile selectate.' }, { status: 404 });
    }

    const pdfBuffer = await renderToBuffer(
      React.createElement(FulfillmentPdfDocument, { orders }) as any
    );

    const dateTag = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="fulfillment-trenzone-${dateTag}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('[Fulfillment PDF API Error]:', error);
    return NextResponse.json(
      { error: error?.message || 'Eroare la generarea PDF-ului.' },
      { status: 500 }
    );
  }
}
