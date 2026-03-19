import { NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET() {
  try {
    const supabase = createServiceRoleClient();
    const today = new Date().toISOString().split('T')[0];

    const [
      { count: totalUsers },
      { count: todayNewUsers },
      { count: todayUploads },
      { count: todayDeliveries },
      { count: todayDelivered },
      { count: todayReceived },
      { count: totalNyongs },
      { count: todayNewNyongs },
      { count: totalUploads },
      { count: totalDeliveries },
      { count: totalDelivered },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00`),
      supabase.from('uploads').select('*', { count: 'exact', head: true }).gte('uploaded_at', `${today}T00:00:00`),
      supabase.from('deliveries').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00`),
      supabase.from('deliveries').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00`).in('status', ['delivered', 'received']),
      supabase.from('deliveries').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00`).eq('status', 'received'),
      supabase.from('nyongs').select('*', { count: 'exact', head: true }),
      supabase.from('nyongs').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00`),
      supabase.from('uploads').select('*', { count: 'exact', head: true }),
      supabase.from('deliveries').select('*', { count: 'exact', head: true }),
      supabase.from('deliveries').select('*', { count: 'exact', head: true }).in('status', ['delivered', 'received']),
    ]);

    return NextResponse.json({
      total_users: totalUsers ?? 0,
      today_new_users: todayNewUsers ?? 0,
      today_uploads: todayUploads ?? 0,
      today_deliveries: todayDeliveries ?? 0,
      today_delivered: todayDelivered ?? 0,
      today_received: todayReceived ?? 0,
      total_nyongs: totalNyongs ?? 0,
      today_new_nyongs: todayNewNyongs ?? 0,
      total_uploads: totalUploads ?? 0,
      total_deliveries: totalDeliveries ?? 0,
      total_delivered: totalDelivered ?? 0,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
