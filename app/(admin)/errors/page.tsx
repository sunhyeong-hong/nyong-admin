'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Search, X, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface ErrorLog {
  id: number;
  user_id: string | null;
  error_message: string;
  error_stack: string | null;
  screen: string | null;
  device_info: { os?: string; model?: string; version?: string } | null;
  app_version: string | null;
  created_at: string;
  profiles: { nickname: string } | null;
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
  return `${Math.floor(days / 30)}달 전`;
}

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function ErrorsPage() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const limit = 20;

  const fetchErrors = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
    if (search) params.set('search', search);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/errors?${params}`);
    const data = await res.json();
    setErrors(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, search, from, to]);

  useEffect(() => {
    fetchErrors();
  }, [fetchErrors]);

  const totalPages = Math.ceil(total / limit);
  const hasFilters = search || from || to;

  const clearFilters = () => {
    setSearch('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <h1 className="text-xl md:text-2xl font-bold">에러 로그</h1>
        </div>
        <p className="text-sm text-gray-500">총 {total.toLocaleString()}건</p>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 rounded-lg border p-3 md:p-4">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="에러 메시지 검색..."
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(1); }}
              className="h-9 flex-1 sm:flex-none rounded-md border border-input bg-background px-2 md:px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <span className="text-gray-400">~</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => { setTo(e.target.value); setPage(1); }}
              className="h-9 flex-1 sm:flex-none rounded-md border border-input bg-background px-2 md:px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              초기화
            </Button>
          )}
        </div>
      </div>

      {/* Error List */}
      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>에러 메시지</TableHead>
              <TableHead className="w-24">화면</TableHead>
              <TableHead className="w-24">사용자</TableHead>
              <TableHead className="w-32">발생 시각</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-gray-400 py-10">로딩 중...</TableCell>
              </TableRow>
            ) : errors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-gray-400 py-10">에러 로그 없음</TableCell>
              </TableRow>
            ) : (
              errors.map((err) => (
                <>
                  <TableRow
                    key={err.id}
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => setExpandedId(expandedId === err.id ? null : err.id)}
                  >
                    <TableCell className="text-center">
                      {expandedId === err.id
                        ? <ChevronUp className="w-4 h-4 text-gray-400 inline" />
                        : <ChevronDown className="w-4 h-4 text-gray-400 inline" />}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-red-600 truncate max-w-md">{err.error_message}</p>
                    </TableCell>
                    <TableCell className="text-xs text-gray-500">{err.screen || '-'}</TableCell>
                    <TableCell className="text-xs text-gray-500">{err.profiles?.nickname || '-'}</TableCell>
                    <TableCell>
                      <div className="text-xs text-gray-500">{formatDateTime(err.created_at)}</div>
                      <div className="text-[11px] text-gray-400">{relativeTime(err.created_at)}</div>
                    </TableCell>
                  </TableRow>
                  {expandedId === err.id && (
                    <TableRow key={`${err.id}-detail`}>
                      <TableCell colSpan={5} className="bg-gray-50 p-0">
                        <Card className="m-3 shadow-none border">
                          <CardContent className="p-4 space-y-3">
                            {err.error_stack && (
                              <div>
                                <p className="text-xs font-medium text-gray-500 mb-1">스택 트레이스</p>
                                <pre className="text-xs bg-gray-900 text-green-400 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-60">{err.error_stack}</pre>
                              </div>
                            )}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                              <div>
                                <span className="text-gray-400">사용자 ID</span>
                                <p className="font-mono text-[11px] mt-0.5 break-all">{err.user_id || '-'}</p>
                              </div>
                              <div>
                                <span className="text-gray-400">화면</span>
                                <p className="mt-0.5">{err.screen || '-'}</p>
                              </div>
                              <div>
                                <span className="text-gray-400">앱 버전</span>
                                <p className="mt-0.5">{err.app_version || '-'}</p>
                              </div>
                              <div>
                                <span className="text-gray-400">디바이스</span>
                                <p className="mt-0.5">
                                  {err.device_info
                                    ? `${err.device_info.os || ''} ${err.device_info.model || ''} ${err.device_info.version || ''}`.trim() || '-'
                                    : '-'}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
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
  );
}
