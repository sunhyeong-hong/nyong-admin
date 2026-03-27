import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    let query = supabase
      .from('compatibility_results')
      .select('owner:profiles!owner_id(nickname), nyong:nyongs!nyong_id(name)');

    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());

    const { data, error } = await query;
    if (error) throw error;

    const owners = [...new Set((data || []).map((d: any) => d.owner?.nickname).filter(Boolean))].sort();
    const nyongs = [...new Set((data || []).map((d: any) => d.nyong?.name).filter(Boolean))].sort();

    return NextResponse.json({ owners, nyongs });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch filters' }, { status: 500 });
  }
}
