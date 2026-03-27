'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase-client';
import {
  LayoutDashboard,
  Users,
  Cat,
  Upload,
  Truck,
  Sprout,
  BarChart3,
  AlertCircle,
  Heart,
  LogOut,
  Menu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard },
  { href: '/users', label: '사용자 관리', icon: Users },
  { href: '/nyongs', label: '뇽 관리', icon: Cat },
  { href: '/uploads', label: '업로드', icon: Upload },
  { href: '/deliveries', label: '배달', icon: Truck },
  { href: '/seeding', label: '어드민 업로드', icon: Sprout },
  { href: '/compatibility', label: '궁합보기', icon: Heart },
  { href: '/analytics', label: '통계', icon: BarChart3 },
  { href: '/errors', label: '에러 로그', icon: AlertCircle },
];

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-pink-50 text-pink-600'
                  : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-500 hover:bg-gray-50 w-full"
        >
          <LogOut className="w-5 h-5" />
          로그아웃
        </button>
      </div>
    </>
  );
}

/** Desktop sidebar - hidden on mobile */
export function Sidebar() {
  return (
    <aside className="hidden md:flex w-60 h-screen bg-white border-r flex-col">
      <div className="p-5 border-b">
        <h1 className="text-lg font-bold text-pink-500">🐾 뇽파민 Admin</h1>
      </div>
      <NavContent />
    </aside>
  );
}

/** Mobile header with hamburger menu */
export function MobileHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b sticky top-0 z-40">
      <h1 className="text-base font-bold text-pink-500">🐾 뇽파민 Admin</h1>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="p-5 border-b">
            <SheetTitle className="text-lg font-bold text-pink-500">🐾 뇽파민 Admin</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col h-[calc(100%-73px)]">
            <NavContent onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
