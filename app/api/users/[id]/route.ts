import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceRoleClient();

    const [
      { data: profile, error: profileError },
      { data: nyongs, error: nyongsError },
      { data: uploads, error: uploadsError },
      { data: recentUploads, error: recentUploadsError },
      { data: deliveriesSent, error: deliveriesSentError },
      { data: deliveriesReceived, error: deliveriesReceivedError },
      { data: pointLogs, error: pointLogsError },
    ] = await Promise.all([
      // 1. User profile
      supabase.from('profiles').select('*').eq('id', id).single(),
      // 2. User's nyongs
      supabase.from('nyongs').select('*').eq('owner_id', id),
      // 3. User's uploads (latest 20)
      supabase
        .from('uploads')
        .select('*')
        .eq('user_id', id)
        .order('uploaded_at', { ascending: false })
        .limit(20),
      // 4a. Recent uploads (last 10) for activity
      supabase
        .from('uploads')
        .select('*')
        .eq('user_id', id)
        .order('uploaded_at', { ascending: false })
        .limit(10),
      // 4b. Recent deliveries sent (last 10)
      supabase
        .from('deliveries')
        .select('*')
        .eq('sender_id', id)
        .order('created_at', { ascending: false })
        .limit(10),
      // 4c. Recent deliveries received (last 10)
      supabase
        .from('deliveries')
        .select('*')
        .eq('receiver_id', id)
        .order('created_at', { ascending: false })
        .limit(10),
      // 5. Point logs for sum
      supabase.from('point_logs').select('points').eq('user_id', id),
    ]);

    if (profileError) throw profileError;
    if (nyongsError) throw nyongsError;
    if (uploadsError) throw uploadsError;
    if (recentUploadsError) throw recentUploadsError;
    if (deliveriesSentError) throw deliveriesSentError;
    if (deliveriesReceivedError) throw deliveriesReceivedError;
    if (pointLogsError) throw pointLogsError;

    // Calculate nyong_points sum
    const nyongPoints = (pointLogs || []).reduce(
      (sum: number, log: { points: number }) => sum + log.points,
      0
    );

    // Build activity array
    const activity = [
      ...(recentUploads || []).map((u) => ({
        type: 'upload' as const,
        date: u.uploaded_at,
        detail: '업로드',
      })),
      ...(deliveriesSent || []).map((d) => ({
        type: 'delivery_sent' as const,
        date: d.created_at,
        detail: '배달 발송',
      })),
      ...(deliveriesReceived || []).map((d) => ({
        type: 'delivery_received' as const,
        date: d.created_at,
        detail: '배달 수신',
      })),
      ...(nyongs || []).map((n) => ({
        type: 'nyong_registered' as const,
        date: n.created_at,
        detail: '뇽 등록',
        name: n.name,
      })),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 20);

    return NextResponse.json({
      user: { ...profile, nyong_points: nyongPoints },
      nyongs: nyongs || [],
      uploads: uploads || [],
      activity,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch user detail' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceRoleClient();
    const updates = await request.json();

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
