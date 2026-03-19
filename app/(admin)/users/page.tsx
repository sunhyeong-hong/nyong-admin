'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { Profile } from '@/lib/types';

interface UserWithCount extends Profile {
  nyong_count: number;
}

function getActivityStatus(user: UserWithCount) {
  const now = Date.now();
  const lastUpload = user.last_upload_date ? new Date(user.last_upload_date).getTime() : 0;
  const lastReceive = user.last_receive_date ? new Date(user.last_receive_date).getTime() : 0;
  const lastActive = Math.max(lastUpload, lastReceive);

  if (!lastActive) return { label: '비활성', color: 'bg-gray-300' };

  const daysSince = Math.floor((now - lastActive) / (1000 * 60 * 60 * 24));
  if (daysSince <= 7) return { label: '활성', color: 'bg-green-500' };
  if (daysSince <= 30) return { label: `${daysSince}일 전`, color: 'bg-yellow-400' };
  return { label: '비활성', color: 'bg-gray-300' };
}

function relativeTime(dateStr: string | undefined | null) {
  if (!dateStr) return '-';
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

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserWithCount[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pushFilter, setPushFilter] = useState<'all' | 'on' | 'off'>('all');
  const [minNyong, setMinNyong] = useState('');
  const [minPoints, setMinPoints] = useState('');
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Debounce search
  useEffect(() => {
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const activeFilterCount = [
    from, to,
    pushFilter !== 'all' ? pushFilter : '',
    minNyong, minPoints,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setFrom('');
    setTo('');
    setPushFilter('all');
    setMinNyong('');
    setMinPoints('');
    setPage(1);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (pushFilter !== 'all') params.set('push', pushFilter);
    if (minNyong !== '') params.set('min_nyong', minNyong);
    if (minPoints !== '') params.set('min_points', minPoints);
    const res = await fetch(`/api/users?${params}`);
    const data = await res.json();
    setUsers(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, debouncedSearch, from, to, pushFilter, minNyong, minPoints, limit]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">사용자 관리</h1>
        <p className="text-sm text-gray-500">총 {total.toLocaleString()}명</p>
      </div>

      {/* Search & Filters */}
      <div className="bg-gray-50 rounded-lg border p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="닉네임 검색..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {(activeFilterCount > 0 || search) && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              초기화
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">가입일 (시작)</label>
              <input
                type="date"
                value={from}
                onChange={(e) => { setFrom(e.target.value); setPage(1); }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">가입일 (끝)</label>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => { setTo(e.target.value); setPage(1); }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">푸시 알림</label>
              <select
                value={pushFilter}
                onChange={(e) => { setPushFilter(e.target.value as 'all' | 'on' | 'off'); setPage(1); }}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="all">전체</option>
                <option value="on">ON</option>
                <option value="off">OFF</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">최소 뇽</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={minNyong}
                  onChange={(e) => { setMinNyong(e.target.value); setPage(1); }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">최소 포인트</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={minPoints}
                  onChange={(e) => { setMinPoints(e.target.value); setPage(1); }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead>닉네임</TableHead>
              <TableHead className="text-center">뇽</TableHead>
              <TableHead className="text-center">포인트</TableHead>
              <TableHead className="text-center">푸시</TableHead>
              <TableHead className="text-center">활동 상태</TableHead>
              <TableHead>가입일</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">로딩 중...</TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">사용자 없음</TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const status = getActivityStatus(user);
                return (
                  <TableRow
                    key={user.id}
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => router.push(`/users/${user.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${status.color}`} />
                        <span className="font-medium">{user.nickname}</span>
                        {user.is_admin && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Admin</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{user.nyong_count}</TableCell>
                    <TableCell className="text-center">{(user.nyong_points ?? 0).toLocaleString()}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={user.push_token ? 'default' : 'outline'} className="text-[10px]">
                        {user.push_token ? 'ON' : 'OFF'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-xs text-gray-500">{status.label}</span>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      <div>{user.created_at?.split('T')[0]}</div>
                      <div className="text-xs text-gray-400">{relativeTime(user.created_at)}</div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">페이지당</span>
          <select
            value={limit}
            onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
            className="h-8 rounded border border-input bg-background px-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value={10}>10</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span className="text-sm text-gray-500">명</span>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-gray-600">{page} / {totalPages}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
