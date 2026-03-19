import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceRoleClient();

    // 업로드 조회
    const { data: upload, error: fetchError } = await supabase
      .from('uploads')
      .select('id, image_url, nyong_id, uploaded_at')
      .eq('id', parseInt(id))
      .single();

    if (fetchError || !upload) {
      return NextResponse.json({ error: 'Upload not found' }, { status: 404 });
    }

    // 배달 예정일(= uploaded_at + 1일) 기준으로 미래만 삭제 허용
    const deliveryDate = new Date(new Date(upload.uploaded_at).getTime() + 24 * 60 * 60 * 1000);
    if (deliveryDate <= new Date()) {
      return NextResponse.json({ error: 'Cannot delete past uploads' }, { status: 400 });
    }

    // Storage 파일 삭제
    const match = upload.image_url.match(/\/uploads\/(.+)$/);
    if (match) {
      await supabase.storage.from('uploads').remove([decodeURIComponent(match[1])]);
    }

    // DB 레코드 삭제
    const { error: deleteError } = await supabase
      .from('uploads')
      .delete()
      .eq('id', upload.id);

    if (deleteError) throw deleteError;

    // upload_count 차감
    if (upload.nyong_id) {
      const { data: nyong } = await supabase
        .from('nyongs')
        .select('upload_count')
        .eq('id', upload.nyong_id)
        .single();

      if (nyong && nyong.upload_count > 0) {
        await supabase
          .from('nyongs')
          .update({ upload_count: nyong.upload_count - 1 })
          .eq('id', upload.nyong_id);
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete upload' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceRoleClient();
    const { newDate } = await request.json(); // YYYY-MM-DD (KST 배달 예정일)

    const { data: upload } = await supabase
      .from('uploads')
      .select('id, nyong_id')
      .eq('id', parseInt(id))
      .single();

    if (!upload) return NextResponse.json({ error: 'Upload not found' }, { status: 404 });

    // 배달 예정일 - 1일 = 실제 uploaded_at
    const uploadDay = new Date(`${newDate}T00:00:00+09:00`);
    uploadDay.setDate(uploadDay.getDate() - 1);
    const newUploadedAt = uploadDay.toISOString();
    const newUploadedAtEnd = new Date(uploadDay.getTime() + 24 * 60 * 60 * 1000 - 1).toISOString();

    // 같은 뇽이 이미 해당 배달일에 업로드가 있는지 체크
    const { data: conflict } = await supabase
      .from('uploads')
      .select('id')
      .eq('nyong_id', upload.nyong_id)
      .neq('id', upload.id)
      .gte('uploaded_at', newUploadedAt)
      .lte('uploaded_at', newUploadedAtEnd)
      .maybeSingle();

    if (conflict) {
      return NextResponse.json({ error: '해당 날짜에 이미 업로드가 있습니다' }, { status: 409 });
    }

    const { error } = await supabase
      .from('uploads')
      .update({ uploaded_at: newUploadedAt })
      .eq('id', upload.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to move upload' }, { status: 500 });
  }
}
