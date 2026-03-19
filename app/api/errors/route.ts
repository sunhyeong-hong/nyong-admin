import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const body = await request.json();

    const { user_id, error_message, error_stack, screen, device_info, app_version } = body;

    if (!error_message) {
      return NextResponse.json({ error: 'error_message is required' }, { status: 400 });
    }

    const { error } = await supabase.from('error_logs').insert({
      user_id: user_id || null,
      error_message,
      error_stack: error_stack || null,
      screen: screen || null,
      device_info: device_info || null,
      app_version: app_version || null,
    });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to log error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const offset = (page - 1) * limit;

    let query = supabase
      .from('error_logs')
      .select('*, profiles(nickname)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.ilike('error_message', `%${search}%`);
    }
    if (from) query = query.gte('created_at', `${from}T00:00:00`);
    if (to) query = query.lte('created_at', `${to}T23:59:59`);

    const { data, count, error } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data || [], total: count ?? 0, page, limit });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch error logs' }, { status: 500 });
  }
}
