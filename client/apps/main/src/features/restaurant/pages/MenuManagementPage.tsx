import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Search, Plus, Eye, EyeOff, Star, Pen, Trash2, X, Upload, ImageIcon, Box, Filter } from 'lucide-react';
import '../RestaurantPages.css';

const menuItemSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  categoryId: z.string().min(1, 'Category is required'),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  preparationTime: z.coerce.number().min(1),
  variants: z.array(z.object({ name: z.string().min(1), price: z.coerce.number().min(0) })).default([]),
  addons: z.array(z.object({ name: z.string().min(1), price: z.coerce.number().min(0) })).default([]),
  image: z.string().optional(),
  imagePublicId: z.string().optional(),
});
type MenuFormData = z.infer<typeof menuItemSchema>;

export default function MenuManagementPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: categories } = useQuery({
    queryKey: ['restaurant-categories'],
    queryFn: async () => (await api.get('/restaurant/categories?all=true')).data.data.categories,
  });
  const { data: menuData, isLoading } = useQuery({
    queryKey: ['admin-menu', search, catFilter],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      if (catFilter) p.set('categoryId', catFilter);
      return (await api.get(`/restaurant/menu?${p}`)).data.data.items;
    },
  });

  const toggleMut = useMutation({
    mutationFn: async ({ id, type }: { id: string; type: string }) => { await api.patch(`/restaurant/menu/${id}/${type}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-menu'] }),
  });
  const deleteMut = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/restaurant/menu/${id}`); },
    onSuccess: () => { toast.success('Item deleted'); qc.invalidateQueries({ queryKey: ['admin-menu'] }); },
  });
  const saveMut = useMutation({
    mutationFn: async (data: MenuFormData) => {
      editItem ? await api.put(`/restaurant/menu/${editItem.id}`, data) : await api.post('/restaurant/menu', data);
    },
    onSuccess: () => { toast.success(editItem ? 'Updated' : 'Created'); qc.invalidateQueries({ queryKey: ['admin-menu'] }); closeModal(); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const { control, register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<MenuFormData>({
    resolver: zodResolver(menuItemSchema) as any,
    defaultValues: { variants: [], addons: [], preparationTime: 15 },
  });
  const { fields: vFields, append: addV, remove: rmV } = useFieldArray({ control, name: 'variants' });
  const { fields: aFields, append: addA, remove: rmA } = useFieldArray({ control, name: 'addons' });
  const img = watch('image');

  const openCreate = () => { setEditItem(null); reset({ variants: [], addons: [], preparationTime: 15 }); setModalOpen(true); };
  const openEdit = (item: any) => {
    setEditItem(item);
    reset({ name: item.name, categoryId: item.category?.id || '', description: item.description || '', price: item.price, preparationTime: item.preparationTime || 15, variants: item.variants || [], addons: item.addons || [], image: item.image || '', imagePublicId: item.imagePublicId || '' });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditItem(null); reset(); };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const fd = new FormData(); fd.append('image', file);
    try { const r = await api.post('/restaurant/upload?folder=menu', fd, { headers: { 'Content-Type': 'multipart/form-data' } }); setValue('image', r.data.data.url); setValue('imagePublicId', r.data.data.publicId); toast.success('Uploaded'); }
    catch { toast.error('Upload failed'); } finally { setUploading(false); }
  };

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Menu Management</h1>
          <p className="rp-page-subtitle">{menuData?.length ?? 0} items · {categories?.length ?? 0} categories</p>
        </div>
        <div className="rp-header-actions">
          <button className="rp-btn rp-btn--primary" onClick={openCreate}><Plus size={16} /> Add Item</button>
        </div>
      </div>

      <div className="rp-card">
        <div className="rp-toolbar">
          <div className="rp-search-box"><Search size={16} /><input type="text" placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="rp-toolbar-right">
            <div className="rp-select-wrap"><Filter size={14} /><select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rp-select"><option value="">All Categories</option>{categories?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          </div>
        </div>
        <div className="rp-table-wrap">
          <table className="rp-table">
            <thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Status</th><th className="rp-text-center">Actions</th></tr></thead>
            <tbody>
              {isLoading ? <tr><td colSpan={5} className="rp-text-center rp-py-8">Loading...</td></tr>
              : !menuData?.length ? <tr><td colSpan={5} className="rp-text-center rp-py-8">No items found.</td></tr>
              : menuData.map((item: any) => (
                <tr key={item.id}>
                  <td>
                    <div className="rp-item-cell">
                      <div className="rp-item-thumb">{item.image ? <img src={item.image} alt={item.name} /> : <Box size={16} />}</div>
                      <div className="rp-item-info">
                        <span className="rp-item-name">{item.name}</span>
                        <span className="rp-item-meta">⏱ {item.preparationTime || 15} mins</span>
                        <div className="rp-item-badges">
                          {item.isFeatured && <span className="rp-tag rp-tag--info">Featured</span>}
                          {item.isPopular && <span className="rp-tag rp-tag--warning">Popular</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span className="rp-tag rp-tag--neutral">{item.category?.name}</span></td>
                  <td><span className="rp-text-gold rp-text-bold">GHS {item.price?.toFixed(2)}</span></td>
                  <td><span className={`rp-tag ${item.isAvailable ? 'rp-tag--confirmed' : 'rp-tag--cancelled'}`}>{item.isAvailable ? 'Available' : 'Sold Out'}</span></td>
                  <td>
                    <div className="rp-action-group">
                      <button className="rp-icon-btn" onClick={() => toggleMut.mutate({ id: item.id, type: 'availability' })} title={item.isAvailable ? 'Unavailable' : 'Available'}>{item.isAvailable ? <Eye size={16} /> : <EyeOff size={16} />}</button>
                      <button className="rp-icon-btn rp-icon-btn--gold" onClick={() => toggleMut.mutate({ id: item.id, type: 'featured' })} title="Featured"><Star size={16} /></button>
                      <button className="rp-icon-btn" onClick={() => openEdit(item)} title="Edit"><Pen size={16} /></button>
                      <button className="rp-icon-btn rp-icon-btn--danger" onClick={() => { if (confirm(`Delete "${item.name}"?`)) deleteMut.mutate(item.id); }} title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="rp-modal-overlay" onClick={closeModal}>
          <div className="rp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rp-modal-header">
              <div><h2 className="rp-modal-title">{editItem ? 'Edit Item' : 'Add Item'}</h2></div>
              <button className="rp-icon-btn" onClick={closeModal}><X size={18} /></button>
            </div>
            <form id="menu-form" onSubmit={handleSubmit((d) => saveMut.mutate(d))} className="rp-modal-body">
              <div className="rp-form-group">
                <label className="rp-label">Image</label>
                <div className="rp-upload-area" onClick={() => fileRef.current?.click()}>
                  <input type="file" ref={fileRef} accept="image/*" className="sr-only" onChange={handleUpload} disabled={uploading} />
                  {uploading ? <div className="rp-upload-status"><Upload size={24} className="animate-spin" /><span>Uploading...</span></div>
                  : img ? <img src={img} alt="Preview" className="rp-upload-preview" />
                  : <div className="rp-upload-status"><ImageIcon size={24} /><span>Click to upload</span></div>}
                </div>
              </div>
              <div className="rp-form-row">
                <div className="rp-form-group"><label className="rp-label">Name</label><input {...register('name')} className="rp-input" placeholder="e.g. Classic Burger" />{errors.name && <span className="rp-error">{errors.name.message}</span>}</div>
                <div className="rp-form-group"><label className="rp-label">Category</label><select {...register('categoryId')} className="rp-input"><option value="">Select...</option>{categories?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{errors.categoryId && <span className="rp-error">{errors.categoryId.message}</span>}</div>
              </div>
              <div className="rp-form-row">
                <div className="rp-form-group"><label className="rp-label">Price (GHS)</label><input type="number" step="0.01" {...register('price')} className="rp-input" placeholder="0.00" /></div>
                <div className="rp-form-group"><label className="rp-label">Prep Time (min)</label><input type="number" {...register('preparationTime')} className="rp-input" placeholder="15" /></div>
              </div>
              <div className="rp-form-group"><label className="rp-label">Description</label><textarea {...register('description')} className="rp-input rp-textarea" rows={3} placeholder="Describe..." /></div>
              <div className="rp-dynamic-section">
                <div className="rp-dynamic-header"><span className="rp-label">Variants</span><button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => addV({ name: '', price: 0 })}><Plus size={14} /> Add</button></div>
                {vFields.map((f, i) => (<div key={f.id} className="rp-dynamic-row"><input {...register(`variants.${i}.name`)} className="rp-input" placeholder="e.g. Large" /><input type="number" step="0.01" {...register(`variants.${i}.price`)} className="rp-input rp-input--sm" placeholder="Price" /><button type="button" className="rp-icon-btn rp-icon-btn--danger" onClick={() => rmV(i)}><Trash2 size={16} /></button></div>))}
                {!vFields.length && <span className="rp-hint">No variants — uses base price.</span>}
              </div>
              <div className="rp-dynamic-section">
                <div className="rp-dynamic-header"><span className="rp-label">Add-ons</span><button type="button" className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => addA({ name: '', price: 0 })}><Plus size={14} /> Add</button></div>
                {aFields.map((f, i) => (<div key={f.id} className="rp-dynamic-row"><input {...register(`addons.${i}.name`)} className="rp-input" placeholder="e.g. Extra Cheese" /><input type="number" step="0.01" {...register(`addons.${i}.price`)} className="rp-input rp-input--sm" placeholder="Price" /><button type="button" className="rp-icon-btn rp-icon-btn--danger" onClick={() => rmA(i)}><Trash2 size={16} /></button></div>))}
                {!aFields.length && <span className="rp-hint">No add-ons.</span>}
              </div>
            </form>
            <div className="rp-modal-footer">
              <button type="button" className="rp-btn rp-btn--ghost" onClick={closeModal}>Cancel</button>
              <button type="submit" form="menu-form" className="rp-btn rp-btn--primary" disabled={saveMut.isPending}>{saveMut.isPending ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
