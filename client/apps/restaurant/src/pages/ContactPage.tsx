import GenericInfoPage from './GenericInfoPage';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';

export default function ContactPage() {
  return (
    <GenericInfoPage 
      title="Contact Us" 
      subtitle="We would love to hear from you."
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
        <div style={{ padding: '2rem', border: '1px solid rgba(220, 192, 115, 0.2)', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.02)' }}>
          <Phone className="w-8 h-8" style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
          <h3 style={{ marginTop: 0 }}>Phone Support</h3>
          <p>Reach out to our kitchen directly for order inquiries or reservations.</p>
          <a href="tel:+233242771588" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>+233 24 277 1588</a>
        </div>

        <div style={{ padding: '2rem', border: '1px solid rgba(220, 192, 115, 0.2)', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.02)' }}>
          <Mail className="w-8 h-8" style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
          <h3 style={{ marginTop: 0 }}>Email Us</h3>
          <p>For business inquiries, partnerships, and feedback.</p>
          <a href="mailto:info@metroplushostel.com" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>info@metroplushostel.com</a>
        </div>

        <div style={{ padding: '2rem', border: '1px solid rgba(220, 192, 115, 0.2)', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.02)' }}>
          <MapPin className="w-8 h-8" style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
          <h3 style={{ marginTop: 0 }}>Location</h3>
          <p>Visit us for a luxurious dine-in experience.</p>
          <p style={{ color: 'var(--gold)' }}>UCC Amamoma, Cape Coast, Ghana</p>
        </div>

        <div style={{ padding: '2rem', border: '1px solid rgba(220, 192, 115, 0.2)', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.02)' }}>
          <Clock className="w-8 h-8" style={{ color: 'var(--gold)', marginBottom: '1rem' }} />
          <h3 style={{ marginTop: 0 }}>Opening Hours</h3>
          <p>We are open every day to serve you.</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            <li style={{ padding: 0 }}><strong>Mon - Sat:</strong> 8:00 AM - 10:00 PM</li>
            <li style={{ padding: 0 }}><strong>Sun:</strong> 12:00 PM - 9:00 PM</li>
          </ul>
        </div>
      </div>
    </GenericInfoPage>
  );
}
