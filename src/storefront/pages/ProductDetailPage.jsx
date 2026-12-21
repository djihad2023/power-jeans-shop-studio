import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from '@/lib/router-compat';
import {
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Store,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { formatDA, getDiscountPercent, getEffectivePrice } from '../../utils/format';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { addItem, openDrawer } = useCart();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await api.getProduct(idOrSlug);
        if (!active) return;
        setProduct(res.data);
        setRelated(res.related || []);
        setActiveImage(0);
        setSelectedSize(res.data.sizes?.[0] || '');
        setSelectedColor(res.data.colors?.[0] || '');
        setQuantity(1);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid animate-pulse gap-10 lg:grid-cols-12">
          <div className="aspect-[3/4] bg-stone-200 lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-4 w-32 bg-stone-200" />
            <div className="h-10 w-3/4 bg-stone-200" />
            <div className="h-8 w-40 bg-stone-200" />
            <div className="h-28 w-full bg-stone-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-obsidian">
          Product Not Found
        </h1>
        <p className="mt-2 text-sm text-stone-600">{error || 'This item may have been removed.'}</p>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-obsidian px-7 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : ['/images/power-logo.jpg'];
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = !isOutOfStock && product.stock <= (product.lowStockThreshold ?? 5);

  const handleAddToCart = (goToCheckout = false) => {
    if (isOutOfStock) return;
    if (product.sizes?.length > 0 && !selectedSize) {
      showToast('Please select a size first.', 'error');
      return;
    }
    const ok = addItem(product, quantity, selectedSize, selectedColor);
    if (ok) {
      showToast(`Added ${quantity} × "${product.name}" to your bag`);
      if (goToCheckout) {
        navigate('/checkout');
      } else {
        openDrawer();
      }
    }
  };

  return (
    <div className="page-enter bg-ivory">
      {/* Breadcrumb */}
      <div className="border-b border-stone-200 bg-alabaster/70">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 text-xs text-stone-500 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 hover:text-obsidian">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to="/shop" className="shrink-0 hover:text-obsidian">
            Shop
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="shrink-0 hover:text-obsidian"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium text-obsidian">{product.name}</span>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Gallery Column */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
              <img
                src={resolveAssetUrl(images[activeImage])}
                alt={product.name}
                className="h-full w-full object-cover object-center transition duration-500"
              />
              {discountPct > 0 && !isOutOfStock && (
                <span className="absolute left-4 top-4 bg-oxblood px-3 py-1.5 text-xs font-bold tracking-[0.14em] text-ivory uppercase">
                  Save {discountPct}%
                </span>
              )}
              {isOutOfStock && (
                <span className="absolute left-4 top-4 bg-obsidian px-3 py-1.5 text-xs font-bold tracking-[0.14em] text-ivory uppercase">
                  Out of Stock
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`aspect-[3/4] overflow-hidden border-2 transition ${
                      i === activeImage ? 'border-gold-500' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveAssetUrl(img)}
                      alt={`${product.name} thumbnail ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="flex flex-col lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/shop?category=${product.category?.slug || ''}`}
                className="text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase hover:underline"
              >
                {product.category?.name || 'Menswear'}
              </Link>
              {product.sku && (
                <span className="text-[11px] text-stone-400">REF: {product.sku}</span>
              )}
            </div>

            <h1 className="mt-2.5 font-display text-4xl font-bold leading-[1.04] tracking-[0.04em] text-obsidian uppercase sm:text-5xl">
              {product.name}
            </h1>

            {/* Pricing */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-bold tabular-nums text-obsidian sm:text-4xl">
                {formatDA(effectivePrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-lg text-stone-400 line-through tabular-nums">
                    {formatDA(product.price)}
                  </span>
                  <span className="bg-oxblood/10 px-2.5 py-0.5 text-xs font-bold text-oxblood">
                    −{formatDA(product.price - effectivePrice)}
                  </span>
                </>
              )}
            </div>

            {/* Stock indicator */}
            <div className="mt-4">
              {isOutOfStock ? (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-oxblood uppercase tracking-[0.1em]">
                  <AlertTriangle className="h-4 w-4" /> Currently sold out — check back soon
                </p>
              ) : isLowStock ? (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-gold-700 uppercase tracking-[0.1em]">
                  <AlertTriangle className="h-4 w-4" /> Low stock — only {product.stock} left in store
                </p>
              ) : (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-olive uppercase tracking-[0.1em]">
                  <CheckCircle2 className="h-4 w-4" /> In stock ({product.stock} available)
                </p>
              )}
            </div>

            {/* Description */}
            <p className="mt-6 border-t border-stone-200 pt-6 text-sm leading-relaxed text-stone-700 sm:text-[15px]">
              {product.description}
            </p>

            {/* Color Selector */}
            {product.colors?.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-bold tracking-[0.14em] text-obsidian uppercase">
                  Color: <span className="font-normal text-stone-600">{selectedColor}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`border px-4 py-2 text-xs font-semibold transition ${
                        selectedColor === color
                          ? 'border-obsidian bg-obsidian text-ivory'
                          : 'border-stone-300 bg-white text-stone-700 hover:border-obsidian'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes?.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold tracking-[0.14em] text-obsidian uppercase">
                    Select Size: <span className="font-normal text-stone-600">{selectedSize}</span>
                  </p>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[52px] border px-3.5 py-2.5 text-xs font-bold uppercase transition ${
                        selectedSize === size
                          ? 'border-obsidian bg-obsidian text-gold-300'
                          : 'border-stone-300 bg-white text-obsidian hover:border-obsidian'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="mt-7 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row">
                {/* Qty Stepper */}
                <div className="inline-flex h-12 items-center justify-between border border-stone-300 bg-white sm:w-36">
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-full w-11 items-center justify-center text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-bold tabular-nums text-obsidian">{quantity}</span>
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity >= product.stock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="flex h-full w-11 items-center justify-center text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Add to Bag */}
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleAddToCart(false)}
                  className="flex h-12 min-h-12 flex-1 items-center justify-center gap-2.5 bg-obsidian px-6 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600 disabled:cursor-not-allowed disabled:bg-stone-400"
                >
                  <ShoppingBag className="h-4 w-4 text-gold-300" />
                  {isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
                </button>
              </div>

              {!isOutOfStock && (
                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  className="flex h-12 w-full items-center justify-center gap-2 border border-gold-500 bg-gold-500 px-6 text-xs font-bold tracking-[0.16em] text-obsidian uppercase transition hover:bg-gold-400"
                >
                  Order Now · Cash On Delivery <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Fabric / Metadata & Boutique Promises */}
            <div className="mt-8 divide-y divide-stone-200 border-y border-stone-200 text-xs">
              {product.material && (
                <div className="flex items-center justify-between py-3.5">
                  <span className="font-semibold tracking-[0.12em] text-stone-500 uppercase">
                    Material
                  </span>
                  <span className="font-medium text-obsidian">{product.material}</span>
                </div>
              )}
              <div className="flex items-center gap-3 py-3.5 text-stone-700">
                <Truck className="h-4 w-4 shrink-0 text-gold-600" />
                <span>
                  Home delivery from <strong className="text-obsidian">{formatDA(settings.deliveryFeeHome)}</strong> or pickup point from{' '}
                  <strong className="text-obsidian">{formatDA(settings.deliveryFeeOffice)}</strong>. Free over{' '}
                  <strong className="text-obsidian">{formatDA(settings.freeDeliveryThreshold)}</strong>.
                </span>
              </div>
              <div className="flex items-center gap-3 py-3.5 text-stone-700">
                <ShieldCheck className="h-4 w-4 shrink-0 text-gold-600" />
                <span>Guest checkout — no account required. Pay cash on delivery.</span>
              </div>
              <div className="flex items-center gap-3 py-3.5 text-stone-700">
                <Store className="h-4 w-4 shrink-0 text-gold-600" />
                <span>Also available in-store at Centre Ville (BNA) & En Face Ooredoo, Jijel.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-stone-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold tracking-[0.05em] text-obsidian uppercase">
              You May Also Like
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
