import { Card, CardContent } from '@/components/ui/card';
import { type LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  todayValue?: number;
  todayLabel?: string;
  icon: LucideIcon;
  color?: string;
}

export function StatCard({ title, value, subtitle, todayValue, todayLabel, icon: Icon, color = 'text-pink-500' }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm text-gray-500">{title}</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-2xl font-bold">{typeof value === 'number' ? value.toLocaleString() : value}</p>
              {todayValue !== undefined && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-pink-50 text-pink-600">
                  +{todayValue.toLocaleString()} {todayLabel || '오늘'}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
          </div>
          <div className={`p-3 rounded-xl bg-gray-50 ${color} shrink-0`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
