import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const search = searchParams.get('search') || '';
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const push = searchParams.get('push');
    const minNyong = searchParams.get('min_nyong') !== '' ? parseInt(searchParams.get('min_nyong') || '') || null : null;
    const minPoints = searchParams.get('min_points') !== '' ? parseInt(searchParams.get('min_points') || '') || null : null;
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    // If nyong count filter is set, pre-compute qualifying user IDs
    let nyongFilterIds: string[] | null = null;
    if (minNyong !== null) {
      const { data: allNyongs } = await supabase.from('nyongs').select('owner_id');
      const counts: Record<string, number> = {};
      (allNyongs || []).forEach((n: { owner_id: string }) => {
        counts[n.owner_id] = (counts[n.owner_id] || 0) + 1;
      });
      const min = minNyong ?? 0;
      nyongFilterIds = Object.entries(counts)
        .filter(([, c]) => c >= min)
        .map(([id]) => id);
      // Include users with 0 nyongs if min is 0
      // (those IDs are not in counts, handled by not filtering them out)
    }

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.ilike('nickname', `%${search}%`);
    }
    if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
    if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());
    if (push === 'on') query = query.not('push_token', 'is', null);
    if (push === 'off') query = query.is('push_token', null);
    // minPoints filter: pre-compute from point_logs
    let pointFilterIds: string[] | null = null;
    if (minPoints !== null) {
      const { data: pointLogs } = await supabase.from('point_logs').select('user_id, points');
      const pointSums: Record<string, number> = {};
      (pointLogs || []).forEach((p: { user_id: string; points: number }) => {
        pointSums[p.user_id] = (pointSums[p.user_id] || 0) + p.points;
      });
      pointFilterIds = Object.entries(pointSums)
        .filter(([, sum]) => sum >= minPoints)
        .map(([id]) => id);
      if (pointFilterIds.length === 0) {
        return NextResponse.json({ data: [], total: 0, page, limit });
      }
      query = query.in('id', pointFilterIds);
    }
    if (nyongFilterIds !== null) {
      if (nyongFilterIds.length === 0) {
        return NextResponse.json({ data: [], total: 0, page, limit });
      }
      query = query.in('id', nyongFilterIds);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    // Get nyong counts and point sums for each user
    const userIds = (data || []).map((u) => u.id);
    const [{ data: nyongCounts }, { data: userPointLogs }] = await Promise.all([
      supabase.from('nyongs').select('owner_id').in('owner_id', userIds),
      supabase.from('point_logs').select('user_id, points').in('user_id', userIds),
    ]);

    const nyongCountMap: Record<string, number> = {};
    (nyongCounts || []).forEach((n) => {
      nyongCountMap[n.owner_id] = (nyongCountMap[n.owner_id] || 0) + 1;
    });

    const pointMap: Record<string, number> = {};
    (userPointLogs || []).forEach((p: { user_id: string; points: number }) => {
      pointMap[p.user_id] = (pointMap[p.user_id] || 0) + p.points;
    });

    const usersWithCounts = (data || []).map((user) => ({
      ...user,
      nyong_count: nyongCountMap[user.id] || 0,
      nyong_points: pointMap[user.id] || 0,
    }));

    return NextResponse.json({ data: usersWithCounts, total: count ?? 0, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const body = await request.json();
    const { id, ...updates } = body;

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
