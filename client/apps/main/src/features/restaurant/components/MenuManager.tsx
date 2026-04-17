import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Box, Pen, Eye, EyeOff, Search, Star, Trash } from 'lucide-react';
import { useState } from 'react';
import AddMenuItemModal from './AddMenuItemModal';

export default function MenuManager() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const { data: menuData, isLoading } = useQuery({
    queryKey: ['admin-menu', search],
    queryFn: async () => {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await api.get(`/restaurant/menu${qs}`);
      return res.data.data.items;
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, type }: { id: string; type: 'availability' | 'featured' | 'popular' }) => {
      await api.patch(`/restaurant/menu/${id}/${type}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-menu'] });
    },
  });

  return (
    <div className="rest-card">
      <div className="rest-table-toolbar">
        <h2>Menu Items</h2>
        <div className="rest-toolbar-actions">
          <div className="rest-search-box">
            <Search className="w-4 h-4" />
            <input
              type="text"
              placeholder="Search menu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="rest-btn rest-btn--primary" onClick={() => setIsModalOpen(true)}>
            Add New Item
          </button>
        </div>
      </div>

      <div className="rest-table-wrapper">
        <table className="rest-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th className="text-right">Price</th>
              <th className="text-center">Status</th>
              <th className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} className="text-center py-8">
                  Loading menu items...
                </td>
              </tr>
            ) : menuData?.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8">
                  No menu items found.
                </td>
              </tr>
            ) : (
              menuData?.map((item: any) => (
                <tr key={item.id}>
                  <td>
                    <div className="rest-item-cell">
                      <div className="rest-item-image-wrap">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="rest-item-image" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-tertiary">
                            <Box className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="rest-item-info">
                        <div className="rest-item-title">{item.name}</div>
                        <div className="rest-item-sub">⏱ {item.preparationTime || 15} MINS</div>
                        <div className="flex gap-2 mt-1">
                          {item.isFeatured && <span className="rest-tag rest-tag--info !text-[9px]">Featured</span>}
                          {item.isPopular && <span className="rest-tag rest-tag--warning !text-[9px]">Chef's Choice</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="rest-tag rest-tag--gray">{item.category?.name}</span>
                  </td>
                  <td>
                    <div className="rest-price">GHS {item.price.toFixed(2)}</div>
                  </td>
                  <td>
                    <span className={`rest-tag ${item.isAvailable ? 'rest-tag--success' : 'rest-tag--danger'}`}>
                      {item.isAvailable ? 'Available' : 'Sold Out'}
                    </span>
                  </td>
                  <td>
                    <div className="rest-action-cell !justify-center">
                      <button
                        onClick={() => toggleStatusMutation.mutate({ id: item.id, type: 'availability' })}
                        className={`rest-icon-btn ${item.isAvailable ? 'rest-icon-btn--active' : ''}`}
                        title={item.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                      >
                        {item.isAvailable ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => toggleStatusMutation.mutate({ id: item.id, type: 'featured' })}
                        className="rest-icon-btn rest-icon-btn--yellow"
                        title="Toggle Featured"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button className="rest-icon-btn" title="Edit Item">
                        <Pen className="w-4 h-4" />
                      </button>
                      <button className="rest-icon-btn rest-icon-btn--red" title="Delete Item">
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddMenuItemModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
