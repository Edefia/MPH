import GenericInfoPage from './GenericInfoPage';
import { Smartphone } from 'lucide-react';

export default function AppPage() {
  return (
    <GenericInfoPage 
      title="Mobile App" 
      subtitle="Order faster, track live, and get exclusive discounts."
    >
      <div style={{ textAlign: 'center', padding: '4rem 0' }}>
        <Smartphone className="w-16 h-16" style={{ color: 'var(--gold)', margin: '0 auto 2rem' }} />
        <h2>In Development</h2>
        <p style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
          The official Metro Kitchen mobile app is currently under development for both iOS and Android. Soon you will be able to order your favorite meals with just a tap!
        </p>
        <p style={{ color: 'var(--gold)' }}>
          Sign up for our newsletter in the footer to be notified when we launch.
        </p>
      </div>
    </GenericInfoPage>
  );
}
