'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { DailyStats } from '@/lib/types';

function calcGrowth(data: DailyStats[], key: keyof DailyStats) {
  if (data.length < 2) return null;
  const mid = Math.floor(data.length / 2);
  const firstHalf = data.slice(0, mid).reduce((s, d) => s + (d[key] as number), 0);
  const secondHalf = data.slice(mid).reduce((s, d) => s + (d[key] as number), 0);
  if (firstHalf === 0) return secondHalf > 0 ? 100 : 0;
  return Math.round(((secondHalf - firstHalf) / firstHalf) * 100);
}

function GrowthIndicator({ value }: { value: number | null }) {
  if (value === null) return null;
  if (value > 0) return <span className="inline-flex items-center gap-0.5 text-sm font-medium text-green-600"><TrendingUp className="w-3.5 h-3.5" />+{value}%</span>;
  if (value < 0) return <span className="inline-flex items-center gap-0.5 text-sm font-medium text-red-500"><TrendingDown className="w-3.5 h-3.5" />{value}%</span>;
  return <span className="inline-flex items-center gap-0.5 text-sm font-medium text-gray-400"><Minus className="w-3.5 h-3.5" />0%</span>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<DailyStats[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?days=${days}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, [days]);

  const cumulativeData = data.reduce<(DailyStats & { cumulative_users: number })[]>((acc, item) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].cumulative_users : 0;
    acc.push({ ...item, cumulative_users: prev + item.new_users });
    return acc;
  }, []);

  const totalUploads = data.reduce((s, d) => s + d.uploads, 0);
  const totalDeliveries = data.reduce((s, d) => s + d.deliveries, 0);
  const totalReceived = data.reduce((s, d) => s + d.received, 0);
  const totalNewUsers = data.reduce((s, d) => s + d.new_users, 0);
  const totalHits = data.reduce((s, d) => s + d.total_hits, 0);
  const conversionRate = totalDeliveries > 0 ? Math.round((totalReceived / totalDeliveries) * 100) : 0;

  const avgUploads = data.length > 0 ? Math.round(totalUploads / data.length) : 0;
  const avgDeliveries = data.length > 0 ? Math.round(totalDeliveries / data.length) : 0;

  const uploadGrowth = calcGrowth(data, 'uploads');
  const deliveryGrowth = calcGrowth(data, 'deliveries');
  const userGrowth = calcGrowth(data, 'new_users');
  const hitsGrowth = calcGrowth(data, 'total_hits');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold">통계 분석</h1>
          <p className="text-xs md:text-sm text-gray-400 mt-1">기간별 추이와 성장률을 분석합니다</p>
        </div>
        <div className="flex gap-2">
          {[7, 14, 30, 90].map((d) => (
            <Button
              key={d}
              variant={days === d ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDays(d)}
            >
              {d}일
            </Button>
          ))}
        </div>
      </div>

      {/* Summary Cards with Growth */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400">신규 유저</p>
            <p className="text-2xl font-bold mt-1">{totalNewUsers.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-gray-400">전반 vs 후반</span>
              <GrowthIndicator value={userGrowth} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400">업로드</p>
            <p className="text-2xl font-bold mt-1">{totalUploads.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-gray-400">일평균 {avgUploads}</span>
              <GrowthIndicator value={uploadGrowth} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400">배달</p>
            <p className="text-2xl font-bold mt-1">{totalDeliveries.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-gray-400">일평균 {avgDeliveries}</span>
              <GrowthIndicator value={deliveryGrowth} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400">수신 전환율</p>
            <p className="text-2xl font-bold mt-1">{conversionRate}%</p>
            <div className="mt-2">
              <span className="text-[11px] text-gray-400">{totalReceived}/{totalDeliveries}건</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400">총 hits</p>
            <p className="text-2xl font-bold mt-1">{totalHits.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-gray-400">전반 vs 후반</span>
              <GrowthIndicator value={hitsGrowth} />
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-10">로딩 중...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User Growth */}
          <Card>
            <CardHeader><CardTitle className="text-base">유저 성장 (누적)</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={cumulativeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="cumulative_users" name="누적 유저" fill="#f9a8d4" stroke="#ec4899" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Daily New Users */}
          <Card>
            <CardHeader><CardTitle className="text-base">일별 신규 유저</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Bar dataKey="new_users" name="신규 유저" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Upload Trends */}
          <Card>
            <CardHeader><CardTitle className="text-base">업로드 추이</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Bar dataKey="uploads" name="업로드" fill="#f472b6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Delivery Funnel */}
          <Card>
            <CardHeader><CardTitle className="text-base">배달 vs 수신 추이</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Legend />
                  <Line type="monotone" dataKey="deliveries" name="배달" stroke="#60a5fa" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="received" name="수신" stroke="#34d399" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Hits Distribution */}
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">일별 총 hits</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="total_hits" name="총 hits" fill="#ddd6fe" stroke="#a78bfa" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
