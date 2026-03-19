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

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  delivered: 'bg-blue-100 text-blue-800',
  received: 'bg-green-100 text-green-800',
  expired: 'bg-gray-100 text-gray-600',
};

const statusLabels: Record<string, string> = {
  pending: '대기',
  delivered: '배달',
  received: '읽음',
  expired: '만료',
};

function formatKST(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const hour = d.getUTCHours().toString().padStart(2, '0');
  const min = d.getUTCMinutes().toString().padStart(2, '0');
  return `${month}/${day} ${hour}:${min}`;
}

const sourceLabels: Record<string, string> = {
  scheduled: '알람',
  extra: '오늘 더보기',
  ad_extra: '광고보고 더보기',
  nyong_extra: '뇽 더보기',
  nyong_ad_extra: '뇽 광고 더보기',
  unlock_ad: '광고 뇽 깨우기',
};

const sourceColors: Record<string, string> = {
  scheduled: 'bg-blue-50 text-blue-700',
  extra: 'bg-purple-50 text-purple-700',
  ad_extra: 'bg-red-50 text-red-700',
  nyong_extra: 'bg-orange-50 text-orange-700',
  nyong_ad_extra: 'bg-pink-50 text-pink-700',
  unlock_ad: 'bg-yellow-50 text-yellow-700',
};

interface DeliveryRow {
  id: number;
  status: string;
  source: string;
  hits: number;
  created_at: string;
  delivered_at: string | null;
  received_at: string | null;
  upload?: { image_url: string; tag?: string | null; nyong?: { name: string; front_photo_url: string } | null };
  sender?: { nickname: string };
  receiver?: { nickname: string } | null;
}

interface FilterOptions {
  senders: string[];
  receivers: string[];
  nyongs: string[];
  tags: string[];
}

function getToday() {
  return new Date().toLocaleDateString('sv-SE');
}

const selectClass = 'h-7 text-xs rounded-md border border-input bg-transparent px-2 py-1 w-full';

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState(getToday);
  const [to, setTo] = useState(getToday);
  const [loading, setLoading] = useState(true);
  const [senderFilter, setSenderFilter] = useState('');
  const [receiverFilter, setReceiverFilter] = useState('');
  const [nyongFilter, setNyongFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [minHits, setMinHits] = useState('');
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ senders: [], receivers: [], nyongs: [], tags: [] });

  useEffect(() => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    fetch(`/api/deliveries/filters?${params}`)
      .then((r) => r.json())
      .then(setFilterOptions)
      .catch(() => {});
  }, [from, to]);

  const fetchDeliveries = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString() });
    if (status) params.set('status', status);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (senderFilter) params.set('sender', senderFilter);
    if (receiverFilter) params.set('receiver', receiverFilter);
    if (nyongFilter) params.set('nyong', nyongFilter);
    if (tagFilter) params.set('tag', tagFilter);
    if (sourceFilter) params.set('source', sourceFilter);
    if (minHits) params.set('min_hits', minHits);
    const res = await fetch(`/api/deliveries?${params}`);
    const data = await res.json();
    setDeliveries(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, status, from, to, senderFilter, receiverFilter, nyongFilter, tagFilter, sourceFilter, minHits]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFrom(newFrom);
    setTo(newTo);
    setPage(1);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">배달 관리</h1>
        <p className="text-sm text-gray-500">총 {total}건</p>
      </div>

      <div className="flex flex-col gap-3">
        <DateFilter from={from} to={to} onChange={handleDateChange} />
        <div className="flex flex-wrap gap-2">
          {['', 'pending', 'delivered', 'received', 'expired'].map((s) => (
            <Button
              key={s}
              variant={status === s ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setStatus(s); setPage(1); }}
            >
              {s === '' ? '전체' : statusLabels[s]}
            </Button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">사진</TableHead>
              <TableHead>뇽</TableHead>
              <TableHead>태그</TableHead>
              <TableHead>발신자</TableHead>
              <TableHead>수신자</TableHead>
              <TableHead>출처</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>hits</TableHead>
              <TableHead>배달일</TableHead>
              <TableHead>수신일</TableHead>
            </TableRow>
            <TableRow className="bg-gray-50/50">
              <TableHead />
              <TableHead>
                <select
                  value={nyongFilter}
                  onChange={(e) => { setNyongFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  {filterOptions.nyongs.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </TableHead>
              <TableHead>
                <select
                  value={tagFilter}
                  onChange={(e) => { setTagFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  {filterOptions.tags.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </TableHead>
              <TableHead>
                <select
                  value={senderFilter}
                  onChange={(e) => { setSenderFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  {filterOptions.senders.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </TableHead>
              <TableHead>
                <select
                  value={receiverFilter}
                  onChange={(e) => { setReceiverFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  {filterOptions.receivers.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </TableHead>
              <TableHead>
                <select
                  value={sourceFilter}
                  onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  <option value="scheduled">알람</option>
                  <option value="extra">오늘 더보기</option>
                  <option value="ad_extra">광고보고 더보기</option>
                  <option value="nyong_extra">뇽 더보기</option>
                  <option value="nyong_ad_extra">뇽 광고 더보기</option>
                  <option value="unlock_ad">광고 뇽 깨우기</option>
                </select>
              </TableHead>
              <TableHead>
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  <option value="pending">대기</option>
                  <option value="delivered">배달</option>
                  <option value="received">읽음</option>
                  <option value="expired">만료</option>
                </select>
              </TableHead>
              <TableHead>
                <input
                  type="number"
                  placeholder="최소"
                  value={minHits}
                  onChange={(e) => { setMinHits(e.target.value); setPage(1); }}
                  className="h-7 text-xs rounded-md border border-input bg-transparent px-2 py-1 w-16"
                  min={0}
                />
              </TableHead>
              <TableHead />
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-gray-400 py-10">로딩 중...</TableCell>
              </TableRow>
            ) : deliveries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-gray-400 py-10">배달 없음</TableCell>
              </TableRow>
            ) : (
              deliveries.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    {d.upload?.image_url && (
                      <img src={d.upload.image_url} alt="" className="w-10 h-10 rounded object-cover" />
                    )}
                  </TableCell>
                  <TableCell>
                    {d.upload?.nyong ? (
                      <div className="flex items-center gap-2">
                        <img src={d.upload.nyong.front_photo_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-sm">{d.upload.nyong.name}</span>
                      </div>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    {d.upload?.tag ? <Badge variant="outline">#{d.upload.tag}</Badge> : '-'}
                  </TableCell>
                  <TableCell className="text-sm">{d.sender?.nickname || '-'}</TableCell>
                  <TableCell className="text-sm">{d.receiver?.nickname || '-'}</TableCell>
                  <TableCell>
                    <Badge className={sourceColors[d.source] || 'bg-gray-100 text-gray-600'}>
                      {sourceLabels[d.source] || d.source}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[d.status] || ''}>{statusLabels[d.status] || d.status}</Badge>
                  </TableCell>
                  <TableCell>{d.hits}</TableCell>
                  <TableCell className="text-sm text-gray-500">{formatKST(d.delivered_at)}</TableCell>
                  <TableCell className="text-sm text-gray-500">{formatKST(d.received_at)}</TableCell>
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
