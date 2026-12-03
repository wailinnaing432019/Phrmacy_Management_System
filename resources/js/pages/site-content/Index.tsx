import React, { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm } from '@inertiajs/react';
import { type BreadcrumbItem } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Globe,
    Target,
    Eye,
    PhoneCall,
    Award,
    Activity,
    Plus,
    Trash2,
    Save,
    AlertCircle,
    CheckCircle2,
    ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Administration',
        href: '#',
    },
    {
        title: 'Website Content',
        href: '/site-content',
    },
];

type StatItem = {
    label: string;
    value: string;
};

type ValueItem = {
    title: string;
    description: string;
};

type SiteContentForm = {
    about: {
        badge: string;
        title: string;
        description: string;
    };
    mission: {
        title: string;
        description: string;
        points: string[];
    };
    vision: {
        title: string;
        description: string;
        points: string[];
    };
    contact: {
        hotline: string;
        email: string;
        address: string;
        operating_hours: string;
        emergency_hours: string;
        emergency_notice: string;
    };
    stats: StatItem[];
    values: ValueItem[];
};

type SiteContentsData = Partial<SiteContentForm>;

interface Props {
    contents: SiteContentsData;
}

export default function SiteContentIndex({ contents }: Props) {
    const [activeTab, setActiveTab] = useState<'mission-vision' | 'about' | 'contact' | 'values' | 'stats'>('mission-vision');

    const { data, setData, put, processing, errors } = useForm<SiteContentForm>({
        about: {
            badge: contents.about?.badge || 'Dedicated Healthcare Partner',
            title: contents.about?.title || 'About HelixPharma',
            description: contents.about?.description || '',
        },
        mission: {
            title: contents.mission?.title || 'Our Mission',
            description: contents.mission?.description || '',
            points: contents.mission?.points || [
                '100% verified authentic medicines direct from licensed distributors',
                'Prescription accuracy and clinical verification for every order',
                'Accessible healthcare support regardless of geography or time',
            ],
        },
        vision: {
            title: contents.vision?.title || 'Our Vision',
            description: contents.vision?.description || '',
            points: contents.vision?.points || [
                'Seamless integration between digital orders and physical dispensing',
                'Advanced cold-chain storage logistics for specialized therapeutics',
                'Empowering patients with medication literacy and preventative health care',
            ],
        },
        contact: {
            hotline: contents.contact?.hotline || '+95 9 123 456 789',
            email: contents.contact?.email || 'support@helixpharma.com',
            address: contents.contact?.address || 'No. 124, Pyay Road, Kamayut Township, Yangon, Myanmar',
            operating_hours: contents.contact?.operating_hours || 'Monday – Sunday: 8:00 AM – 10:00 PM',
            emergency_hours: contents.contact?.emergency_hours || '24/7 Emergency Medicine Dispatch Available',
            emergency_notice: contents.contact?.emergency_notice || '',
        },
        stats: contents.stats || [
            { label: 'Prescriptions Dispensed', value: '50K+' },
            { label: 'Verified Patients', value: '15,000+' },
            { label: 'FDA Approved Items', value: '100%' },
            { label: 'Emergency Counter', value: '24/7' },
        ],
        values: contents.values || [
            { title: 'Uncompromising Authenticity', description: 'Zero tolerance for counterfeit medications. Batch tracing and sealed manufacturer packaging.' },
            { title: 'Licensed Pharmacists', description: 'Every dispensed item is verified by certified pharmacists for correct strength, dosage, and compatibility.' },
            { title: 'Cold-Chain Storage', description: 'Temperature-regulated storage and packaging to protect sensitive biologics, vaccines, and insulins.' },
            { title: 'Patient-Centric Care', description: 'Warm, attentive care. Clear dosage instructions in Burmese and English with refill reminders.' },
        ],
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/site-content', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Website content updated successfully!');
            },
            onError: () => {
                toast.error('Failed to update content. Please check input limits.');
            },
        });
    };

    // Helper to add a bullet point (max 4)
    const addMissionPoint = () => {
        if (data.mission.points.length >= 4) {
            toast.warning('Maximum 4 points allowed to prevent UI overflow.');
            return;
        }
        setData('mission', {
            ...data.mission,
            points: [...data.mission.points, ''],
        });
    };

    const removeMissionPoint = (index: number) => {
        if (data.mission.points.length <= 1) {
            toast.warning('At least 1 point is required.');
            return;
        }
        setData('mission', {
            ...data.mission,
            points: data.mission.points.filter((_, i) => i !== index),
        });
    };

    const addVisionPoint = () => {
        if (data.vision.points.length >= 4) {
            toast.warning('Maximum 4 points allowed to prevent UI overflow.');
            return;
        }
        setData('vision', {
            ...data.vision,
            points: [...data.vision.points, ''],
        });
    };

    const removeVisionPoint = (index: number) => {
        if (data.vision.points.length <= 1) {
            toast.warning('At least 1 point is required.');
            return;
        }
        setData('vision', {
            ...data.vision,
            points: data.vision.points.filter((_, i) => i !== index),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Website Content Management" />

            <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
                    <div>
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <Globe className="w-4 h-4" />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Website Content Management</h1>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Configure customer web portal content with strict row limits to prevent design breakages.
                        </p>
                    </div>

                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={processing}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-2 text-xs font-bold rounded-xl cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        <span>{processing ? 'Saving...' : 'Save All Changes'}</span>
                    </Button>
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border/80">
                    {[
                        { id: 'mission-vision', label: 'Mission & Vision', icon: Target },
                        { id: 'contact', label: 'Contact Session', icon: PhoneCall },
                        { id: 'about', label: 'About Us Overview', icon: Globe },
                        { id: 'values', label: 'Core Healthcare Values', icon: Award },
                        { id: 'stats', label: 'Milestone Stats', icon: Activity },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`px-4 py-2.5 rounded-t-xl text-xs font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                                    active
                                        ? 'border-primary text-primary bg-primary/10'
                                        : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Form Panels */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* TAB 1: Mission & Vision */}
                    {activeTab === 'mission-vision' && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Mission Card */}
                            <Card className="rounded-2xl border-border/80 shadow-xs">
                                <CardHeader className="bg-primary/5 pb-4 border-b border-border/60 rounded-t-2xl">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                            <Target className="w-4 h-4 text-primary" />
                                            <span>Our Mission</span>
                                        </CardTitle>
                                        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                                            Max 4 Bullet Points
                                        </span>
                                    </div>
                                    <CardDescription className="text-xs text-muted-foreground">
                                        Defines the core purpose shown on the customer storefront.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-5 space-y-4">
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Mission Title</Label>
                                        <Input
                                            value={data.mission.title}
                                            onChange={(e) => setData('mission', { ...data.mission, title: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={100}
                                        />
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Mission Description</Label>
                                        <Textarea
                                            rows={3}
                                            value={data.mission.description}
                                            onChange={(e) => setData('mission', { ...data.mission, description: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={500}
                                        />
                                    </div>

                                    <div className="space-y-2 pt-2 border-t border-border/60">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold text-foreground">
                                                Key Commitments ({data.mission.points.length}/4)
                                            </Label>
                                            {data.mission.points.length < 4 && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={addMissionPoint}
                                                    className="h-7 text-[11px] gap-1 text-primary border-primary/30 hover:bg-primary/10 rounded-lg cursor-pointer"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                    <span>Add Point</span>
                                                </Button>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            {data.mission.points.map((pt, idx) => (
                                                <div key={idx} className="flex items-center gap-2">
                                                    <span className="text-xs font-mono font-bold text-muted-foreground w-5">
                                                        {idx + 1}.
                                                    </span>
                                                    <Input
                                                        value={pt}
                                                        onChange={(e) => {
                                                            const updated = [...data.mission.points];
                                                            updated[idx] = e.target.value;
                                                            setData('mission', { ...data.mission, points: updated });
                                                        }}
                                                        placeholder="Enter commitment point..."
                                                        className="text-xs"
                                                        maxLength={160}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeMissionPoint(idx)}
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Vision Card */}
                            <Card className="rounded-2xl border-border/80 shadow-xs">
                                <CardHeader className="bg-cyan-500/5 pb-4 border-b border-border/60 rounded-t-2xl">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                            <Eye className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                                            <span>Our Vision</span>
                                        </CardTitle>
                                        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                                            Max 4 Bullet Points
                                        </span>
                                    </div>
                                    <CardDescription className="text-xs text-muted-foreground">
                                        Future roadmap &amp; goals for customer healthcare services.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-5 space-y-4">
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Vision Title</Label>
                                        <Input
                                            value={data.vision.title}
                                            onChange={(e) => setData('vision', { ...data.vision, title: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={100}
                                        />
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Vision Description</Label>
                                        <Textarea
                                            rows={3}
                                            value={data.vision.description}
                                            onChange={(e) => setData('vision', { ...data.vision, description: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={500}
                                        />
                                    </div>

                                    <div className="space-y-2 pt-2 border-t border-border/60">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold text-foreground">
                                                Vision Pillars ({data.vision.points.length}/4)
                                            </Label>
                                            {data.vision.points.length < 4 && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={addVisionPoint}
                                                    className="h-7 text-[11px] gap-1 text-cyan-600 dark:text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10 rounded-lg cursor-pointer"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                    <span>Add Point</span>
                                                </Button>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            {data.vision.points.map((pt, idx) => (
                                                <div key={idx} className="flex items-center gap-2">
                                                    <span className="text-xs font-mono font-bold text-muted-foreground w-5">
                                                        {idx + 1}.
                                                    </span>
                                                    <Input
                                                        value={pt}
                                                        onChange={(e) => {
                                                            const updated = [...data.vision.points];
                                                            updated[idx] = e.target.value;
                                                            setData('vision', { ...data.vision, points: updated });
                                                        }}
                                                        placeholder="Enter vision pillar..."
                                                        className="text-xs"
                                                        maxLength={160}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeVisionPoint(idx)}
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* TAB 2: Contact Session */}
                    {activeTab === 'contact' && (
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="bg-muted/40 pb-4 border-b border-border/60 rounded-t-2xl">
                                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                    <PhoneCall className="w-4 h-4 text-primary" />
                                    <span>Contact Session Data</span>
                                </CardTitle>
                                <CardDescription className="text-xs text-muted-foreground">
                                    Display hotline, clinical branch address, and operating hours across the customer app.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-6 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Hotline Phone Number *</Label>
                                        <Input
                                            value={data.contact.hotline}
                                            onChange={(e) => setData('contact', { ...data.contact, hotline: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={60}
                                            placeholder="+95 9 123 456 789"
                                        />
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Support Email Address *</Label>
                                        <Input
                                            type="email"
                                            value={data.contact.email}
                                            onChange={(e) => setData('contact', { ...data.contact, email: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={100}
                                            placeholder="support@helixpharma.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label className="text-xs font-semibold text-foreground">Flagship Pharmacy Address *</Label>
                                    <Input
                                        value={data.contact.address}
                                        onChange={(e) => setData('contact', { ...data.contact, address: e.target.value })}
                                        className="mt-1 text-xs"
                                        maxLength={255}
                                        placeholder="Street, Township, City..."
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Operating Hours *</Label>
                                        <Input
                                            value={data.contact.operating_hours}
                                            onChange={(e) => setData('contact', { ...data.contact, operating_hours: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={120}
                                            placeholder="Monday – Sunday: 8:00 AM – 10:00 PM"
                                        />
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground">Emergency Hours / Badge *</Label>
                                        <Input
                                            value={data.contact.emergency_hours}
                                            onChange={(e) => setData('contact', { ...data.contact, emergency_hours: e.target.value })}
                                            className="mt-1 text-xs"
                                            maxLength={120}
                                            placeholder="24/7 Emergency Medicine Dispatch Available"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label className="text-xs font-semibold text-foreground">Emergency Medical Notice *</Label>
                                    <Textarea
                                        rows={3}
                                        value={data.contact.emergency_notice}
                                        onChange={(e) => setData('contact', { ...data.contact, emergency_notice: e.target.value })}
                                        className="mt-1 text-xs"
                                        maxLength={500}
                                        placeholder="If you are experiencing a life-threatening medical emergency..."
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* TAB 3: About Us Overview */}
                    {activeTab === 'about' && (
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="bg-muted/40 pb-4 border-b border-border/60 rounded-t-2xl">
                                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-primary" />
                                    <span>About Us Overview</span>
                                </CardTitle>
                                <CardDescription className="text-xs text-muted-foreground">
                                    Brand introduction shown at the top of the About Us section.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-6 space-y-4">
                                <div>
                                    <Label className="text-xs font-semibold text-foreground">Header Pill Badge</Label>
                                    <Input
                                        value={data.about.badge}
                                        onChange={(e) => setData('about', { ...data.about, badge: e.target.value })}
                                        className="mt-1 text-xs"
                                        maxLength={60}
                                        placeholder="Dedicated Healthcare Partner"
                                    />
                                </div>

                                <div>
                                    <Label className="text-xs font-semibold text-foreground">Main Heading Title</Label>
                                    <Input
                                        value={data.about.title}
                                        onChange={(e) => setData('about', { ...data.about, title: e.target.value })}
                                        className="mt-1 text-xs"
                                        maxLength={100}
                                        placeholder="About HelixPharma"
                                    />
                                </div>

                                <div>
                                    <Label className="text-xs font-semibold text-foreground">Introductory Paragraph</Label>
                                    <Textarea
                                        rows={4}
                                        value={data.about.description}
                                        onChange={(e) => setData('about', { ...data.about, description: e.target.value })}
                                        className="mt-1 text-xs"
                                        maxLength={500}
                                        placeholder="Founded with a commitment to patient wellness..."
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* TAB 4: Core Values (Max 4 Cards) */}
                    {activeTab === 'values' && (
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="bg-muted/40 pb-4 border-b border-border/60 rounded-t-2xl">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                        <Award className="w-4 h-4 text-primary" />
                                        <span>Core Healthcare Values</span>
                                    </CardTitle>
                                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                        Fixed 4-Card Grid Limitation
                                    </span>
                                </div>
                                <CardDescription className="text-xs text-muted-foreground">
                                    Limited to 4 values to perfectly match the 4-column responsive grid without awkward wrapping.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {data.values.map((val, idx) => (
                                        <div key={idx} className="p-4 rounded-xl border border-border/70 bg-muted/30 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold font-mono text-primary">Pillar #{idx + 1}</span>
                                            </div>
                                            <div>
                                                <Label className="text-xs font-semibold text-foreground">Title</Label>
                                                <Input
                                                    value={val.title}
                                                    onChange={(e) => {
                                                        const updated = [...data.values];
                                                        updated[idx] = { ...updated[idx], title: e.target.value };
                                                        setData('values', updated);
                                                    }}
                                                    className="mt-1 text-xs"
                                                    maxLength={60}
                                                />
                                            </div>
                                            <div>
                                                <Label className="text-xs font-semibold text-foreground">Description</Label>
                                                <Textarea
                                                    rows={2}
                                                    value={val.description}
                                                    onChange={(e) => {
                                                        const updated = [...data.values];
                                                        updated[idx] = { ...updated[idx], description: e.target.value };
                                                        setData('values', updated);
                                                    }}
                                                    className="mt-1 text-xs"
                                                    maxLength={250}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* TAB 5: Milestone Stats (Max 4 Counters) */}
                    {activeTab === 'stats' && (
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="bg-muted/40 pb-4 border-b border-border/60 rounded-t-2xl">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                        <Activity className="w-4 h-4 text-primary" />
                                        <span>Milestone Statistics</span>
                                    </CardTitle>
                                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                        Fixed 4-Stat Grid Limitation
                                    </span>
                                </div>
                                <CardDescription className="text-xs text-muted-foreground">
                                    Limited to 4 key numbers to fit the dark metric banner.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {data.stats.map((st, idx) => (
                                        <div key={idx} className="p-4 rounded-xl border border-border/70 bg-muted/30 space-y-3">
                                            <span className="text-xs font-bold font-mono text-primary">Stat #{idx + 1}</span>
                                            <div>
                                                <Label className="text-xs font-semibold text-foreground">Metric Value</Label>
                                                <Input
                                                    value={st.value}
                                                    onChange={(e) => {
                                                        const updated = [...data.stats];
                                                        updated[idx] = { ...updated[idx], value: e.target.value };
                                                        setData('stats', updated);
                                                    }}
                                                    className="mt-1 text-xs font-mono font-bold"
                                                    maxLength={30}
                                                    placeholder="50K+"
                                                />
                                            </div>
                                            <div>
                                                <Label className="text-xs font-semibold text-foreground">Label / Caption</Label>
                                                <Input
                                                    value={st.label}
                                                    onChange={(e) => {
                                                        const updated = [...data.stats];
                                                        updated[idx] = { ...updated[idx], label: e.target.value };
                                                        setData('stats', updated);
                                                    }}
                                                    className="mt-1 text-xs"
                                                    maxLength={60}
                                                    placeholder="Prescriptions Dispensed"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Bottom Save Action */}
                    <div className="pt-4 flex items-center justify-end">
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-2 text-xs font-bold rounded-xl cursor-pointer"
                        >
                            <Save className="w-4 h-4" />
                            <span>{processing ? 'Saving Changes...' : 'Save All Changes'}</span>
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

