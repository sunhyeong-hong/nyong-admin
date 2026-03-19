'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shield, ShieldOff, Upload, Truck, Cat, Bell, BellOff, Clock } from 'lucide-react';
import type { Profile, Nyong, Upload as UploadType } from '@/lib/types';

interface Activity {
  type: 'upload' | 'delivery_sent' | 'delivery_received' | 'nyong_registered';
  date: string;
  detail: string;
  name?: string;
}

function relativeTime(dateStr: string) {
  const now = Date.now();
  const d = new Date(dateStr).getTime();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  if (days < 30) return `${Math.floor(days / 7)}주 전`;
  if (days < 365) return `${Math.floor(days / 30)}달 전`;
  return `${Math.floor(days / 365)}년 전`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function getActivityStatus(user: Profile) {
  const now = Date.now();
  const lastUpload = user.last_upload_date ? new Date(user.last_upload_date).getTime() : 0;
  const lastReceive = user.last_receive_date ? new Date(user.last_receive_date).getTime() : 0;
  const lastActive = Math.max(lastUpload, lastReceive);
  if (!lastActive) return { label: '비활성', color: 'bg-gray-300', textColor: 'text-gray-500' };
  const daysSince = Math.floor((now - lastActive) / (1000 * 60 * 60 * 24));
  if (daysSince <= 7) return { label: '활성', color: 'bg-green-500', textColor: 'text-green-700' };
  if (daysSince <= 30) return { label: '준활성', color: 'bg-yellow-400', textColor: 'text-yellow-700' };
  return { label: '비활성', color: 'bg-gray-300', textColor: 'text-gray-500' };
}

const activityIcon: Record<string, typeof Upload> = {
  upload: Upload,
  delivery_sent: Truck,
  delivery_received: Truck,
  nyong_registered: Cat,
};

const activityColor: Record<string, string> = {
  upload: 'text-green-500',
  delivery_sent: 'text-pink-500',
  delivery_received: 'text-blue-500',
  nyong_registered: 'text-purple-500',
};

export default function UserDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [user, setUser] = useState<(Profile & { nyong_points: number }) | null>(null);
  const [nyongs, setNyongs] = useState<Nyong[]>([]);
  const [uploads, setUploads] = useState<UploadType[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/users/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user);
        setNyongs(data.nyongs || []);
        setUploads(data.uploads || []);
        setActivity(data.activity || []);
        setLoading(false);
      });
  }, [id]);

  const toggleAdmin = async () => {
    if (!user) return;
    await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_admin: !user.is_admin }),
    });
    setUser({ ...user, is_admin: !user.is_admin });
  };

  if (loading) return <div className="text-gray-400">로딩 중...</div>;
  if (!user) return <div className="text-gray-400">사용자를 찾을 수 없습니다</div>;

  const status = getActivityStatus(user);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-xl md:text-2xl font-bold">{user.nickname}</h1>
        {user.is_admin && <Badge variant="secondary">Admin</Badge>}
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${status.color}`} />
          <span className={`text-sm font-medium ${status.textColor}`}>{status.label}</span>
        </div>
      </div>

      {/* Profile + Activity 2-column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Profile Summary */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">프로필 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">가입일</span>
                <span className="font-medium">{formatDate(user.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">등록된 뇽</span>
                <span className="font-medium">{nyongs.length}마리</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">포인트</span>
                <span className="font-medium">{(user.nyong_points ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">푸시 알림</span>
                <Badge variant={user.push_token ? 'default' : 'outline'} className="text-[10px]">
                  {user.push_token ? <><Bell className="w-3 h-3 mr-1" />ON</> : <><BellOff className="w-3 h-3 mr-1" />OFF</>}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">알람 제외</span>
                <span className="font-medium text-xs">
                  {user.use_exclusion ? `${user.exclusion_start} ~ ${user.exclusion_end}` : 'OFF'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">마지막 업로드</span>
                <span className="text-xs">{user.last_upload_date ? relativeTime(user.last_upload_date) : '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">마지막 수신</span>
                <span className="text-xs">{user.last_receive_date ? relativeTime(user.last_receive_date) : '-'}</span>
              </div>
            </div>

            <div className="pt-3 border-t">
              <p className="text-[10px] text-gray-400 font-mono mb-3 break-all">{user.id}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleAdmin}
                className="w-full"
              >
                {user.is_admin ? <ShieldOff className="w-4 h-4 mr-1.5" /> : <Shield className="w-4 h-4 mr-1.5" />}
                {user.is_admin ? 'Admin 해제' : 'Admin 부여'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right: Activity Timeline */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4" />
              최근 활동
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <p className="text-sm text-gray-400 py-4">활동 내역이 없습니다</p>
            ) : (
              <div className="space-y-1">
                {activity.map((item, i) => {
                  const Icon = activityIcon[item.type] || Upload;
                  const color = activityColor[item.type] || 'text-gray-500';
                  return (
                    <div key={i} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-gray-50">
                      <div className={`p-1.5 rounded-lg bg-gray-50 ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm">
                          {item.detail}
                          {item.name && <span className="font-medium"> &quot;{item.name}&quot;</span>}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 shrink-0">{relativeTime(item.date)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Nyongs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Cat className="w-4 h-4" />
            등록된 뇽 ({nyongs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {nyongs.length === 0 ? (
            <p className="text-sm text-gray-400">등록된 뇽이 없습니다</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {nyongs.map((nyong) => (
                <div
                  key={nyong.id}
                  className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => router.push(`/nyongs/${nyong.id}`)}
                >
                  <img
                    src={nyong.front_photo_url}
                    alt={nyong.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{nyong.name}</p>
                    <p className="text-xs text-gray-500">hits {nyong.total_hits.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Uploads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="w-4 h-4" />
            최근 업로드 ({uploads.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {uploads.length === 0 ? (
            <p className="text-sm text-gray-400">업로드 내역이 없습니다</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
              {uploads.map((upload) => (
                <div key={upload.id} className="relative group">
                  <img
                    src={upload.image_url}
                    alt=""
                    className="w-full aspect-square rounded-lg object-cover"
                  />
                  {upload.tag && (
                    <span className="absolute bottom-1 left-1 text-[10px] bg-black/50 text-white px-1.5 py-0.5 rounded">
                      #{upload.tag}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
