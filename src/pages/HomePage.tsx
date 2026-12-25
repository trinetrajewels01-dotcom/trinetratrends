import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Instagram } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_IMAGES } from '../data/seedCatalog';
import { ProductCard } from '../components/ProductCard';
import { resolveAssetUrl, SmartImage } from '../components/SmartImage';

export const HomePage: React.FC = () => {
  const { cms, products, navigate } = useStore();
  const slides = cms.heroSlides && cms.heroSlides.length > 0 ? cms.heroSlides : [
    {
      image: STORE_IMAGES.heroBridal,
      title: 'Trinetra Trends',
      subtitle: 'by Falguni Sharma · Bridal Heritage & Handcrafted Jewellery',
      ctaLabel: 'Explore Collection',
      ctaTarget: 'products',
    },
  ];

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const featuredProducts = products.slice(0, 6);
  const current = slides[activeSlide % slides.length];

  const handleCta = (target: string) => {
    if (!target || target === 'products') {
      navigate({ name: 'products' });
    } else {
      navigate({ name: 'products', category: target });
    }
  };

  return (
    <div className="bg-[#FAF9F6]">
      {/* 1. Rolling Full-Bleed Hero with Cursive Store Name Overlay */}
      <section
        className="relative w-full h-[76vh] min-h-[500px] max-h-[780px] overflow-hidden bg-[#171513]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-label="Featured showcase"
      >
        {slides.map((slide, idx) => (
          <div
            key={`${slide.image}-${idx}`}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              idx === activeSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={resolveAssetUrl(slide.image)}
              alt={slide.subtitle || slide.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${idx === activeSlide ? 'hero-zoom' : ''}`}
            />
          </div>
        ))}

        {/* Measured Contrast Scrim */}
        <div
          className="absolute inset-0 z-20 bg-gradient-to-t from-black/75 via-black/35 to-black/25"
          aria-hidden="true"
        />

        {/* Cursive Wordmark Overlay */}
        <div className="relative z-30 h-full max-w-7xl mx-auto px-6 sm:px-10 flex flex-col items-center justify-center text-center">
          <h1
            className="font-cursive text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] leading-[1.05] mb-3"
            style={{ fontSize: 'clamp(3.6rem, 9vw, 7.2rem)' }}
          >
            {current.title || 'Trinetra Trends'}
          </h1>
          <p className="text-[#F4EFE6] text-sm sm:text-base tracking-wide max-w-xl mb-8 drop-shadow">
            {current.subtitle}
          </p>

          <button
            type="button"
            onClick={() => handleCta(current.ctaTarget)}
            className="px-8 py-3.5 bg-[#FAF9F6] text-[#171513] text-sm font-medium hover:bg-[#6E1D27] hover:text-[#FAF9F6] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{current.ctaLabel || 'Explore Collection'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Slide Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="Previous slide"
              className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 items-center justify-center bg-black/30 text-white hover:bg-[#6E1D27] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
              aria-label="Next slide"
              className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 items-center justify-center bg-black/30 text-white hover:bg-[#6E1D27] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 transition-all duration-300 cursor-pointer ${
                    idx === activeSlide ? 'w-8 bg-[#FAF9F6]' : 'w-2 bg-[#FAF9F6]/45 hover:bg-[#FAF9F6]/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* 2. Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E5DFD3] mb-10">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">Signature Pieces</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#171513] leading-tight">
              Curated for Weddings &amp; Rituals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'products' })}
            className="text-sm font-medium text-[#6E1D27] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="border border-[#E5DFD3] bg-white px-6 py-16 sm:py-20 text-center">
            <p className="font-display text-3xl text-[#171513] mb-3">
              New Collection Launching Soon
            </p>
            <p className="text-sm text-[#645D54] max-w-md mx-auto mb-8 leading-relaxed">
              Our handcrafted bridal jewellery, wedding pooja thalis, and choodi gift packs are being curated. Reach out directly for bespoke orders.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ name: 'contact' })}
                className="px-6 py-3 bg-[#6E1D27] text-[#FAF9F6] text-sm font-medium hover:bg-[#58161E] transition-colors cursor-pointer"
              >
                Enquire Now
              </button>
              <a
                href={cms.instagramDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 border border-[#171513] text-[#171513] text-sm font-medium hover:bg-[#171513] hover:text-[#FAF9F6] transition-colors inline-flex items-center gap-2"
              >
                <Instagram className="w-4 h-4" />
                <span>DM {cms.instagramHandle}</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Story & Customised Wedding Thalis Split */}
      <section className="bg-[#F2EFE9] border-t border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="min-h-[380px] lg:min-h-[520px] relative overflow-hidden">
            <SmartImage
              src={STORE_IMAGES.heroThali}
              alt="Customised decorated wedding pooja thali by Falguni Sharma"
              className="w-full h-full object-cover"
              containerClassName="w-full h-full"
            />
          </div>
          <div className="p-8 sm:p-14 lg:p-20 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-3">
              Bespoke Craftsmanship
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#171513] leading-[1.15] mb-5 text-balance">
              Tailored Wedding Thalis &amp; Bridal Gift Packs
            </h2>
            <p className="text-[15px] text-[#645D54] leading-relaxed mb-8 max-w-lg">
              Every celebration deserves heirlooms crafted to match its colour palette and ceremony. From gota patti pooja thalis to velvet bridal choodi keepsake boxes, Falguni Sharma personalises each order directly with you.
            </p>

            <div className="grid grid-cols-3 gap-6 py-6 border-y border-[#E5DFD3] mb-8 text-[#171513]">
              <div>
                <p className="font-display text-2xl sm:text-3xl tabular-nums">4–7 days</p>
                <p className="text-xs text-[#645D54] mt-1">Custom dispatch</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl tabular-nums">₹{cms.shippingFreeThreshold}+</p>
                <p className="text-xs text-[#645D54] mt-1">Free shipping</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl tabular-nums">100%</p>
                <p className="text-xs text-[#645D54] mt-1">Hand-finished</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate({ name: 'products', category: 'Wedding Thalis' })}
                className="px-6 py-3 bg-[#6E1D27] text-[#FAF9F6] text-sm font-medium hover:bg-[#58161E] transition-colors cursor-pointer"
              >
                Explore Wedding Thalis
              </button>
              <a
                href={cms.instagramDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 border border-[#171513] text-[#171513] text-sm font-medium hover:bg-[#171513] hover:text-[#FAF9F6] transition-colors inline-flex items-center gap-2"
              >
                <Instagram className="w-4 h-4" />
                <span>Customise on DM</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
