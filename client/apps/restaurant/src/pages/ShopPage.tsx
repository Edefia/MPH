import GenericInfoPage from './GenericInfoPage';
import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ShopPage() {
  return (
    <GenericInfoPage 
      title="Metro Shop" 
      subtitle="Exclusive Metro Kitchen merchandise and local spices."
    >
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <ShoppingBag className="w-16 h-16" style={{ color: 'var(--gold)', margin: '0 auto 2rem' }} />
        <h2>Coming Soon</h2>
        <p style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
          We are currently curating a selection of premium, locally sourced spices, branded merchandise, and culinary tools. Our shop will launch soon!
        </p>
        <Link 
          to="/menu" 
          style={{ 
            display: 'inline-block', 
            padding: '1rem 2rem', 
            backgroundColor: 'var(--gold)', 
            color: 'var(--navy)', 
            fontWeight: 'bold', 
            borderRadius: '4px',
            textDecoration: 'none'
          }}
        >
          Return to Menu
        </Link>
      </div>
    </GenericInfoPage>
  );
}
