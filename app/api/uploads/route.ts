import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const userId = searchParams.get('userId');
    const nyongId = searchParams.get('nyongId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const limit = 20;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('uploads')
      .select('*, nyong:nyongs!nyong_id(name, front_photo_url)', { count: 'exact' })
      .order('uploaded_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (userId) query = query.eq('user_id', userId);
    if (nyongId) query = query.eq('nyong_id', nyongId);
    if (from) query = query.gte('uploaded_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('uploaded_at', new Date(`${to}T23:59:59+09:00`).toISOString());

    const { data, count, error } = await query;
    if (error) throw error;

    // profiles JOIN이 직접 안 되므로 (FK가 auth.users 경유) 별도 조회
    const userIds = [...new Set((data || []).map((u) => u.user_id))];
    const { data: profiles } = userIds.length > 0
      ? await supabase.from('profiles').select('id, nickname').in('id', userIds)
      : { data: [] };

    const profileMap = new Map((profiles || []).map((p) => [p.id, p.nickname]));

    const enriched = (data || []).map((upload) => ({
      ...upload,
      uploader: { nickname: profileMap.get(upload.user_id) || '-' },
    }));

    return NextResponse.json({ data: enriched, total: count ?? 0, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch uploads' }, { status: 500 });
  }
}
