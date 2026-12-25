import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { ArrowDown, ArrowUp, Download, ImagePlus, Link2, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES, SEED_PRODUCTS, STORE_IMAGES } from '../../data/seedCatalog';
import { removeProduct, upsertProduct } from '../../firebase/storeService';
import type { Product, ProductStatus, ProductVariant } from '../../types/store';
import { downloadCsv, formatINR, slugify } from '../../utils/format';
import {
  compressImageFile,
  estimateDataUrlBytes,
  formatKb,
  isValidImageUrl,
  MAX_PRODUCT_IMAGES,
  MAX_TOTAL_IMAGE_BYTES,
} from '../../utils/imageUpload';
import { resolveAssetUrl } from '../../components/SmartImage';

interface Props {
  products: Product[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}

const IMAGE_PRESETS = [
  { label: 'Temple Beaded Set', url: STORE_IMAGES.templeBeadedSet },
  { label: 'Bridal Jewellery', url: STORE_IMAGES.heroBridal },
  { label: 'Wedding Thali', url: STORE_IMAGES.heroThali },
  { label: 'Choodi Pack', url: STORE_IMAGES.choodi },
  { label: 'Mangalsutra', url: STORE_IMAGES.mangalsutra },
  { label: 'Kundan Earrings', url: STORE_IMAGES.earrings },
  { label: 'Gold Bracelets', url: STORE_IMAGES.bracelets },
];

const EMPTY_FORM: Partial<Product> = {
  title: '',
  slug: '',
  sku: '',
  category: 'Jewellery',
  subcategory: '',
  collection: 'Shubh Vivah',
  price: 1499,
  compareAtPrice: 1999,
  status: 'active',
  stock: 10,
  reorderThreshold: 4,
  description: '',
  material: '',
  brand: 'Trinetra Trends by Falguni Sharma',
  vendor: 'Falguni Sharma Atelier',
  weight: '',
  dimensions: '',
  careInstructions: '',
  tags: [],
  images: [STORE_IMAGES.heroBridal],
  imageAlts: ['Trinetra Trends handcrafted product'],
  videoUrl: '',
  model3dLabel: '360° Atelier Preview',
  variants: [],
  metaTitle: '',
  metaDescription: '',
  featured: false,
};

export const AdminCatalogTab: React.FC<Props> = ({ products, reloadAll, showToast }) => {
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const openEditor = (p?: Product) => {
    setNewImageUrl('');
    setImageError('');
    setIsDragging(false);
    if (p) {
      setEditing({ ...p, images: [...(p.images || [])], imageAlts: [...(p.imageAlts || [])], variants: [...(p.variants || [])] });
      setTagsInput((p.tags || []).join(', '));
    } else {
      setEditing({ ...EMPTY_FORM, sku: `TT-${Math.floor(100 + Math.random() * 899)}` });
      setTagsInput('');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title?.trim() || !editing.category) return;
    setSaving(true);
    try {
      await upsertProduct(
        {
          ...editing,
          title: editing.title.trim(),
          slug: slugify(editing.slug || editing.title),
          price: Number(editing.price) || 0,
          compareAtPrice: editing.compareAtPrice ? Number(editing.compareAtPrice) : undefined,
          stock: Number(editing.stock) || 0,
          reorderThreshold: Number(editing.reorderThreshold ?? 4),
          category: editing.category,
          tags: tagsInput
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 20),
          images: editing.images && editing.images.length > 0 ? editing.images : [STORE_IMAGES.heroBridal],
        },
        editing.id,
      );
      await reloadAll();
      setEditing(null);
      showToast('Product saved to catalog.');
    } catch {
      showToast('Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPrice = async (p: Product, nextPrice: number) => {
    if (!Number.isFinite(nextPrice) || nextPrice < 0) return;
    await upsertProduct({ ...p, price: nextPrice }, p.id);
    await reloadAll();
    showToast(`Updated price for ${p.title}.`);
  };

  const handleStatusChange = async (p: Product, status: ProductStatus) => {
    await upsertProduct({ ...p, status }, p.id);
    await reloadAll();
    showToast(`${p.title} set to ${status}.`);
  };

  const handleDelete = async (id: string) => {
    await removeProduct(id);
    await reloadAll();
    showToast('Product deleted.');
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    if (!editing?.images) return;
    const target = idx + dir;
    if (target < 0 || target >= editing.images.length) return;
    const imgs = [...editing.images];
    [imgs[idx], imgs[target]] = [imgs[target], imgs[idx]];
    setEditing({ ...editing, images: imgs });
  };

  const setPrimaryImage = (idx: number) => {
    if (!editing?.images || idx === 0) return;
    const imgs = [...editing.images];
    const [picked] = imgs.splice(idx, 1);
    imgs.unshift(picked);
    setEditing({ ...editing, images: imgs });
  };

  const handleAddImageUrl = () => {
    if (!editing) return;
    const value = newImageUrl.trim();
    if (!value) return;
    if (!isValidImageUrl(value)) {
      setImageError('Please enter a valid image URL starting with https://, http://, or /.');
      return;
    }
    const current = editing.images || [];
    if (current.length >= MAX_PRODUCT_IMAGES) {
      setImageError(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product.`);
      return;
    }
    setImageError('');
    setEditing({ ...editing, images: [...current, value] });
    setNewImageUrl('');
    showToast('Image link added.');
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!editing) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setImageError('');
    setUploadingImages(true);
    try {
      const current = [...(editing.images || [])];
      let totalBytes = current.reduce((sum, img) => sum + (img.startsWith('data:') ? estimateDataUrlBytes(img) : 0), 0);
      let addedCount = 0;

      for (const file of files) {
        if (current.length >= MAX_PRODUCT_IMAGES) {
          setImageError(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product.`);
          break;
        }
        const { dataUrl, bytes } = await compressImageFile(file);
        if (totalBytes + bytes > MAX_TOTAL_IMAGE_BYTES) {
          setImageError('Uploaded images reached the product storage limit. Remove an existing photo or add an external image link instead.');
          break;
        }
        current.push(dataUrl);
        totalBytes += bytes;
        addedCount++;
      }

      if (addedCount > 0) {
        setEditing({ ...editing, images: current });
        showToast(`Uploaded ${addedCount} image${addedCount === 1 ? '' : 's'} from device.`);
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not upload image.');
    } finally {
      setUploadingImages(false);
    }
  };

  const addVariant = () => {
    if (!editing) return;
    const next: ProductVariant = {
      id: `v-${Date.now().toString(36)}`,
      label: 'Standard · Antique Gold',
      size: 'Free',
      color: 'Antique Gold',
      colorHex: '#9E7C43',
      sku: `${editing.sku || 'TT'}-${(editing.variants?.length || 0) + 1}`,
      price: Number(editing.price) || 0,
      stock: 5,
    };
    setEditing({ ...editing, variants: [...(editing.variants || []), next] });
  };

  const handleExportCsv = () => {
    downloadCsv(
      'trinetra-trends-catalog.csv',
      products.map((p) => ({
        title: p.title,
        sku: p.sku,
        category: p.category,
        collection: p.collection,
        price: p.price,
        stock: p.stock,
        status: p.status,
        description: p.description,
        tags: (p.tags || []).join('|'),
        image: p.images[0] || '',
      })),
    );
  };

  const handleDownloadTemplate = () => {
    downloadCsv('trinetra-import-template.csv', [
      {
        title: 'Meera Bridal Nath',
        sku: 'TT-NTH-099',
        category: 'Jewellery',
        collection: 'Shubh Vivah',
        price: 1299,
        stock: 10,
        status: 'draft',
        description: 'Handcrafted antique gold bridal nose ring with pearl chain.',
        tags: 'nath|bridal|kundan',
        image: STORE_IMAGES.heroBridal,
      },
    ]);
  };

  const handleImportCsv = (file: File) => {
    setCsvErrors([]);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const errors: string[] = [];
        let imported = 0;
        for (let i = 0; i < results.data.length; i++) {
          const row = results.data[i];
          const rowNum = i + 2;
          const title = (row.title || '').trim();
          const price = Number(row.price);
          const stock = Number(row.stock ?? 0);
          if (!title) {
            errors.push(`Row ${rowNum}: Missing required title.`);
            continue;
          }
          if (!Number.isFinite(price) || price < 0) {
            errors.push(`Row ${rowNum}: Invalid price "${row.price}".`);
            continue;
          }
          if (!Number.isFinite(stock) || stock < 0) {
            errors.push(`Row ${rowNum}: Invalid stock "${row.stock}".`);
            continue;
          }
          await upsertProduct({
            title,
            sku: row.sku?.trim() || `TT-CSV-${rowNum}`,
            category: row.category?.trim() || 'Jewellery',
            collection: row.collection?.trim() || 'Signature',
            price,
            stock,
            status: (['active', 'draft', 'pending_review', 'hidden'].includes(row.status) ? row.status : 'draft') as ProductStatus,
            description: row.description?.trim() || title,
            tags: (row.tags || '').split('|').map((t) => t.trim()).filter(Boolean),
            images: [row.image?.trim() || STORE_IMAGES.heroBridal],
          });
          imported++;
        }
        setCsvErrors(errors);
        await reloadAll();
        showToast(`Imported ${imported} product(s)${errors.length ? ` with ${errors.length} row error(s)` : ''}.`);
      },
    });
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [p.title, p.sku, p.category, p.status].join(' ').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, SKU, or category..."
          className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white w-64"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#171513] cursor-pointer"
          >
            CSV Template
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#171513] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#171513] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportCsv(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => openEditor()}
            className="px-4 py-2 text-xs font-medium bg-[#6E1D27] text-white hover:bg-[#58161E] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {!products.some((p) => p.id === 'prod-temple-ruby-beaded-set') && (
        <div className="p-4 bg-[#F2EFE9] border border-[#E5DFD3] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <img
              src={resolveAssetUrl(STORE_IMAGES.templeBeadedSet)}
              alt="Uploaded Emerald & Ruby Temple Beaded Necklace Set"
              className="w-11 h-11 object-cover border border-[#E5DFD3]"
            />
            <div>
              <p className="font-semibold text-[#171513]">New uploaded photo ready to publish</p>
              <p className="text-[#645D54]">Emerald &amp; Ruby Temple Beaded Necklace Set (TT-JWL-007)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const item = SEED_PRODUCTS.find((p) => p.id === 'prod-temple-ruby-beaded-set');
              if (!item) return;
              await upsertProduct(item, item.id);
              await reloadAll();
              showToast('Uploaded necklace set published to live catalog.');
            }}
            className="px-4 py-2 bg-[#171513] text-white font-medium hover:bg-[#6E1D27] cursor-pointer"
          >
            Publish to Live Catalog
          </button>
        </div>
      )}

      {csvErrors.length > 0 && (
        <div className="p-4 bg-white border border-[#6E1D27] text-xs text-[#6E1D27] space-y-1">
          <p className="font-semibold">CSV Row Validation Errors:</p>
          {csvErrors.map((err, i) => <p key={i}>{err}</p>)}
        </div>
      )}

      <div className="overflow-x-auto bg-white border border-[#E5DFD3]">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] text-[#645D54] uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4 font-semibold">Product</th>
              <th className="py-3 px-4 font-semibold">SKU</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold text-right">Price (₹)</th>
              <th className="py-3 px-4 font-semibold text-right">Stock</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD3]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF9F6]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <img src={resolveAssetUrl(p.images[0])} alt={p.title} className="w-10 h-10 object-cover bg-[#F2EFE9] shrink-0" />
                    <span className="font-medium text-[#171513] max-w-[200px] truncate">{p.title}</span>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-[#645D54]">{p.sku}</td>
                <td className="py-3 px-4 text-[#645D54]">{p.category}</td>
                <td className="py-3 px-4 text-right tabular-nums">
                  <input
                    type="number"
                    defaultValue={p.price}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val !== p.price) void handleQuickPrice(p, val);
                    }}
                    aria-label={`Price for ${p.title}`}
                    className="w-20 px-2 py-1 text-right border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </td>
                <td className={`py-3 px-4 text-right tabular-nums font-medium ${p.stock <= (p.reorderThreshold || 4) ? 'text-[#6E1D27]' : 'text-[#171513]'}`}>
                  {p.stock}
                </td>
                <td className="py-3 px-4">
                  <select
                    value={p.status}
                    onChange={(e) => void handleStatusChange(p, e.target.value as ProductStatus)}
                    className="px-2 py-1 border border-[#E5DFD3] bg-white text-[11px]"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => openEditor(p)}
                    className="text-[#171513] underline hover:text-[#6E1D27] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="text-[#968E83] hover:text-[#6E1D27] cursor-pointer inline-flex align-middle"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#645D54]">
                  No products found. Click "Add Product" or publish the starter catalog above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Full Product Editor Drawer/Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="fixed inset-0" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-2xl bg-[#FAF9F6] h-full overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl border-l border-[#E5DFD3]"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DFD3]">
              <h2 className="font-display text-3xl text-[#171513]">
                {editing.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-[#645D54] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Title *</label>
                <input
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Category *</label>
                <select
                  value={editing.category || 'Jewellery'}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Subcategory</label>
                <input
                  value={editing.subcategory || ''}
                  onChange={(e) => setEditing({ ...editing, subcategory: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Price (₹) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editing.price ?? 0}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Compare-at Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={editing.compareAtPrice ?? ''}
                  onChange={(e) => setEditing({ ...editing, compareAtPrice: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">SKU</label>
                <input
                  value={editing.sku || ''}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Listing Status</label>
                <select
                  value={editing.status || 'active'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as ProductStatus })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                >
                  <option value="active">Active (Live)</option>
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Initial Stock</label>
                <input
                  type="number"
                  min={0}
                  value={editing.stock ?? 0}
                  onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Low-Stock Threshold</label>
                <input
                  type="number"
                  min={0}
                  value={editing.reorderThreshold ?? 4}
                  onChange={(e) => setEditing({ ...editing, reorderThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Collection</label>
                <input
                  value={editing.collection || ''}
                  onChange={(e) => setEditing({ ...editing, collection: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Vendor / Artisan</label>
                <input
                  value={editing.vendor || ''}
                  onChange={(e) => setEditing({ ...editing, vendor: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Material</label>
                <input
                  value={editing.material || ''}
                  onChange={(e) => setEditing({ ...editing, material: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Tags (comma separated)</label>
                <input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="bridal, kundan, wedding"
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
            </div>

            {/* Media Management: Drag-and-Drop Upload + Image Link + Presets */}
            <div className="pt-4 border-t border-[#E5DFD3] space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold uppercase tracking-wider text-[#645D54]">Product Images</p>
                <span className="text-[11px] text-[#645D54] tabular-nums">
                  {(editing.images || []).length}/{MAX_PRODUCT_IMAGES} photos
                </span>
              </div>

              {/* Drag and Drop Device Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    void handleUploadFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => imageInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    imageInputRef.current?.click();
                  }
                }}
                className={`border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-[#6E1D27] bg-[#6E1D27]/5'
                    : 'border-[#D5CCB9] bg-white hover:border-[#6E1D27]/60'
                }`}
              >
                <ImagePlus className={`w-6 h-6 mx-auto mb-2 ${isDragging ? 'text-[#6E1D27]' : 'text-[#9E7C43]'}`} />
                <p className="font-medium text-[#171513]">
                  {uploadingImages
                    ? 'Optimizing & adding image...'
                    : isDragging
                    ? 'Drop image files here'
                    : 'Drag & drop product images here, or click to browse'}
                </p>
                <p className="text-[11px] text-[#645D54] mt-1">
                  JPG, PNG, or WebP from your phone or computer · Auto-optimized for fast loading
                </p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleUploadFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
              </div>

              {/* Add Image Link (URL) */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 font-medium text-[#171513]">
                  <Link2 className="w-3.5 h-3.5 text-[#9E7C43]" />
                  <span>Add Image by Link (URL)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => {
                      setNewImageUrl(e.target.value);
                      if (imageError) setImageError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="https://example.com/jewellery-photo.jpg"
                    className="flex-1 px-3 py-2 border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 py-2 bg-[#171513] text-white font-medium hover:bg-[#6E1D27] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Add Link
                  </button>
                </div>
                {newImageUrl.trim() && isValidImageUrl(newImageUrl) && (
                  <div className="flex items-center gap-3 p-2 bg-white border border-[#E5DFD3]">
                    <img
                      src={newImageUrl.trim()}
                      alt="Link preview"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-cover bg-[#F2EFE9] shrink-0"
                    />
                    <span className="text-[11px] text-[#645D54] truncate">
                      Live preview ready — click &ldquo;Add Link&rdquo; or press Enter to include
                    </span>
                  </div>
                )}
              </div>

              {imageError && (
                <p className="text-[11px] text-[#6E1D27] font-medium">{imageError}</p>
              )}

              {/* Studio Presets */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#645D54]">Or add from studio gallery:</p>
                <div className="flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const current = editing.images || [];
                        if (current.length >= MAX_PRODUCT_IMAGES) {
                          setImageError(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product.`);
                          return;
                        }
                        setEditing({ ...editing, images: [...current, preset.url] });
                      }}
                      className="px-2.5 py-1 border border-[#E5DFD3] bg-white hover:border-[#6E1D27] cursor-pointer"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Current Images List */}
              <div className="space-y-2">
                {(editing.images || []).map((img, idx) => {
                  const isUploaded = img.startsWith('data:');
                  const sizeLabel = isUploaded ? formatKb(estimateDataUrlBytes(img)) : 'Image link';
                  return (
                    <div
                      key={`${idx}-${img.length}-${img.slice(0, 24)}`}
                      className="flex items-center gap-3 border border-[#E5DFD3] bg-white p-2"
                    >
                      <img
                        src={resolveAssetUrl(img)}
                        alt={`Product photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 object-cover shrink-0 bg-[#F2EFE9]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-[#171513]">
                          {idx === 0 ? 'Main photo' : `Photo ${idx + 1}`}
                          <span className="text-[#968E83] font-normal"> · {isUploaded ? `Device upload (${sizeLabel})` : sizeLabel}</span>
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#645D54]">
                          {isUploaded ? 'Stored with product listing' : img}
                        </p>
                      </div>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => setPrimaryImage(idx)}
                          title="Set as main photo"
                          aria-label="Set as main photo"
                          className="p-1 text-[#9E7C43] hover:text-[#6E1D27] cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => moveImage(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move image up"
                        className="p-1 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(idx, 1)}
                        disabled={idx === (editing.images || []).length - 1}
                        aria-label="Move image down"
                        className="p-1 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...editing, images: (editing.images || []).filter((_, i) => i !== idx) })}
                        aria-label="Remove image"
                        className="p-1 text-[#6E1D27] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block font-medium mb-1">Optional Video URL (MP4)</label>
                <input
                  value={editing.videoUrl || ''}
                  onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
                />
              </div>
            </div>

            {/* Variants */}
            <div className="pt-4 border-t border-[#E5DFD3] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold uppercase tracking-wider text-[#645D54]">Size &amp; Colour Variants</p>
                <button type="button" onClick={addVariant} className="text-[#6E1D27] underline cursor-pointer">
                  + Add Variant
                </button>
              </div>
              {(editing.variants || []).map((v, idx) => (
                <div key={v.id} className="grid grid-cols-5 gap-2 items-center bg-white border border-[#E5DFD3] p-2">
                  <input
                    value={v.size}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...v, size: e.target.value, label: `${e.target.value} · ${v.color}` };
                      setEditing({ ...editing, variants: next });
                    }}
                    placeholder="Size"
                    className="px-2 py-1 border border-[#E5DFD3]"
                  />
                  <input
                    value={v.color}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...v, color: e.target.value, label: `${v.size} · ${e.target.value}` };
                      setEditing({ ...editing, variants: next });
                    }}
                    placeholder="Color"
                    className="px-2 py-1 border border-[#E5DFD3]"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...v, price: Number(e.target.value) };
                      setEditing({ ...editing, variants: next });
                    }}
                    placeholder="Price"
                    className="px-2 py-1 border border-[#E5DFD3] tabular-nums"
                  />
                  <input
                    type="number"
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...v, stock: Number(e.target.value) };
                      setEditing({ ...editing, variants: next });
                    }}
                    placeholder="Stock"
                    className="px-2 py-1 border border-[#E5DFD3] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, variants: (editing.variants || []).filter((_, i) => i !== idx) })}
                    className="text-[#6E1D27] justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* SEO */}
            <div className="pt-4 border-t border-[#E5DFD3] space-y-3 text-xs">
              <p className="font-semibold uppercase tracking-wider text-[#645D54]">SEO Metadata</p>
              <input
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="url-slug"
                className="w-full px-3 py-2 border border-[#E5DFD3] bg-white font-mono"
              />
              <input
                value={editing.metaTitle || ''}
                onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })}
                placeholder="Meta title"
                className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
              />
              <textarea
                rows={2}
                value={editing.metaDescription || ''}
                onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                placeholder="Meta description"
                className="w-full px-3 py-2 border border-[#E5DFD3] bg-white"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#E5DFD3]">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="accent-[#6E1D27]"
                />
                <span>Featured on homepage</span>
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs border border-[#E5DFD3] cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 text-xs font-medium bg-[#6E1D27] text-white hover:bg-[#58161E] cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
