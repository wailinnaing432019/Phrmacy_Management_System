import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import AppLogoIcon from '@/components/app-logo-icon';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { type BreadcrumbItem as BreadcrumbItemType, type NavItem, type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ChevronDown,
    Clock,
    LayoutDashboard,
    LogOut,
    Receipt,
    RotateCcw,
    ShoppingCart,
} from 'lucide-react';
import React, { useState } from 'react';
import { Toaster } from 'sonner';

const cashierNavItems: NavItem[] = [
    {
        title: 'POS Terminal',
        href: '/cashier/pos',
        icon: Receipt,
    },
    {
        title: 'Shifts & Z-Report',
        href: '/cashier/shifts',
        icon: Clock,
    },
    {
        title: 'Sale Records',
        href: '/cashier/sale',
        icon: ShoppingCart,
    },
    {
        title: 'Returns',
        href: '/returns',
        icon: RotateCcw,
    },
    {
        title: 'Dashboard',
        href: '/cashier/dashboard',
        icon: LayoutDashboard,
    },
];

interface CashierAppLayoutProps {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItemType[];
}

export default function CashierAppLayout({ children, breadcrumbs = [] }: CashierAppLayoutProps) {
    const { url, props } = usePage<SharedData>();
    const { auth } = props;
    const getInitials = useInitials();
    const activeShift = (props as any).active_shift as {
        id: number;
        uuid?: string;
        shift_number: string;
        status: string;
        opened_at: string;
    } | null;

    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const user = auth?.user || { name: 'Cashier', email: 'cashier@pharmacy.com' };
    const currentPath = typeof url === 'string' ? url : window.location.pathname;

    const isLinkActive = (href: string) => {
        if (href === '/cashier/dashboard') {
            return currentPath === href;
        }
        return currentPath === href || currentPath.startsWith(href + '/');
    };

    const currentNavItem = cashierNavItems.find((item) => isLinkActive(item.href)) || cashierNavItems[0];

    const executeLogout = () => {
        document.body.style.removeProperty('pointer-events');
        router.post(
            route('logout'),
            {},
            {
                onFinish: () => {
                    document.body.style.removeProperty('pointer-events');
                    window.location.href = '/login';
                },
            },
        );
    };

    const handleLogout = () => {
        document.body.style.removeProperty('pointer-events');
        if (activeShift) {
            setShowLogoutConfirm(true);
        } else {
            executeLogout();
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground">
            <Toaster position="top-right" richColors />

            {/* Top Navigation Bar Only (No Left Sidebar) */}
            <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur-md shadow-xs">
                <div className="mx-auto flex h-16 w-full items-center justify-between px-4 sm:px-6">
                    {/* Brand Logo */}
                    <div className="flex items-center gap-2 sm:gap-6">
                        <Link href="/cashier/pos" className="flex items-center gap-2.5">
                            <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-white shadow-xs border border-slate-200/60 p-1">
                                <AppLogoIcon className="size-full" />
                            </div>
                            <div className="hidden sm:flex items-center gap-2">
                                <span className="font-bold text-base tracking-tight text-foreground">
                                    Helix<span className="text-primary font-extrabold">Pharma</span>
                                </span>
                                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                                    Cashier POS
                                </span>
                            </div>
                        </Link>

                        {/* Desktop Navigation Links */}
                        <nav className="hidden md:flex items-center gap-1">
                            {cashierNavItems.map((item) => {
                                const Icon = item.icon;
                                const active = isLinkActive(item.href);

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs lg:text-sm font-semibold transition-all ${
                                            active
                                                ? 'bg-primary/15 text-primary shadow-xs'
                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                        }`}
                                        title={item.title}
                                    >
                                        {Icon && (
                                            <Icon
                                                className={`size-4 ${
                                                    active
                                                        ? 'text-primary'
                                                        : 'text-muted-foreground/80'
                                                }`}
                                            />
                                        )}
                                        <span className="hidden xl:inline">{item.title}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        {/* Responsive Mobile Navigation for small width */}
                        <div className="md:hidden flex items-center">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 px-2.5 gap-1.5 rounded-xl border-border/80 bg-muted/40 text-foreground font-semibold text-xs cursor-pointer"
                                    >
                                        {currentNavItem?.icon && <currentNavItem.icon className="size-3.5 text-primary" />}
                                        <span className="max-w-[80px] sm:max-w-[120px] truncate">{currentNavItem?.title}</span>
                                        <ChevronDown className="size-3 text-muted-foreground" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-52 rounded-xl shadow-lg border-border/80">
                                    <DropdownMenuLabel className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                                        Cashier Navigation
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {cashierNavItems.map((item) => {
                                        const Icon = item.icon;
                                        const active = isLinkActive(item.href);
                                        return (
                                            <DropdownMenuItem key={item.href} asChild>
                                                <Link
                                                    href={item.href}
                                                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                                                        active ? 'bg-primary/15 text-primary font-bold' : 'text-foreground hover:bg-muted'
                                                    }`}
                                                >
                                                    {Icon && <Icon className={`size-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />}
                                                    <span>{item.title}</span>
                                                </Link>
                                            </DropdownMenuItem>
                                        );
                                    })}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>

                    {/* Right Tools: Status, Theme, Cashier Profile */}
                    <div className="flex items-center gap-2.5 sm:gap-4">
                        {/* Status Pill */}
                        <div className="hidden lg:flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary border border-primary/20">
                            <span className="relative flex size-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex size-2 rounded-full bg-primary" />
                            </span>
                            <span>Register Active</span>
                        </div>

                        {/* Theme Toggle */}
                        <AppearanceToggleDropdown />

                        <div className="h-5 w-px bg-border" />

                        {/* Cashier User Menu */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    className="flex items-center gap-2 p-1.5 hover:bg-accent rounded-lg"
                                >
                                    <Avatar className="size-8 overflow-hidden rounded-lg border border-border">
                                        <AvatarFallback className="rounded-lg bg-gradient-to-br from-purple-600 to-indigo-700 text-white font-semibold text-xs">
                                            {getInitials(user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="hidden sm:grid text-left text-xs leading-tight">
                                        <span className="truncate font-semibold text-foreground">{user.name}</span>
                                        <span className="text-[10px] text-muted-foreground">Cashier</span>
                                    </div>
                                    <ChevronDown className="size-3.5 text-muted-foreground" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-xl shadow-md">
                                <DropdownMenuLabel className="font-normal">
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-semibold">{user.name}</p>
                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onSelect={(e) => {
                                        e.preventDefault();
                                        handleLogout();
                                    }}
                                    className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                >
                                    <LogOut className="mr-2 size-4" />
                                    <span>Log out</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Shift Logout Confirmation Dialog */}
                <Dialog
                    open={showLogoutConfirm}
                    onOpenChange={(open) => {
                        setShowLogoutConfirm(open);
                        if (!open) {
                            document.body.style.removeProperty('pointer-events');
                        }
                    }}
                >
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                    <AlertTriangle className="size-5" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base font-bold">
                                        Active Shift In Progress
                                    </DialogTitle>
                                    <DialogDescription className="text-xs">
                                        You have an active shift currently running on this terminal.
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="space-y-3 py-2 text-xs">
                            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-muted-foreground">Active Shift:</span>
                                    <span className="font-mono font-bold text-foreground">{activeShift?.shift_number}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-muted-foreground">Opened At:</span>
                                    <span className="text-muted-foreground">{activeShift?.opened_at}</span>
                                </div>
                            </div>

                            <p className="text-muted-foreground leading-relaxed">
                                Warning: You currently have an active cashier shift in progress. Would you like to reconcile and close your shift before logging out?
                            </p>
                        </div>

                        <DialogFooter className="flex-col sm:flex-col gap-2 pt-2">
                            <Button
                                type="button"
                                onClick={() => {
                                    document.body.style.removeProperty('pointer-events');
                                    setShowLogoutConfirm(false);
                                    if (activeShift) {
                                        router.visit(`/cashier/shifts/${activeShift.uuid || activeShift.id}?close=1`);
                                    }
                                }}
                                className="w-full h-10 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs gap-1.5 cursor-pointer"
                            >
                                <Clock className="size-3.5" />
                                Close Shift First
                            </Button>

                            <div className="grid grid-cols-2 gap-2 w-full">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        document.body.style.removeProperty('pointer-events');
                                        setShowLogoutConfirm(false);
                                    }}
                                    className="h-9 rounded-xl text-xs cursor-pointer"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    onClick={() => {
                                        document.body.style.removeProperty('pointer-events');
                                        setShowLogoutConfirm(false);
                                        executeLogout();
                                    }}
                                    className="h-9 rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    <LogOut className="size-3.5 mr-1" />
                                    Logout Anyway
                                </Button>
                            </div>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </header>

            {/* Breadcrumbs (if any) */}
            {breadcrumbs.length > 0 && (
                <div className="border-b border-border/50 bg-muted/30 px-4 py-2 sm:px-6">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            )}

            {/* Main Page Content */}
            <main className="flex-1 w-full p-4 sm:p-6 overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
