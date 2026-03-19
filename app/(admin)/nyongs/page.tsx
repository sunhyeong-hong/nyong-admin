'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, ChevronLeft, ChevronRight, LayoutGrid, List } from 'lucide-react';

interface NyongWithOwner {
  id: number;
  name: string;
  front_photo_url: string;
  total_hits: number;
  monthly_hits: number;
  upload_count: number;
  created_at: string;
  last_upload_at: string | null;
  owner?: { nickname: string };
}

export default function NyongsPage() {
  const router = useRouter();
  const [nyongs, setNyongs] = useState<NyongWithOwner[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('created_at');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);

  const fetchNyongs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), sort, limit: limit.toString() });
    if (search) params.set('search', search);
    const res = await fetch(`/api/nyongs?${params}`);
    const data = await res.json();
    setNyongs(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, search, sort, limit]);

  useEffect(() => {
    fetchNyongs();
  }, [fetchNyongs]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">뇽 관리</h1>
        <p className="text-sm text-gray-500">총 {total}마리</p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="뇽 이름 검색..."
            className="pl-10"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            className="border rounded-md px-3 py-2 text-sm flex-1 sm:flex-none"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="created_at">최신순</option>
            <option value="monthly_hits">월간 hits</option>
            <option value="total_hits">총 hits</option>
            <option value="upload_count">업로드 수</option>
          </select>
          <div className="flex border rounded-md shrink-0">
            <Button variant={view === 'grid' ? 'default' : 'ghost'} size="sm" onClick={() => setView('grid')}>
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button variant={view === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setView('list')}>
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-10">로딩 중...</div>
      ) : nyongs.length === 0 ? (
        <div className="text-center text-gray-400 py-10">뇽 없음</div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {nyongs.map((nyong) => (
            <div
              key={nyong.id}
              className="bg-white rounded-xl border p-4 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => router.push(`/nyongs/${nyong.id}`)}
            >
              <img
                src={nyong.front_photo_url}
                alt={nyong.name}
                className="w-full aspect-square rounded-lg object-cover mb-3"
              />
              <p className="font-semibold">{nyong.name}</p>
              <p className="text-xs text-gray-500">{nyong.owner?.nickname}</p>
              <div className="flex gap-2 mt-2 flex-wrap">
                <Badge variant="outline" className="text-xs">hits {nyong.total_hits}</Badge>
                <Badge variant="outline" className="text-xs">월 {nyong.monthly_hits}</Badge>
                <Badge variant="outline" className="text-xs">업로드 {nyong.upload_count}</Badge>
              </div>
              <div className="mt-2 space-y-0.5">
                <p className="text-xs text-gray-400">등록 {nyong.created_at?.split('T')[0]}</p>
                <p className="text-xs text-gray-400">마지막업로드 {nyong.last_upload_at ? nyong.last_upload_at.split('T')[0] : '-'}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border divide-y">
          {nyongs.map((nyong) => (
            <div
              key={nyong.id}
              className="flex items-center gap-3 p-3 md:p-4 cursor-pointer hover:bg-gray-50"
              onClick={() => router.push(`/nyongs/${nyong.id}`)}
            >
              <img
                src={nyong.front_photo_url}
                alt={nyong.name}
                className="w-12 h-12 md:w-14 md:h-14 rounded-lg object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{nyong.name}</p>
                <p className="text-xs text-gray-500">{nyong.owner?.nickname}</p>
                <div className="flex gap-2 mt-1 md:hidden text-xs text-gray-500">
                  <span>{nyong.total_hits} hits</span>
                  <span>{nyong.upload_count}장</span>
                </div>
              </div>
              <div className="hidden md:block text-right text-sm">
                <p>총 {nyong.total_hits} hits</p>
                <p className="text-gray-500">월 {nyong.monthly_hits}</p>
              </div>
              <div className="hidden md:block text-sm text-gray-500 text-right">
                <p>{nyong.upload_count}장</p>
              </div>
              <div className="hidden lg:block text-xs text-gray-400 text-right space-y-0.5">
                <p>등록 {nyong.created_at?.split('T')[0]}</p>
                <p>마지막업로드 {nyong.last_upload_at ? nyong.last_upload_at.split('T')[0] : '-'}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">페이지당</span>
          <select
            value={limit}
            onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
            className="h-8 rounded border border-input bg-background px-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span className="text-sm text-gray-500">마리</span>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-gray-600">{page} / {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
