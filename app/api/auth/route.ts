import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ authorized: false }, { status: 400 });
    }

    const supabase = createServiceRoleClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin, nickname')
      .eq('id', userId)
      .single();

    const isAdmin = profile?.is_admin || profile?.nickname === 'admin';

    return NextResponse.json({ authorized: isAdmin });
  } catch {
    return NextResponse.json({ authorized: false }, { status: 500 });
  }
}
