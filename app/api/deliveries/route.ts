import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const status = searchParams.get('status');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const sender = searchParams.get('sender');
    const receiver = searchParams.get('receiver');
    const nyong = searchParams.get('nyong');
    const tag = searchParams.get('tag');
    const source = searchParams.get('source');
    const minHitsParam = searchParams.get('min_hits');
    const minHits = minHitsParam !== null && minHitsParam !== '' ? parseInt(minHitsParam) : null;
    const hasRelationFilter = sender || receiver || nyong || tag;
    const limit = 20;

    let query = supabase
      .from('deliveries')
      .select('*, upload:uploads!upload_id(image_url, tag, nyong:nyongs!nyong_id(name, front_photo_url)), sender:profiles!sender_id(nickname), receiver:profiles!receiver_id(nickname)', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);
    if (source) query = query.eq('source', source);
    if (minHits !== null) query = query.gte('hits', minHits);
    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());

    if (!hasRelationFilter) {
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);
      const { data, count, error } = await query;
      if (error) throw error;
      return NextResponse.json({ data: data || [], total: count ?? 0, page, limit });
    }

    // 관계 테이블 필터는 서버에서 후처리
    const { data: allData, error } = await query;
    if (error) throw error;

    let filtered = allData || [];
    if (sender) filtered = filtered.filter((d: any) => d.sender?.nickname === sender);
    if (receiver) filtered = filtered.filter((d: any) => d.receiver?.nickname === receiver);
    if (nyong) filtered = filtered.filter((d: any) => d.upload?.nyong?.name === nyong);
    if (tag) filtered = filtered.filter((d: any) => d.upload?.tag === tag);

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const paged = filtered.slice(offset, offset + limit);

    return NextResponse.json({ data: paged, total, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch deliveries' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const body = await request.json();
    const { id, ...updates } = body;

    const { error } = await supabase
      .from('deliveries')
      .update(updates)
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update delivery' }, { status: 500 });
  }
}
