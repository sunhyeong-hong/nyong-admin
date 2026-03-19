'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DateFilter } from '@/components/date-filter';

interface UploadRow {
  id: number;
  image_url: string;
  tag?: string | null;
  uploaded_at: string;
  hits: number;
  uploader?: { nickname: string };
  nyong?: { name: string; front_photo_url: string } | null;
}

function getToday() {
  return new Date().toLocaleDateString('sv-SE');
}

function formatKST(utcStr: string) {
  const d = new Date(new Date(utcStr).getTime() + 9 * 60 * 60 * 1000);
  return `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function UploadsPage() {
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(getToday);
  const [to, setTo] = useState(getToday);
  const [loading, setLoading] = useState(true);

  const fetchUploads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString() });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/uploads?${params}`);
    const data = await res.json();
    setUploads(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, from, to]);

  useEffect(() => {
    fetchUploads();
  }, [fetchUploads]);

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFrom(newFrom);
    setTo(newTo);
    setPage(1);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">업로드 관리</h1>
        <p className="text-sm text-gray-500">총 {total}건</p>
      </div>

      <DateFilter from={from} to={to} onChange={handleDateChange} />

      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">사진</TableHead>
              <TableHead>업로더</TableHead>
              <TableHead>뇽</TableHead>
              <TableHead>태그</TableHead>
              <TableHead>hits</TableHead>
              <TableHead>날짜</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">로딩 중...</TableCell>
              </TableRow>
            ) : uploads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">업로드 없음</TableCell>
              </TableRow>
            ) : (
              uploads.map((upload) => (
                <TableRow key={upload.id}>
                  <TableCell>
                    <img src={upload.image_url} alt="" className="w-12 h-12 rounded-md object-cover" />
                  </TableCell>
                  <TableCell className="font-medium">{upload.uploader?.nickname || '-'}</TableCell>
                  <TableCell>
                    {upload.nyong ? (
                      <div className="flex items-center gap-2">
                        <img src={upload.nyong.front_photo_url} alt="" className="w-6 h-6 rounded-full" />
                        <span className="text-sm">{upload.nyong.name}</span>
                      </div>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    {upload.tag ? <Badge variant="outline">#{upload.tag}</Badge> : '-'}
                  </TableCell>
                  <TableCell>{upload.hits}</TableCell>
                  <TableCell className="text-sm text-gray-500">{upload.uploaded_at ? formatKST(upload.uploaded_at) : '-'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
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
  );
}
