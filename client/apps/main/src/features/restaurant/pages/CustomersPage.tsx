import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Users, Search, Phone, Mail, ShoppingBag } from 'lucide-react';
import '../RestaurantPages.css';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['restaurant-customers', search, page],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      p.set('page', String(page));
      p.set('limit', '20');
      return (await api.get(`/restaurant/admin/customers?${p}`)).data;
    },
  });

  const customers = data?.data?.customers || [];
  const meta = data?.meta;

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Customers</h1>
          <p className="rp-page-subtitle">Track customer activity and order history</p>
        </div>
      </div>

      <div className="rp-card">
        <div className="rp-toolbar">
          <div className="rp-search-box">
            <Search size={16} />
            <input type="text" placeholder="Search by name or phone..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div className="rp-table-wrap">
          <table className="rp-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Last Order</th>
                <th>First Order</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="rp-text-center rp-py-8">Loading customers...</td></tr>
              ) : !customers.length ? (
                <tr><td colSpan={6} className="rp-text-center rp-py-8">No customers found.</td></tr>
              ) : customers.map((c: any) => (
                <tr key={c._id}>
                  <td>
                    <div className="rp-customer-cell">
                      <div className="rp-customer-avatar"><Users size={16} /></div>
                      <div>
                        <span className="rp-item-name">{c.name || 'Unknown'}</span>
                        {c.email && <div className="rp-item-meta"><Mail size={12} /> {c.email}</div>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="rp-item-meta"><Phone size={12} /> {c.phone || '—'}</div>
                  </td>
                  <td>
                    <div className="rp-customer-stat">
                      <ShoppingBag size={14} />
                      <span>{c.totalOrders}</span>
                    </div>
                  </td>
                  <td><span className="rp-text-gold rp-text-bold">GHS {c.totalSpent?.toFixed(2)}</span></td>
                  <td><span className="rp-item-meta">{c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span></td>
                  <td><span className="rp-item-meta">{c.firstOrderDate ? new Date(c.firstOrderDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="rp-pagination">
            <button className="rp-btn rp-btn--ghost rp-btn--sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="rp-pagination-info">Page {meta.page} of {meta.totalPages}</span>
            <button className="rp-btn rp-btn--ghost rp-btn--sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
