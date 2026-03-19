'use client';

import { useEffect, useState } from 'react';
import { StatCard } from '@/components/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Upload, Truck, Cat, CheckCircle, Clock, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import type { DashboardStats, DailyStats } from '@/lib/types';

const COLORS = ['#f472b6', '#60a5fa', '#34d399', '#a78bfa'];

function TrendBadge({ today, yesterday }: { today: number; yesterday: number }) {
  if (yesterday === 0 && today === 0) return <span className="text-xs text-gray-400">-</span>;
  if (yesterday === 0) return <span className="inline-flex items-center text-xs text-green-600"><ArrowUpRight className="w-3 h-3" />NEW</span>;
  const diff = Math.round(((today - yesterday) / yesterday) * 100);
  if (diff > 0) return <span className="inline-flex items-center text-xs text-green-600"><ArrowUpRight className="w-3 h-3" />+{diff}%</span>;
  if (diff < 0) return <span className="inline-flex items-center text-xs text-red-500"><ArrowDownRight className="w-3 h-3" />{diff}%</span>;
  return <span className="inline-flex items-center text-xs text-gray-400"><Minus className="w-3 h-3" />0%</span>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [weeklyData, setWeeklyData] = useState<DailyStats[]>([]);
  const [topNyongs, setTopNyongs] = useState<{ name: string; monthly_hits: number }[]>([]);

  useEffect(() => {
    fetch('/api/stats').then((r) => r.json()).then(setStats);
    fetch('/api/analytics?days=7').then((r) => r.json()).then(setWeeklyData);
    fetch('/api/nyongs?sort=monthly_hits&page=1')
      .then((r) => r.json())
      .then((r) => setTopNyongs((r.data || []).slice(0, 10)));
  }, []);

  if (!stats) {
    return <div className="text-gray-400">로딩 중...</div>;
  }

  const deliveryRate = stats.today_deliveries > 0
    ? Math.round((stats.today_delivered / stats.today_deliveries) * 100)
    : 0;

  const totalDeliveryRate = stats.total_deliveries > 0
    ? Math.round((stats.total_delivered / stats.total_deliveries) * 100)
    : 0;

  const pieData = [
    { name: '배달완료', value: stats.today_delivered - stats.today_received },
    { name: '수령완료', value: stats.today_received },
    { name: '대기중', value: stats.today_deliveries - stats.today_delivered },
  ].filter((d) => d.value > 0);

  // 어제 vs 오늘 비교 (weeklyData 마지막 2일)
  const today = weeklyData.length > 0 ? weeklyData[weeklyData.length - 1] : null;
  const yesterday = weeklyData.length > 1 ? weeklyData[weeklyData.length - 2] : null;

  const now = new Date();
  const todayStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold">대시보드</h1>
        <div className="flex items-center gap-1.5 text-xs md:text-sm text-gray-400">
          <Clock className="w-3.5 h-3.5" />
          {todayStr} 기준
        </div>
      </div>

      {/* 전체 현황 */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 mb-3">전체 현황</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="사용자"
            value={stats.total_users}
            todayValue={stats.today_new_users}
            icon={Users}
            color="text-blue-500"
          />
          <StatCard
            title="업로드"
            value={stats.total_uploads}
            todayValue={stats.today_uploads}
            icon={Upload}
            color="text-green-500"
          />
          <StatCard
            title="배달"
            value={stats.total_deliveries}
            todayValue={stats.today_deliveries}
            subtitle={`전체 성공률 ${totalDeliveryRate}%`}
            icon={Truck}
            color="text-pink-500"
          />
          <StatCard
            title="등록된 뇽"
            value={stats.total_nyongs}
            todayValue={stats.today_new_nyongs}
            icon={Cat}
            color="text-purple-500"
          />
        </div>
      </div>

      {/* 오늘 상세 + 어제 대비 */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 mb-3">오늘 상세</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-gray-400 mb-1">신규 가입</p>
              <p className="text-xl font-bold text-blue-500">{stats.today_new_users}</p>
              {today && yesterday && (
                <div className="mt-1">
                  <TrendBadge today={today.new_users} yesterday={yesterday.new_users} />
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-gray-400 mb-1">업로드</p>
              <p className="text-xl font-bold text-green-500">{stats.today_uploads}</p>
              {today && yesterday && (
                <div className="mt-1">
                  <TrendBadge today={today.uploads} yesterday={yesterday.uploads} />
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-gray-400 mb-1">배달 성공률</p>
              <p className="text-xl font-bold text-pink-500">{deliveryRate}%</p>
              <p className="text-[11px] text-gray-400">{stats.today_delivered}/{stats.today_deliveries}건</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-gray-400 mb-1">수령 완료</p>
              <p className="text-xl font-bold text-purple-500">{stats.today_received}</p>
              {today && yesterday && (
                <div className="mt-1">
                  <TrendBadge today={today.received} yesterday={yesterday.received} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 이번 주 활동 + Top 뇽 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 이번 주 활동 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">이번 주 활동</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => {
                    const d = new Date(v);
                    return `${d.getMonth() + 1}/${d.getDate()}`;
                  }}
                />
                <YAxis tick={{ fontSize: 10 }} width={35} />
                <Tooltip contentStyle={{ fontSize: 12 }} labelFormatter={(v) => v} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="uploads" name="업로드" fill="#f472b6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="deliveries" name="배달" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Nyongs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Cat className="w-4 h-4" />
              Top 뇽 (월간 hits)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topNyongs} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={60} />
                <Tooltip contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="monthly_hits" name="월간 hits" fill="#f472b6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Delivery Status Pie */}
        {pieData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                오늘 배달 상태
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
