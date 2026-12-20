import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Loader2 } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useToast } from '../../context/ToastContext';

const INITIAL = {
  name: '',
  sku: '',
  description: '',
  price: '',
  salePrice: '',
  category: '',
  stock: '10',
  lowStockThreshold: '5',
  sizes: 'S, M, L, XL',
  colors: '',
  material: '',
  isFeatured: false,
  isOnSale: false,
  isNewArrival: true,
  isPopular: false,
  isActive: true,
};

export default function ProductFormModal({ open, product, categories, onClose, onSaved }) {
  const { showToast } = useToast();
  const isEditing = Boolean(product?._id);

  const [form, setForm] = useState(INITIAL);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNewFiles([]);
    setPreviews([]);

    if (product) {
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        description: product.description || '',
        price: product.price ?? '',
        salePrice: product.salePrice ?? '',
        category: product.category?._id || product.category || categories[0]?._id || '',
        stock: product.stock ?? 0,
        lowStockThreshold: product.lowStockThreshold ?? 5,
        sizes: (product.sizes || []).join(', '),
        colors: (product.colors || []).join(', '),
        material: product.material || '',
        isFeatured: Boolean(product.isFeatured),
        isOnSale: Boolean(product.isOnSale),
        isNewArrival: Boolean(product.isNewArrival),
        isPopular: Boolean(product.isPopular),
        isActive: product.isActive !== false,
      });
      setExistingImages(product.images || []);
    } else {
      setForm({ ...INITIAL, category: categories[0]?._id || '' });
      setExistingImages([]);
    }
  }, [open, product, categories]);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const combined = [...newFiles, ...files].slice(0, 8);
    setNewFiles(combined);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
  };

  const removeNewFile = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeExistingImg = (url) => {
    setExistingImages((prev) => prev.filter((img) => img !== url));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.description.trim() || form.price === '') {
      setError('Name, description, and price in DA are required.');
      return;
    }
    if (form.isOnSale && (!form.salePrice || Number(form.salePrice) >= Number(form.price))) {
      setError('Sale price must be greater than 0 and lower than the regular price.');
      return;
    }

    try {
      setSaving(true);
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        fd.append(k, String(v));
      });
      fd.append('existingImages', JSON.stringify(existingImages));
      newFiles.forEach((file) => fd.append('images', file));

      const res = isEditing
        ? await api.updateProduct(product._id, fd)
        : await api.createProduct(fd);

      showToast(isEditing ? 'Product updated successfully!' : 'Product added to store!');
      onSaved(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px]"
        aria-label="Close modal"
      />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? `Edit Product — ${product.name}` : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Burgundy Suede Zip Bomber"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">SKU (Optional)</label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="PJ-JKT-010"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Fabric feel, fit, styling notes..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Price (DA) *</label>
              <input
                type="number"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Stock Qty *</label>
              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Low Stock Alert</label>
              <input
                type="number"
                min="0"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Sizes (comma-separated)</label>
              <input
                type="text"
                value={form.sizes}
                onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                placeholder="S, M, L, XL"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Colors (comma-separated)</label>
              <input
                type="text"
                value={form.colors}
                onChange={(e) => setForm({ ...form, colors: e.target.value })}
                placeholder="Burgundy, Black"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Material</label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                placeholder="100% Cotton / Suede"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Toggles & Sale Price */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm">
              {[
                ['isActive', 'Active (Visible on store)'],
                ['isFeatured', 'Featured'],
                ['isNewArrival', 'New Arrival'],
                ['isPopular', 'Popular / Bestseller'],
                ['isOnSale', 'On Sale'],
              ].map(([key, label]) => (
                <label key={key} className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(form[key])}
                    onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                    className="h-4 w-4 rounded-sm accent-slate-900"
                  />
                  {label}
                </label>
              ))}
            </div>

            {form.isOnSale && (
              <div className="max-w-xs pt-1">
                <label className="block text-xs font-semibold text-rose-700">Sale Price (DA) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  placeholder="Must be lower than regular price"
                  className="mt-1 w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-rose-500 focus:outline-hidden"
                />
              </div>
            )}
          </div>

          {/* Multiple Image Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Product Images (up to 8 — JPG, PNG, WEBP)
            </label>

            <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-500">
              <Upload className="h-6 w-6 text-slate-500" />
              <span className="mt-2 text-xs font-semibold text-slate-700">
                Click to upload product images
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">Max 6 MB per image</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {(existingImages.length > 0 || previews.length > 0) && (
              <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
                {existingImages.map((url) => (
                  <div key={url} className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <img src={resolveAssetUrl(url)} alt="Existing" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImg(url)}
                      className="absolute right-1 top-1 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {previews.map((url, idx) => (
                  <div key={url} className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-amber-400 bg-slate-100">
                    <img src={url} alt="Upload preview" className="h-full w-full object-cover" />
                    <span className="absolute bottom-1 left-1 rounded-sm bg-amber-500 px-1.5 text-[9px] font-bold text-slate-950">
                      NEW
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      className="absolute right-1 top-1 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                      aria-label="Remove new image"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Action Footer inside form */}
          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
