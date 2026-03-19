import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const applyDateFilter = (query: any) => {
      if (from) query = query.gte('created_at', new Date(`${from}T00:00:00+09:00`).toISOString());
      if (to) query = query.lte('created_at', new Date(`${to}T23:59:59+09:00`).toISOString());
      return query;
    };

    const [senders, receivers, nyongs, tags] = await Promise.all([
      applyDateFilter(supabase.from('deliveries').select('sender:profiles!sender_id(nickname)')),
      applyDateFilter(supabase.from('deliveries').select('receiver:profiles!receiver_id(nickname)')),
      applyDateFilter(supabase.from('deliveries').select('upload:uploads!upload_id(nyong:nyongs!nyong_id(name))')),
      applyDateFilter(supabase.from('deliveries').select('upload:uploads!upload_id(tag)')),
    ]);

    const unique = (arr: string[]) => [...new Set(arr)].sort();

    return NextResponse.json({
      senders: unique((senders.data || []).map((d: any) => d.sender?.nickname).filter(Boolean)),
      receivers: unique((receivers.data || []).map((d: any) => d.receiver?.nickname).filter(Boolean)),
      nyongs: unique((nyongs.data || []).map((d: any) => d.upload?.nyong?.name).filter(Boolean)),
      tags: unique((tags.data || []).map((d: any) => d.upload?.tag).filter(Boolean)),
    });
  } catch {
    return NextResponse.json({ senders: [], receivers: [], nyongs: [], tags: [] });
  }
}
