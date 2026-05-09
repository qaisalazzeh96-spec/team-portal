import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { rawMaterials } from '@/db/schema';
import { getSession } from '@/lib/auth';

export const runtime = 'edge';

export async function GET() {
  try {
    const materials = await db.select().from(rawMaterials);
    return NextResponse.json({ materials });
  } catch (error) {
    console.error('Get raw materials error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch raw materials' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      name,
      type,
      color,
      unit,
      quantity,
      minQuantity,
      costPerUnit,
      supplier,
      notes,
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    const [material] = await db
      .insert(rawMaterials)
      .values({
        name,
        type: type || null,
        color: color || null,
        unit: unit || 'piece',
        quantity: quantity || '0',
        minQuantity: minQuantity || '0',
        costPerUnit: costPerUnit || null,
        supplier: supplier || null,
        notes: notes || null,
      })
      .returning();

    return NextResponse.json({ material }, { status: 201 });
  } catch (error) {
    console.error('Create raw material error:', error);
    return NextResponse.json(
      { error: 'Failed to create raw material' },
      { status: 500 }
    );
  }
}
