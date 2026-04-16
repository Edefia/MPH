import { useState, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { X, Plus, Trash2, Upload, Box, DollarSign, Clock, ImageIcon, Type } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const menuItemSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  categoryId: z.string().min(1, 'Category is required'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be positive'),
  preparationTime: z.coerce.number().min(1).default(15),
  variants: z.array(z.object({
    name: z.string().min(1, 'Variant name is required'),
    price: z.coerce.number().min(0, 'Positive price required')
  })).optional().default([]),
  addons: z.array(z.object({
    name: z.string().min(1, 'Addon name is required'),
    price: z.coerce.number().min(0, 'Positive price required')
  })).optional().default([]),
  image: z.string().optional(),
  imagePublicId: z.string().optional(),
});

type FormData = z.infer<typeof menuItemSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddMenuItemModal({ isOpen, onClose }: Props) {
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: categories } = useQuery({
    queryKey: ['restaurant-categories'],
    queryFn: async () => {
      const res = await api.get('/restaurant/categories');
      return res.data.data.categories;
    },
    enabled: isOpen,
  });

  const { control, register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormData>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      variants: [],
      addons: [],
      preparationTime: 15,
    }
  });

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({ control, name: 'variants' });
  const { fields: addonFields, append: appendAddon, remove: removeAddon } = useFieldArray({ control, name: 'addons' });

  const watchImage = watch('image');

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      await api.post('/restaurant/menu', data);
    },
    onSuccess: () => {
      toast.success('Menu item created successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-menu'] });
      reset();
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create item');
    }
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await api.post('/restaurant/upload?folder=menu', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setValue('image', res.data.data.url);
      setValue('imagePublicId', res.data.data.publicId);
      toast.success('Image uploaded!');
    } catch (error) {
      toast.error('Image upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = (data: FormData) => {
    createMutation.mutate(data);
  };

  if (!isOpen) return null;

  return (
    <div className="rest-modal-backdrop" onClick={onClose} style={{ fontFamily: 'var(--font-sans)' }}>
      <div className="rest-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rest-modal__header" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="rest-modal__title" style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)' }}>Add Menu Item</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Create a rich, dynamic entry for your restaurant</p>
          </div>
          <button className="rest-modal__close" onClick={onClose} aria-label="Close modal">
            <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        <div className="rest-modal__body" style={{ padding: '1.5rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <form id="add-menu-form" onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Custom Photo Upload Area */}
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Item Image</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--border-light)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  background: 'var(--bg-tertiary)',
                  transition: 'var(--transition-normal)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '140px'
                }}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept="image/*" 
                  className="sr-only" 
                  onChange={handleImageUpload} 
                  disabled={isUploading} 
                />
                
                {isUploading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--gold)' }}>
                     <div className="animate-spin"><Upload size={24} /></div>
                     <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Uploading...</span>
                  </div>
                ) : watchImage ? (
                  <img src={watchImage} alt="Preview" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                    <div style={{ padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: '50%', boxShadow: 'var(--shadow-sm)' }}>
                      <ImageIcon size={24} color="var(--gold)" />
                    </div>
                    <span style={{ fontSize: '0.85rem' }}>Click to upload high-res image</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <Input
                label="Item Name"
                icon={<Type size={18} />}
                placeholder="e.g. Classic Burger"
                error={errors.name?.message}
                {...register('name')}
              />

              <div className="input-group">
                <label className="input-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Category</label>
                <div style={{ position: 'relative' }}>
                   <div style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', zIndex: 1 }}><Box size={18} /></div>
                   <select 
                      {...register('categoryId')} 
                      className={`input-field ${errors.categoryId ? 'input-error' : ''}`}
                      style={{ width: '100%', height: '42px', paddingLeft: '2.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                    >
                      <option value="">Select Category...</option>
                      {categories?.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                </div>
                {errors.categoryId && <span className="input-error-text" style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.25rem', display: 'block' }}>{errors.categoryId.message}</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <Input
                label="Base Price (GHS)"
                icon={<DollarSign size={18} />}
                type="number"
                step="0.01"
                placeholder="0.00"
                error={errors.price?.message}
                {...register('price')}
              />
              <Input
                label="Prep Time (Minutes)"
                icon={<Clock size={18} />}
                type="number"
                placeholder="15"
                error={errors.preparationTime?.message}
                {...register('preparationTime')}
              />
            </div>

            <div className="input-group">
              <label className="input-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Description</label>
              <textarea 
                {...register('description')} 
                rows={3} 
                className="input-field" 
                placeholder="Exquisite blend of local spices..."
                style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', padding: '0.75rem', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontFamily: 'inherit', resize: 'vertical' }}
              />
            </div>

            {/* Premium Variants Section */}
            <div style={{ background: 'var(--bg-tertiary)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>Variants <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(Sizes, Options)</span></span>
                <Button type="button" variant="outline" size="sm" icon={<Plus size={14} />} onClick={() => appendVariant({ name: '', price: 0 })}>
                  Add Variant
                </Button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {variantFields.map((field, index) => (
                  <div key={field.id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ flex: 2 }}>
                      <Input placeholder="e.g. Large" {...register(`variants.${index}.name`)} error={errors.variants?.[index]?.name?.message} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <Input type="number" step="0.01" placeholder="Price" {...register(`variants.${index}.price`)} error={errors.variants?.[index]?.price?.message} />
                    </div>
                    <button type="button" onClick={() => removeVariant(index)} style={{ padding: '0.6rem', color: 'var(--danger)', background: 'var(--danger-bg)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', height: '42px' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                {variantFields.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>No variants assigned. Items will use Base Price.</span>}
              </div>
            </div>

            {/* Premium Addons Section */}
            <div style={{ background: 'var(--bg-tertiary)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>Add-ons <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(Extras, Sides)</span></span>
                <Button type="button" variant="outline" size="sm" icon={<Plus size={14} />} onClick={() => appendAddon({ name: '', price: 0 })}>
                  Add Add-on
                </Button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {addonFields.map((field, index) => (
                  <div key={field.id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ flex: 2 }}>
                      <Input placeholder="e.g. Extra Cheese" {...register(`addons.${index}.name`)} error={errors.addons?.[index]?.name?.message} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <Input type="number" step="0.01" placeholder="Price" {...register(`addons.${index}.price`)} error={errors.addons?.[index]?.price?.message} />
                    </div>
                    <button type="button" onClick={() => removeAddon(index)} style={{ padding: '0.6rem', color: 'var(--danger)', background: 'var(--danger-bg)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', height: '42px' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                {addonFields.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>No add-ons assigned.</span>}
              </div>
            </div>

          </form>
        </div>

        <div className="rest-modal__footer" style={{ padding: '1.25rem 2rem', background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={createMutation.isPending}>Cancel</Button>
          <Button 
            type="submit" 
            form="add-menu-form" 
            variant="primary" 
            loading={createMutation.isPending}
          >
            Confirm & Save Item
          </Button>
        </div>
      </div>
    </div>
  );
}
