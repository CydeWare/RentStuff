import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  HandCoins,
  MapPin,
  PackageCheck,
  ReceiptText,
  Search,
  ShieldCheck,
  Star,
  Truck,
  Undo2,
} from 'lucide-react';
import { listingApi } from '@/services/endpoints';
import { useCategories } from '@/hooks/useMeta';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { usePreferences } from '@/store/preferences';
import { CategoryIcon, LocationSelect } from '@/components/common';
import { ListingCard, ListingCardSkeleton, ListingGrid } from '@/components/ListingCard';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form-controls';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import type { ListingCard as ListingCardType } from '@/types';

function HeroSearch() {
  const navigate = useNavigate();
  const { city, setCity } = usePreferences();
  const { data: categories = [] } = useCategories();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (city) params.set('city', city);
        if (category) params.set('category', category);
        navigate(`/explore?${params.toString()}`);
      }}
      className="hero-search mt-7 grid gap-2 rounded-[22px] bg-white p-2.5 text-ink shadow-lift sm:grid-cols-[1fr_1fr_auto]"
    >
      <label className="relative flex items-center sm:col-span-3">
        <Search className="pointer-events-none absolute left-3.5 size-5 text-stone-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="What do you need?"
          aria-label="What do you need?"
          className="h-12 w-full rounded-xl pl-11 pr-3 text-[15px] focus:outline-none focus:ring-3 focus:ring-brand-100"
        />
      </label>
      <LocationSelect value={city} onChange={setCity} allLabel="Anywhere" className="h-12 border-0 bg-stone-50" />
      <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className="h-12 border-0 bg-stone-50">
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Button type="submit" size="lg" className="h-12">
        <Search /> Search
      </Button>
    </form>
  );
}

function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hero-orbit" />
      <div className="hero-photo hero-photo-main">
        <img src="/images/camera.jpg" alt="" fetchPriority="high" />
        <div className="hero-photo-label"><span>01 / CREATE</span><strong>Capture more.</strong></div>
      </div>
      <div className="hero-photo hero-photo-camp">
        <img src="/images/camp.jpg" alt="" />
        <div className="hero-photo-label"><span>02 / EXPLORE</span><strong>Go somewhere new.</strong></div>
      </div>
      <div className="hero-photo hero-photo-speaker">
        <img src="/images/speaker.jpg" alt="" />
        <div className="hero-photo-label"><span>03 / PLAY</span><strong>Make memories.</strong></div>
      </div>
      <div className="hero-sticker">
        <Sparkles className="size-5" />
        <span>More experiences.<br /><strong>Less stuff.</strong></span>
      </div>
      <div className="hero-caption"><span className="size-2 rounded-full bg-lime-300" /> A little more access. A lot more possibility.</div>
    </div>
  );
}

