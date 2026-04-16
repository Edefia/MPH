import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Box, Edit2, Eye, EyeOff, Search, Star, Trash2 } from 'lucide-react';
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
        <div style={{ display: 'flex', gap: '1rem' }}>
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
              <th style={{ textAlign: 'right' }}>Price</th>
              <th style={{ textAlign: 'center' }}>Status</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--rest-text-muted)' }}>
                  Loading menu items...
                </td>
              </tr>
            ) : menuData?.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--rest-text-muted)' }}>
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
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--rest-text-muted)' }}>
                            <Box className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="rest-item-info">
                        <div className="rest-item-title">{item.name}</div>
                        <div className="rest-item-sub">⏱ {item.preparationTime || 15} MINS</div>
                        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.1rem' }}>
                          {item.isFeatured && <span className="rest-tag rest-tag--info" style={{ fontSize: '0.6rem', padding: '0.1rem 0.5rem' }}>Featured</span>}
                          {item.isPopular && <span className="rest-tag rest-tag--warning" style={{ fontSize: '0.6rem', padding: '0.1rem 0.5rem' }}>Chef's Choice</span>}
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
                    <div className="rest-action-cell" style={{ justifyContent: 'center' }}>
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
                      <button className="rest-icon-btn">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button className="rest-icon-btn rest-icon-btn--red">
                        <Trash2 className="w-4 h-4" />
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
