import { useRef, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Heart, MapPin, Truck } from 'lucide-react';
import type { ListingCard as ListingCardType } from '@/types';
import { cn } from '@/utils/cn';
import { formatDate, formatIDR } from '@/utils/format';
import { useFavoriteToggle } from '@/hooks/useFavorite';
import { useAuth } from '@/hooks/useAuth';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { Badge, Rating, SafeImage, Skeleton, UserAvatar } from './ui/misc';

export function ListingCard({ listing, className }: { listing: ListingCardType; className?: string }) {
  const reveal = useScrollReveal<HTMLElement>();
  const photo = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const destination = `/items/${listing.id}`;
  const preview = { listingId: listing.id, image: listing.image, title: listing.title };

  // Name only the clicked photo (the same listing can appear in several home sections).
  // Unsupported browsers, modifier clicks and reduced motion keep the normal Link behavior.
  const openListing = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !photo.current) return;
    event.preventDefault();
    const image = photo.current;
    document.querySelectorAll<HTMLElement>('[data-rentora-shared-photo]').forEach(element => {
      element.style.viewTransitionName = '';
      element.removeAttribute('data-rentora-shared-photo');
    });
    image.dataset.rentoraSharedPhoto = 'true';
    image.style.viewTransitionName = 'rentora-product-photo';
    if (reveal.current) reveal.current.removeAttribute('data-motion-hover');
    void navigate(destination, { state: { rentoraPreview: preview }, viewTransition: true });
    // The original element unmounts on successful navigation; also clear on aborted navigation.
    window.setTimeout(() => {
      image.style.viewTransitionName = '';
      image.removeAttribute('data-rentora-shared-photo');
    }, 1200);
  };
  const { toggle, pending } = useFavoriteToggle();
  const { user } = useAuth();
  const isOwn = user?.id === listing.owner.id;

  return (
    <article ref={reveal} data-motion-surface className={cn('listing-card group relative flex flex-col rounded-[24px] border border-line bg-white p-2 shadow-card', className)}>
      <Link to={destination} state={{ rentoraPreview: preview }} onClick={openListing} className="block overflow-hidden rounded-2xl bg-stone-100">
        <div ref={photo} className="relative aspect-[4/3] overflow-hidden rounded-2xl">
          <SafeImage src={listing.image} alt={listing.title} className="size-full transition-transform duration-500 group-hover:scale-[1.065]" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            {listing.availableToday ? (
              <Badge tone="green" className="bg-white/95 text-brand-800 shadow-sm"><span className="availability-dot size-1.5 rounded-full bg-brand-500" /> Available now</Badge>
            ) : (
              <Badge tone="dark">From {formatDate(listing.availableFrom!, 'd MMM')}</Badge>
            )}
          </div>
        </div>
      </Link>
      {!isOwn && (
        <button
          type="button"
          onClick={() => toggle(listing.id, listing.isFavorited)}
          disabled={pending}
          aria-label={listing.isFavorited ? 'Remove from favorites' : 'Save to favorites'}
          aria-pressed={listing.isFavorited}
          className="favorite-button absolute right-5 top-5 flex size-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition duration-200 hover:scale-110 hover:bg-white"
        >
          <Heart className={cn('size-[18px]', listing.isFavorited ? 'fill-red-500 text-red-500' : 'text-ink')} />
        </button>
      )}
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand-700">{listing.category.name}</p>
          <Rating value={listing.ratingAvg} count={listing.reviewCount} />
        </div>
        <Link to={destination} state={{ rentoraPreview: preview }} onClick={openListing} className="mt-1.5 line-clamp-2 text-[15px] font-bold leading-snug hover:text-brand-800">
          {listing.title}
        </Link>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{[listing.district, listing.city].filter(Boolean).join(', ')}</span>
          {listing.deliveryAvailable && (
            <span className="ml-1 inline-flex items-center gap-0.5 text-xs text-brand-700" title="Delivery available">
              <Truck className="size-3.5" />
            </span>
          )}
        </p>
        <div className="mt-4 flex flex-1 items-end justify-between gap-2 border-t border-line pt-3">
          <p>
            <span className="listing-price text-lg font-extrabold tracking-tight text-brand-800">{formatIDR(listing.dailyPrice)}</span>
            <span className="text-sm text-muted"> /day</span>
          </p>
          <Link to={`/users/${listing.owner.id}`} className="flex items-center gap-1.5 text-xs text-muted hover:text-ink" title={listing.owner.name}>
            <UserAvatar name={listing.owner.name} src={listing.owner.profileImage} className="size-6" />
            <span className="hidden max-w-20 truncate sm:inline">{listing.owner.name.split(' ')[0]}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="rounded-[24px] border border-line bg-white p-2">
      <Skeleton className="aspect-[4/3] rounded-2xl" />
      <Skeleton className="mt-3 h-3 w-1/3" />
      <Skeleton className="mt-2 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3 w-1/2" />
      <Skeleton className="mt-4 h-5 w-1/3" />
    </div>
  );
}

export function ListingGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', className)}>{children}</div>;
}
