import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { siteSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth';

export const runtime = 'edge';

export async function GET() {
  try {
    const settings = await db.select().from(siteSettings);

    const settingsMap = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string | null>);

    return NextResponse.json({ settings: settingsMap });
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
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
    const { key, value, type, label } = body;

    if (!key) {
      return NextResponse.json(
        { error: 'Key is required' },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    let result;

    if (existing) {
      [result] = await db
        .update(siteSettings)
        .set({
          value,
          type: type || existing.type,
          label: label || existing.label,
          updatedAt: new Date(),
          updatedBy: session.adminId,
        })
        .where(eq(siteSettings.key, key))
        .returning();
    } else {
      [result] = await db
        .insert(siteSettings)
        .values({
          key,
          value,
          type: type || 'text',
          label: label || key,
          updatedBy: session.adminId,
        })
        .returning();
    }

    return NextResponse.json({ setting: result });
  } catch (error) {
    console.error('Update setting error:', error);
    return NextResponse.json(
      { error: 'Failed to update setting' },
      { status: 500 }
    );
  }
}
