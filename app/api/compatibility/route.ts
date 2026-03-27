import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const ownerFilter = searchParams.get('owner');
    const nyongFilter = searchParams.get('nyong');
    const minScore = searchParams.get('min_score');
    const maxScore = searchParams.get('max_score');
    const limit = 20;

    let query = supabase
      .from('compatibility_results')
      .select(
        '*, owner:profiles!owner_id(nickname), nyong:nyongs!nyong_id(name, front_photo_url)',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false });

    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());
    if (minScore) query = query.gte('score', parseInt(minScore));
    if (maxScore) query = query.lte('score', parseInt(maxScore));

    const hasRelationFilter = ownerFilter || nyongFilter;

    if (!hasRelationFilter) {
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);
      const { data, count, error } = await query;
      if (error) throw error;
      return NextResponse.json({ data: data || [], total: count ?? 0, page, limit });
    }

    const { data: allData, error } = await query;
    if (error) throw error;

    let filtered = allData || [];
    if (ownerFilter) filtered = filtered.filter((d: any) => d.owner?.nickname === ownerFilter);
    if (nyongFilter) filtered = filtered.filter((d: any) => d.nyong?.name === nyongFilter);

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const paged = filtered.slice(offset, offset + limit);

    return NextResponse.json({ data: paged, total, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch compatibility results' }, { status: 500 });
  }
}
