import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    const formData = await request.formData();

    const name = formData.get('name') as string;
    const ownerId = formData.get('ownerId') as string;
    const frontPhoto = formData.get('frontPhoto') as File;
    const birthday = formData.get('birthday') as string | null;
    const gender = (formData.get('gender') as string) || 'unknown';
    const personality = formData.get('personality') as string | null;
    const extraPhotos = formData.getAll('extraPhotos') as File[];

    if (!name || !ownerId || !frontPhoto) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 어드민 확인
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', ownerId)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json({ error: 'Owner must be admin' }, { status: 403 });
    }

    const timestamp = Date.now();

    // 대표 사진 업로드
    const frontFileName = `${ownerId}/${timestamp}_front.jpg`;
    const frontBuffer = Buffer.from(await frontPhoto.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from('uploads')
      .upload(frontFileName, frontBuffer, { contentType: 'image/jpeg' });

    if (uploadError) throw uploadError;

    const { data: frontUrlData } = supabase.storage
      .from('uploads')
      .getPublicUrl(frontFileName);

    // 추가 사진 업로드
    const photoUrls: string[] = [];
    for (let i = 0; i < extraPhotos.length; i++) {
      const extraFileName = `${ownerId}/${timestamp}_extra_${i}.jpg`;
      const extraBuffer = Buffer.from(await extraPhotos[i].arrayBuffer());

      const { error: extraError } = await supabase.storage
        .from('uploads')
        .upload(extraFileName, extraBuffer, { contentType: 'image/jpeg' });

      if (!extraError) {
        const { data: extraUrlData } = supabase.storage
          .from('uploads')
          .getPublicUrl(extraFileName);
        photoUrls.push(extraUrlData.publicUrl);
      }
    }

    // 뇽 등록
    const insertData: Record<string, unknown> = {
      owner_id: ownerId,
      name: name.trim(),
      front_photo_url: frontUrlData.publicUrl,
      photo_urls: photoUrls,
      features: {},
      gender,
    };
    if (birthday) insertData.birthday = birthday;
    if (personality) insertData.personality = personality.trim();

    const { data: nyong, error: nyongError } = await supabase
      .from('nyongs')
      .insert(insertData)
      .select()
      .single();

    if (nyongError) throw nyongError;

    return NextResponse.json({ data: nyong });
  } catch (error) {
    console.error('Failed to register nyong:', error);
    return NextResponse.json({ error: 'Failed to register nyong' }, { status: 500 });
  }
}
