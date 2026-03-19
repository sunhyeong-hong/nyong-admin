import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startStr = startDate.toISOString().split('T')[0];

    // Fetch raw data for the period
    const [
      { data: profiles },
      { data: uploads },
      { data: deliveries },
    ] = await Promise.all([
      supabase.from('profiles').select('created_at').gte('created_at', `${startStr}T00:00:00`),
      supabase.from('uploads').select('uploaded_at').gte('uploaded_at', `${startStr}T00:00:00`),
      supabase.from('deliveries').select('created_at, status, hits, received_at').gte('created_at', `${startStr}T00:00:00`),
    ]);

    // Build daily stats
    const dailyStats: Record<string, { date: string; new_users: number; uploads: number; deliveries: number; received: number; total_hits: number }> = {};

    for (let i = 0; i <= days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dailyStats[dateStr] = { date: dateStr, new_users: 0, uploads: 0, deliveries: 0, received: 0, total_hits: 0 };
    }

    (profiles || []).forEach((p) => {
      const d = p.created_at.split('T')[0];
      if (dailyStats[d]) dailyStats[d].new_users++;
    });

    (uploads || []).forEach((u) => {
      const d = u.uploaded_at.split('T')[0];
      if (dailyStats[d]) dailyStats[d].uploads++;
    });

    (deliveries || []).forEach((del) => {
      const d = del.created_at.split('T')[0];
      if (dailyStats[d]) {
        dailyStats[d].deliveries++;
        dailyStats[d].total_hits += del.hits || 0;
      }
      if (del.status === 'received' && del.received_at) {
        const rd = del.received_at.split('T')[0];
        if (dailyStats[rd]) dailyStats[rd].received++;
      }
    });

    const result = Object.values(dailyStats).sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
