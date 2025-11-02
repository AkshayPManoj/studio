'use client';

import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { Logo } from '@/components/icons/logo';
import { LayoutGrid, Shirt, Sparkles, User as UserIcon, Bot } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AppSidebar() {
  const pathname = usePathname();
  
  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { href: '/dashboard/wardrobe', label: 'Wardrobe', icon: Shirt },
    { href: '/dashboard/suggestions', label: 'Suggestions', icon: Sparkles },
    { href: '/dashboard/stylist', label: 'AI Stylist', icon: Bot },
    { href: '/dashboard/profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2" >
            <Logo className="h-7 w-7 text-primary"/>
            <span className="font-headline text-xl font-bold">Fashionate</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}
