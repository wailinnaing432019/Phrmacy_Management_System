import AppLogoIcon from '@/components/app-logo-icon';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren, useEffect } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    useEffect(() => {
        // Ensure Radix UI backdrop pointer-events lock is completely removed upon reaching auth pages
        document.body.style.removeProperty('pointer-events');
    }, []);

    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link href={route('home')} className="flex items-center gap-2.5">
                            <div className="flex size-10 items-center justify-center rounded-xl bg-white p-1 shadow-xs border border-slate-200/60">
                                <AppLogoIcon className="size-full" />
                            </div>
                            <span className="text-xl font-bold tracking-tight text-foreground">
                                Helix<span className="text-primary font-extrabold">Pharma</span>
                            </span>
                            <span className="sr-only">{title}</span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-medium">{title}</h1>
                            <p className="text-center text-sm text-muted-foreground">{description}</p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
