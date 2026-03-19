import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const search = searchParams.get('search') || '';
    const sort = searchParams.get('sort') || 'created_at';
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    let query = supabase
      .from('nyongs')
      .select('*, owner:profiles!owner_id(nickname)', { count: 'exact' })
      .order(sort, { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }
    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());

    const { data, count, error } = await query;
    if (error) throw error;

    // Get last upload date per nyong
    const nyongIds = (data || []).map((n) => n.id);
    const { data: uploadDates } = await supabase
      .from('uploads')
      .select('nyong_id, uploaded_at')
      .in('nyong_id', nyongIds)
      .order('uploaded_at', { ascending: false });

    const lastUploadMap: Record<number, string> = {};
    (uploadDates || []).forEach((u) => {
      if (u.nyong_id && !lastUploadMap[u.nyong_id]) {
        lastUploadMap[u.nyong_id] = u.uploaded_at;
      }
    });

    const nyongsWithDates = (data || []).map((n) => ({
      ...n,
      last_upload_at: lastUploadMap[n.id] || null,
    }));

    return NextResponse.json({ data: nyongsWithDates, total: count ?? 0, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch nyongs' }, { status: 500 });
  }
}
