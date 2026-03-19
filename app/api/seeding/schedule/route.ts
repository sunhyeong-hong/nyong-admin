import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const nyongId = searchParams.get('nyongId');
    const ownerId = searchParams.get('ownerId');
    const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));

    // 배달일 = uploaded_at + 1일이므로, 해당 월의 배달 예정 항목을 조회하려면
    // uploaded_at 범위 = (월 시작 - 1일) ~ (월 마지막 - 1일)
    const monthStart = new Date(`${year}-${String(month).padStart(2, '0')}-01T00:00:00+09:00`);
    monthStart.setDate(monthStart.getDate() - 1);
    const fromUtc = monthStart.toISOString();

    const lastDay = new Date(year, month, 0).getDate();
    const monthEnd = new Date(`${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}T23:59:59+09:00`);
    monthEnd.setDate(monthEnd.getDate() - 1);
    const toUtc = monthEnd.toISOString();

    let query = supabase
      .from('uploads')
      .select('id, image_url, tag, uploaded_at, nyong_id, nyong:nyongs!nyong_id(name, front_photo_url)')
      .gte('uploaded_at', fromUtc)
      .lte('uploaded_at', toUtc)
      .order('uploaded_at', { ascending: true });

    if (nyongId) {
      query = query.eq('nyong_id', parseInt(nyongId));
    }
    if (ownerId) {
      query = query.eq('user_id', ownerId);
    }

    const { data, error } = await query;
    if (error) throw error;

    // 뇽별 그룹핑
    const grouped: Record<
      number,
      { nyong: { name: string; front_photo_url: string }; uploads: { id: number; image_url: string; tag: string | null; uploaded_at: string }[] }
    > = {};

    for (const upload of data || []) {
      const nid = upload.nyong_id!;
      if (!grouped[nid]) {
        grouped[nid] = {
          nyong: upload.nyong as unknown as { name: string; front_photo_url: string },
          uploads: [],
        };
      }
      grouped[nid].uploads.push({
        id: upload.id as number,
        image_url: upload.image_url,
        tag: upload.tag ?? null,
        uploaded_at: upload.uploaded_at,
      });
    }

    const total = (data || []).length;

    return NextResponse.json({ data: grouped, total });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch schedule' }, { status: 500 });
  }
}
