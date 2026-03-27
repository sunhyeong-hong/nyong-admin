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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DateFilter } from '@/components/date-filter';

interface CompatibilityRow {
  id: number;
  nyong_id: number;
  owner_id: string;
  score: number;
  title: string;
  nyong_analysis: string;
  compatibility: string;
  advice: string;
  summary: any;
  created_at: string;
  owner?: { nickname: string };
  nyong?: { name: string; front_photo_url: string };
}

interface FilterOptions {
  owners: string[];
  nyongs: string[];
}

function formatKST(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const hour = d.getUTCHours().toString().padStart(2, '0');
  const min = d.getUTCMinutes().toString().padStart(2, '0');
  return `${month}/${day} ${hour}:${min}`;
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-green-100 text-green-800';
  if (score >= 60) return 'bg-blue-100 text-blue-800';
  if (score >= 40) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
}

const selectClass = 'h-7 text-xs rounded-md border border-input bg-transparent px-2 py-1 w-full';

export default function CompatibilityPage() {
  const [results, setResults] = useState<CompatibilityRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [ownerFilter, setOwnerFilter] = useState('');
  const [nyongFilter, setNyongFilter] = useState('');
  const [minScore, setMinScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ owners: [], nyongs: [] });
  const [selected, setSelected] = useState<CompatibilityRow | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    fetch(`/api/compatibility/filters?${params}`)
      .then((r) => r.json())
      .then(setFilterOptions)
      .catch(() => {});
  }, [from, to]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString() });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (ownerFilter) params.set('owner', ownerFilter);
    if (nyongFilter) params.set('nyong', nyongFilter);
    if (minScore) params.set('min_score', minScore);
    if (maxScore) params.set('max_score', maxScore);
    const res = await fetch(`/api/compatibility?${params}`);
    const data = await res.json();
    setResults(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, from, to, ownerFilter, nyongFilter, minScore, maxScore]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFrom(newFrom);
    setTo(newTo);
    setPage(1);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">궁합보기</h1>
        <p className="text-sm text-gray-500">총 {total}건</p>
      </div>

      <DateFilter from={from} to={to} onChange={handleDateChange} />

      <div className="bg-white rounded-lg border overflow-x-auto">
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow>
              <TableHead>뇽</TableHead>
              <TableHead>사용자</TableHead>
              <TableHead>점수</TableHead>
              <TableHead>제목</TableHead>
              <TableHead>일시</TableHead>
              <TableHead className="w-16">상세</TableHead>
            </TableRow>
            <TableRow className="bg-gray-50/50">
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
                  value={ownerFilter}
                  onChange={(e) => { setOwnerFilter(e.target.value); setPage(1); }}
                  className={selectClass}
                >
                  <option value="">전체</option>
                  {filterOptions.owners.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </TableHead>
              <TableHead>
                <div className="flex gap-1">
                  <input
                    type="number"
                    placeholder="최소"
                    value={minScore}
                    onChange={(e) => { setMinScore(e.target.value); setPage(1); }}
                    className="h-7 text-xs rounded-md border border-input bg-transparent px-2 py-1 w-14"
                    min={0}
                    max={100}
                  />
                  <input
                    type="number"
                    placeholder="최대"
                    value={maxScore}
                    onChange={(e) => { setMaxScore(e.target.value); setPage(1); }}
                    className="h-7 text-xs rounded-md border border-input bg-transparent px-2 py-1 w-14"
                    min={0}
                    max={100}
                  />
                </div>
              </TableHead>
              <TableHead />
              <TableHead />
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">로딩 중...</TableCell>
              </TableRow>
            ) : results.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-400 py-10">결과 없음</TableCell>
              </TableRow>
            ) : (
              results.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    {r.nyong ? (
                      <div className="flex items-center gap-2">
                        <img src={r.nyong.front_photo_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                        <span className="text-sm font-medium">{r.nyong.name}</span>
                      </div>
                    ) : '-'}
                  </TableCell>
                  <TableCell className="text-sm">{r.owner?.nickname || '-'}</TableCell>
                  <TableCell>
                    <Badge className={scoreColor(r.score)}>{r.score}점</Badge>
                  </TableCell>
                  <TableCell className="text-sm max-w-[200px] truncate">{r.title}</TableCell>
                  <TableCell className="text-sm text-gray-500">{formatKST(r.created_at)}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                      보기
                    </Button>
                  </TableCell>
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

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selected?.nyong && (
                <img src={selected.nyong.front_photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
              )}
              <div>
                <div>{selected?.title}</div>
                <div className="text-sm font-normal text-gray-500">
                  {selected?.owner?.nickname} × {selected?.nyong?.name}
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">궁합 점수</span>
                <Badge className={scoreColor(selected.score)}>{selected.score}점</Badge>
                <span className="text-gray-400 text-xs">{formatKST(selected.created_at)}</span>
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-1">뇽 분석</h3>
                <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-3">{selected.nyong_analysis}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-1">궁합 결과</h3>
                <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-3">{selected.compatibility}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-1">조언</h3>
                <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-3">{selected.advice}</p>
              </div>

              {selected.summary && (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">요약</h3>
                  <pre className="text-xs text-gray-600 bg-gray-50 rounded-lg p-3 overflow-x-auto">
                    {JSON.stringify(selected.summary, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
