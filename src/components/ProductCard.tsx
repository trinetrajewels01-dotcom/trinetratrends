import React from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { formatINR } from '../utils/format';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const saved = wishlistIds.includes(product.id);
  const firstVariant = product.variants?.[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart({
      key: `${product.id}-${firstVariant?.id || 'base'}`,
      productId: product.id,
      title: product.title,
      sku: firstVariant?.sku || product.sku,
      price: firstVariant?.price ?? product.price,
      quantity: 1,
      image: product.images[0],
      variantLabel: firstVariant?.label,
      color: firstVariant?.color,
      size: firstVariant?.size,
    });
  };

  return (
    <article
      onClick={() => navigate({ name: 'product', id: product.id })}
      className="group cursor-pointer flex flex-col h-full bg-[#FAF9F6] transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-[#F2EFE9] border border-[#E5DFD3]/70">
        <SmartImage
          src={product.images[0]}
          alt={product.imageAlts?.[0] || product.title}
          fallbackTitle={product.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={saved ? 'Remove from saved' : 'Save item'}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-[#FAF9F6]/90 text-[#171513] hover:text-[#6E1D27] transition-colors cursor-pointer"
        >
          <Heart className="w-4 h-4" fill={saved ? '#6E1D27' : 'none'} stroke={saved ? '#6E1D27' : 'currentColor'} />
        </button>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={product.stock <= 0}
          className="absolute bottom-3 left-3 right-3 py-2 bg-[#171513]/92 text-[#FAF9F6] text-xs font-medium flex items-center justify-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 hover:bg-[#6E1D27] disabled:bg-[#968E83] cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{product.stock > 0 ? 'Quick Add to Bag' : 'Out of Stock'}</span>
        </button>
      </div>

      <div className="pt-3.5 flex flex-col flex-1">
        <p className="text-[11px] uppercase tracking-wider text-[#645D54] mb-1">
          {product.category}
          {product.stock > 0 && product.stock <= (product.reorderThreshold || 4) ? ' · Limited Run' : ''}
          {product.stock <= 0 ? ' · Sold Out' : ''}
        </p>

        <h3 className="font-display text-xl font-medium text-[#171513] leading-snug group-hover:text-[#6E1D27] transition-colors mb-2 line-clamp-2">
          {product.title}
        </h3>

        <div className="mt-auto flex items-baseline gap-2.5 tabular-nums">
          <span className="text-[15px] font-semibold text-[#171513]">{formatINR(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-[#968E83] line-through">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
};