function Section({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  const reveal = useScrollReveal<HTMLElement>();
  return (
    <section ref={reveal} className="motion-section container-page mt-14 sm:mt-20">
      <div className="motion-heading mb-7 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[1.65rem] font-extrabold tracking-[-0.035em] sm:text-[2rem]">{title}</h2>
          {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function ListingRow({ items, loading }: { items?: ListingCardType[]; loading: boolean }) {
  if (loading) {
    return (
      <ListingGrid>
        {Array.from({ length: 4 }).map((_, i) => (
          <ListingCardSkeleton key={i} />
        ))}
      </ListingGrid>
    );
  }
  if (!items?.length) return <EmptyState icon={Search} title="No items to show yet" description="Explore the marketplace or check back for new listings." action={<Button variant="outline" asChild><Link to="/explore">Explore items <ArrowRight /></Link></Button>} />;
  return (
    <ListingGrid>
      {items.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </ListingGrid>
  );
}

const STEPS = [
  { icon: Search, title: 'Find an item', text: 'Browse items listed by people near you.' },
  { icon: CalendarDays, title: 'Choose your dates', text: 'See availability and the full price before you ask.' },
  { icon: ReceiptText, title: 'Request a booking', text: 'The owner reviews your request and accepts it.' },
  { icon: Truck, title: 'Pick up or get delivery', text: 'Meet the owner nearby, or have it delivered.' },
  { icon: Undo2, title: 'Return the item', text: 'Return on time and get your deposit back.' },
];

const TRUST = [
  { icon: BadgeCheck, title: 'Verified profiles', text: 'Every member registers with a phone number. Contact details are shared only after a booking is accepted.' },
  { icon: Star, title: 'Reviews and ratings', text: 'Only renters who completed a rental can leave a review, so ratings reflect real experiences.' },
  { icon: ReceiptText, title: 'Transparent prices', text: 'Rental fees, delivery and the refundable deposit are shown separately before you request.' },
  { icon: ShieldCheck, title: 'Secure booking', text: 'Dates are reserved only when the owner accepts, and double bookings are prevented automatically.' },
];

export function HomePage() {
  const stepsReveal = useScrollReveal<HTMLElement>();
  const ownerReveal = useScrollReveal<HTMLElement>();
  const { city } = usePreferences();
  const { data: categories, isLoading: catsLoading } = useCategories();
  // City or province chosen in the location selector (persisted); empty = everywhere.
  const nearCity = city || undefined;

  const near = useQuery({ queryKey: ['listings', 'featured', 'popular', nearCity], queryFn: () => listingApi.featured('popular', nearCity, 8) });
  const recent = useQuery({ queryKey: ['listings', 'featured', 'recent'], queryFn: () => listingApi.featured('recent', undefined, 4) });
  const recommended = useQuery({ queryKey: ['listings', 'featured', 'recommended'], queryFn: () => listingApi.featured('recommended', undefined, 4) });

  const nearItems = near.data?.items;
  const showFallback = nearCity && nearItems && nearItems.length === 0;
  const fallback = useQuery({
    queryKey: ['listings', 'featured', 'popular', undefined],
    queryFn: () => listingApi.featured('popular', undefined, 8),
    enabled: Boolean(showFallback),
  });

  return (
    <div>
      {/* Hero */}
      <section className="container-page pt-4 sm:pt-7">
        <div className="hero-panel grid items-center gap-8 rounded-[28px] px-5 py-9 sm:rounded-[36px] sm:px-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:px-12 lg:py-12">
          <div className="hero-copy">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
              <MapPin className="size-3.5" /> Now in Jakarta & Jabodetabek
            </p>
            <h1 className="mt-6 max-w-xl text-[2.65rem] font-extrabold leading-[1.02] tracking-[-0.06em] sm:text-6xl xl:text-[4.15rem]">
              Live more.
              <br />
              <span className="hero-emphasis text-lime-300">Own less.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
              Rent cameras, camping gear, tools and more from people nearby. Make room for new experiences — and extra income.
            </p>
            <HeroSearch />
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/80 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-lime-300" /> Clear prices in Rupiah
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-lime-300" /> Refundable deposits
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-lime-300" /> Pickup or delivery
              </span>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Categories */}
      <Section title="What are you looking for?" subtitle="Discover something for every kind of plan." action={<Link to="/explore" className="hidden items-center gap-1 text-sm font-bold text-brand-700 hover:underline sm:flex">All categories <ArrowUpRight className="size-4" /></Link>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {catsLoading
            ? Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-32" />)
            : categories?.map((c, i) => (
                <Link
                  key={c.id}
                  to={`/explore?category=${c.slug}`}
                  className="category-tile group relative flex min-h-36 flex-col items-start rounded-[22px] border border-line bg-white p-4 shadow-card" style={{ "--tile-delay": `${i * 45}ms` } as React.CSSProperties}
                >
                  <span className="category-symbol flex size-12 items-center justify-center rounded-2xl">
                    <CategoryIcon name={c.icon} className="size-6" />
                  </span>
                  <ArrowUpRight className="absolute right-3 top-4 size-4 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-700" />
                  <span className="mt-4 font-bold leading-tight">{c.name}</span>
                  <span className="mt-0.5 text-xs text-muted">{c.listingCount} items</span>
                </Link>
              ))}
        </div>
      </Section>

      <Section
        title={nearCity ? `Popular near ${nearCity}` : 'Popular items near you'}
        subtitle={showFallback ? `No items in ${nearCity} yet — here are popular items across the region.` : 'Most-booked items from owners in your area.'}
        action={
          <Button variant="outline" asChild className="hidden sm:inline-flex">
            <Link to={`/explore${city ? `?city=${encodeURIComponent(city)}` : ''}`}>
              View all <ArrowRight />
            </Link>
          </Button>
        }
      >
        <ListingRow items={showFallback ? fallback.data?.items : nearItems} loading={near.isLoading || (Boolean(showFallback) && fallback.isLoading)} />
      </Section>

      {/* How it works */}
      <section ref={stepsReveal} className="motion-section container-page mt-24">
        <div className="rounded-[32px] border border-line bg-brand-50/70 px-6 py-12 sm:px-10">
          <h2 className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">How renting works</h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-muted">From search to return in five simple steps.</p>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="motion-step relative text-center" style={{ "--motion-delay": `${i * 90}ms` } as React.CSSProperties}>
                <span className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-brand-100 bg-white text-brand-700 shadow-card">
                  <s.icon className="size-6" />
                </span>
                <span className="mt-4 block text-xs font-bold text-brand-700">STEP {i + 1}</span>
                <h3 className="mt-1 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Section title="Recently added" subtitle="Fresh listings from the community.">
        <ListingRow items={recent.data?.items} loading={recent.isLoading} />
      </Section>

      <Section title="Recommended for you" subtitle="Top-rated items with great reviews.">
        <ListingRow items={recommended.data?.items} loading={recommended.isLoading} />
      </Section>

      {/* Become an owner */}
      <section ref={ownerReveal} className="motion-owner motion-section container-page mt-24">
        <div className="grid overflow-hidden rounded-[32px] bg-brand-900 text-white lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/10">
              <HandCoins className="size-6" />
            </span>
            <h2 className="mt-6 text-3xl font-extrabold tracking-tight">Turn unused items into extra income</h2>
            <p className="mt-3 max-w-md text-brand-100">
              That camera in the drawer or the tent in the storeroom could pay for itself. List it for free, set your own price and deposit, and
              approve every request yourself.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              {['Free to list — no subscription', 'You choose who rents and when', 'Security deposit protects your item'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <PackageCheck className="size-4 text-accent-400" /> {t}
                </li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-8 bg-white text-brand-800 hover:bg-brand-50">
              <Link to="/listings/new">
                Start listing <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="owner-photo relative hidden min-h-80 overflow-hidden lg:block">
            <img src="/images/tools.jpg" alt="A cordless drill ready to rent" className="absolute inset-0 size-full object-cover" />
            <div className="owner-earnings absolute bottom-8 left-8 rounded-2xl bg-white px-5 py-4 text-ink shadow-lift">
              <p className="text-xs text-muted">Example: drill rented 4 days a month</p>
              <p className="text-2xl font-extrabold">Rp160.000</p>
              <p className="text-xs text-muted">extra income every month</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust and safety */}
      <Section title="Built on trust" subtitle="Renting from strangers should feel safe. Here's how we help.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t, i) => (
            <div key={t.title} style={{ "--motion-delay": `${i * 75}ms` } as React.CSSProperties} className="motion-trust rounded-[24px] border border-line bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <t.icon className="size-7 text-brand-700" />
              <h3 className="mt-4 font-bold">{t.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.text}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
