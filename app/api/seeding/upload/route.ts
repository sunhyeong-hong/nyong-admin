import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const formData = await request.formData();

    const nyongId = parseInt(formData.get('nyongId') as string);
    const ownerId = formData.get('ownerId') as string;
    const startDate = formData.get('startDate') as string; // YYYY-MM-DD
    const files = formData.getAll('files') as File[];
    const tagsRaw = formData.get('tags') as string | null;
    const tags: string[] = tagsRaw ? JSON.parse(tagsRaw) : [];

    if (!nyongId || !ownerId || !startDate || files.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 뇽 소유 확인
    const { data: nyong } = await supabase
      .from('nyongs')
      .select('id, owner_id, upload_count')
      .eq('id', nyongId)
      .single();

    if (!nyong || nyong.owner_id !== ownerId) {
      return NextResponse.json({ error: 'Nyong not found or not owned' }, { status: 404 });
    }

    // 날짜 충돌 체크 (KST 기준)
    // Edge Function이 어제 uploaded_at을 오늘 배달하므로, 배달일 = uploaded_at + 1일
    // 즉 uploaded_at = 배달예정일 - 1일로 저장됨
    const rangeStart = new Date(`${startDate}T00:00:00+09:00`);
    rangeStart.setDate(rangeStart.getDate() - 1); // 배달예정일 - 1일 = 실제 uploaded_at
    const rangeEnd = new Date(`${startDate}T00:00:00+09:00`);
    rangeEnd.setDate(rangeEnd.getDate() + files.length + 10);
    const rangeEndStr = new Date(rangeEnd.getTime() + 9 * 60 * 60 * 1000).toISOString().split('T')[0];

    const { data: existing } = await supabase
      .from('uploads')
      .select('uploaded_at')
      .eq('nyong_id', nyongId)
      .gte('uploaded_at', rangeStart.toISOString())
      .lte('uploaded_at', new Date(`${rangeEndStr}T23:59:59.999+09:00`).toISOString());

    const occupiedDates = new Set(
      (existing || []).map((u) => {
        // KST 날짜 + 1일 = 배달 예정일
        const kstDate = new Date(new Date(u.uploaded_at).getTime() + 9 * 60 * 60 * 1000);
        kstDate.setDate(kstDate.getDate() + 1);
        return kstDate.toISOString().split('T')[0];
      })
    );

    const results = [];
    const timestamp = Date.now();
    let dateOffset = 0;
    let assignedCount = 0;

    for (let i = 0; i < files.length; i++) {
      // 빈 날짜 찾기
      let scheduledDate: string;
      do {
        const d = new Date(startDate);
        d.setDate(d.getDate() + dateOffset);
        scheduledDate = d.toISOString().split('T')[0];
        dateOffset++;
      } while (occupiedDates.has(scheduledDate));

      const file = files[i];
      const fileName = `${ownerId}/${timestamp}_seed_${i}.jpg`;
      const buffer = Buffer.from(await file.arrayBuffer());

      // Storage 업로드
      const { error: storageError } = await supabase.storage
        .from('uploads')
        .upload(fileName, buffer, { contentType: file.type || 'image/jpeg' });

      if (storageError) {
        console.error(`[bulk-upload] Storage failed for file ${i}:`, storageError.message);
        dateOffset--;
        results.push({ index: i, error: storageError.message });
        continue;
      }

      const { data: urlData } = supabase.storage
        .from('uploads')
        .getPublicUrl(fileName);

      // 업로드 레코드 삽입 (배달예정일 - 1일로 저장, Edge Function이 어제 업로드를 오늘 배달)
      const uploadDay = new Date(`${scheduledDate}T00:00:00+09:00`);
      uploadDay.setDate(uploadDay.getDate() - 1);
      const scheduledAt = uploadDay.toISOString();

      const { data: upload, error: insertError } = await supabase
        .from('uploads')
        .insert({
          user_id: ownerId,
          image_url: urlData.publicUrl,
          nyong_id: nyongId,
          uploaded_at: scheduledAt,
          tag: tags[i]?.trim().replace(/\s/g, '').slice(0, 30) || null,
        })
        .select()
        .single();

      if (insertError) {
        console.error(`[bulk-upload] DB insert failed for file ${i}:`, insertError.message);
        dateOffset--;
        results.push({ index: i, error: insertError.message });
      } else {
        occupiedDates.add(scheduledDate);
        results.push({ index: i, id: upload.id, date: scheduledDate });
        assignedCount++;
      }
    }

    // upload_count 갱신
    await supabase
      .from('nyongs')
      .update({ upload_count: (nyong.upload_count || 0) + assignedCount })
      .eq('id', nyongId);

    return NextResponse.json({
      success: true,
      total: files.length,
      uploaded: assignedCount,
      results,
    });
  } catch (error) {
    console.error('Failed to bulk upload:', error);
    return NextResponse.json({ error: 'Failed to bulk upload' }, { status: 500 });
  }
}
