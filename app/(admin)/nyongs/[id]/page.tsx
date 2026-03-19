'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import type { Nyong, Upload } from '@/lib/types';
import { createBrowserSupabase } from '@/lib/supabase-client';

interface NyongDetail extends Nyong {
  owner?: { nickname: string };
}

export default function NyongDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [nyong, setNyong] = useState<NyongDetail | null>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [topPunchers, setTopPunchers] = useState<Record<number, { nickname: string; totalHits: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const [nyongRes, uploadsRes] = await Promise.all([
        fetch(`/api/nyongs?page=1`),
        fetch(`/api/uploads?nyongId=${id}&page=1`),
      ]);
      const nyongData = await nyongRes.json();
      const found = (nyongData.data || []).find((n: NyongDetail) => n.id === Number(id));
      setNyong(found || null);

      const uploadData = await uploadsRes.json();
      const uploadList: Upload[] = uploadData.data || [];
      setUploads(uploadList);

      // 각 사진별 최다 뇽펀치 조회
      const supabase = createBrowserSupabase();
      const results = await Promise.all(
        uploadList.map(async (u) => {
          const { data } = await supabase.rpc('get_top_puncher', { target_upload_id: u.id });
          return { uploadId: u.id, data: data?.[0] ?? null };
        })
      );
      const map: Record<number, { nickname: string; totalHits: number }> = {};
      results.forEach(({ uploadId, data }) => {
        if (data) map[uploadId] = { nickname: data.nickname, totalHits: Number(data.total_hits) };
      });
      setTopPunchers(map);

      setLoading(false);
    };
    fetchAll();
  }, [id]);

  if (loading) return <div className="text-gray-400">로딩 중...</div>;
  if (!nyong) return <div className="text-gray-400">뇽을 찾을 수 없습니다</div>;

  const genderLabel = nyong.gender === 'male' ? '남아' : nyong.gender === 'female' ? '여아' : '모름';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-xl md:text-2xl font-bold">{nyong.name}</h1>
        <Badge variant="outline">NYONG-{String(nyong.id).padStart(6, '0')}</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Photo + Info */}
        <Card className="lg:col-span-1">
          <CardContent className="p-5">
            <img
              src={nyong.front_photo_url}
              alt={nyong.name}
              className="w-full aspect-square rounded-xl object-cover mb-4"
            />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">주인</span><span>{nyong.owner?.nickname}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">성별</span><span>{genderLabel}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">생일</span><span>{nyong.birthday || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">성격</span><span>{nyong.personality || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">등록일</span><span>{nyong.created_at.split('T')[0]}</span></div>
            </div>
            <div className="flex gap-2 mt-4">
              <Badge>총 {nyong.total_hits} hits</Badge>
              <Badge variant="secondary">월 {nyong.monthly_hits}</Badge>
              <Badge variant="outline">{nyong.upload_count}장</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Features + Gallery */}
        <div className="lg:col-span-2 space-y-6">
          {nyong.features && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">특성 정보</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">털 색상:</span> {nyong.features.fur_color}</div>
                  <div><span className="text-gray-500">털 무늬:</span> {nyong.features.fur_pattern}</div>
                  <div><span className="text-gray-500">눈 색상:</span> {nyong.features.eye_color}</div>
                  <div><span className="text-gray-500">귀 모양:</span> {nyong.features.ear_shape}</div>
                  <div><span className="text-gray-500">체형:</span> {nyong.features.body_type}</div>
                  <div><span className="text-gray-500">특이점:</span> {nyong.features.distinctive_marks}</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Photo Gallery */}
          {nyong.photo_urls?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">사진 갤러리</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {nyong.photo_urls.map((url, i) => (
                    <img key={i} src={url} alt="" className="w-full aspect-square rounded-lg object-cover" />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Upload History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">업로드 히스토리 ({uploads.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {uploads.length === 0 ? (
                <p className="text-sm text-gray-400">업로드 내역이 없습니다</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {uploads.map((upload) => (
                    <div key={upload.id} className="relative">
                      <img src={upload.image_url} alt="" className="w-full aspect-square rounded-lg object-cover" />
                      <div className="absolute bottom-1 left-1 right-1 flex justify-between">
                        {upload.tag && (
                          <span className="text-xs bg-black/50 text-white px-1.5 py-0.5 rounded">#{upload.tag}</span>
                        )}
                        <span className="text-xs bg-pink-500/80 text-white px-1.5 py-0.5 rounded ml-auto">{upload.hits}</span>
                      </div>
                      {topPunchers[upload.id] && (
                        <div className="absolute top-1 left-1 right-1">
                          <span className="text-xs bg-yellow-500/90 text-white px-1.5 py-0.5 rounded">
                            👑 {topPunchers[upload.id].nickname} ({topPunchers[upload.id].totalHits})
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
