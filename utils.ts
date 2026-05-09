import { NextResponse } from 'next/server';
import { db } from '@/db';
import { admins, siteSettings } from '@/db/schema';
import { hashPassword } from '@/lib/auth';
import { eq } from 'drizzle-orm';

export const runtime = 'edge';

export async function POST() {
  try {
    // Check if admin already exists
    const existingAdmins = await db.select().from(admins).limit(1);
    
    if (existingAdmins.length === 0) {
      // Create default admin
      const hashedPassword = await hashPassword('admin123');
      await db.insert(admins).values({
        username: 'admin',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
      });
    }

    // Create default settings if they don't exist
    const defaultSettings = [
      { key: 'hero_title', value: 'Handmade Custom Rugs', type: 'text', label: 'Hero Title' },
      { key: 'hero_subtitle', value: 'Crafted with care, designed by you', type: 'text', label: 'Hero Subtitle' },
      { key: 'ticker_text', value: 'Welcome to Rug N\' Rope - Handmade Custom Rugs ✨', type: 'text', label: 'Ticker Text' },
      { key: 'ticker_color', value: '#000000', type: 'color', label: 'Ticker Color' },
      { key: 'features_title', value: 'Why Choose Rug N\' Rope', type: 'text', label: 'Features Title' },
      { key: 'products_title', value: 'Our Handcrafted Rugs', type: 'text', label: 'Products Title' },
      { key: 'products_description', value: 'Explore our collection of beautiful, ready-made rugs or create your own custom design', type: 'text', label: 'Products Description' },
      { key: 'cta_title', value: 'Ready to Create Your Dream Rug?', type: 'text', label: 'CTA Title' },
      { key: 'cta_subtitle', value: 'Let\'s bring your vision to life with our handcrafted tufting expertise', type: 'text', label: 'CTA Subtitle' },
    ];

    for (const setting of defaultSettings) {
      const existing = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.key, setting.key))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(siteSettings).values(setting);
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Database initialized successfully' 
    });
  } catch (error) {
    console.error('Init error:', error);
    return NextResponse.json(
      { error: 'Failed to initialize database' },
      { status: 500 }
    );
  }
}
