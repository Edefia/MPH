import GenericInfoPage from './GenericInfoPage';

export default function PrivacyPage() {
  return (
    <GenericInfoPage 
      title="Privacy Policy" 
      subtitle="How we protect and manage your data."
    >
      <h2>Privacy Policy</h2>
      <p>
        At Metro Kitchen, we respect your privacy and are committed to protecting your personal data. This privacy policy informs you about how we look after your personal data when you visit our website and tell you about your privacy rights.
      </p>
      <h3>Information We Collect</h3>
      <ul>
        <li><strong>Identity Data:</strong> First name, last name.</li>
        <li><strong>Contact Data:</strong> Delivery address, email address, and telephone numbers.</li>
        <li><strong>Transaction Data:</strong> Details about payments and other details of orders you have purchased from us.</li>
      </ul>
      <p>
        We do not store your credit card details. All online transactions are processed securely through our payment provider.
      </p>

      <h2>Data Security</h2>
      <p>
        We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way, altered, or disclosed.
      </p>
    </GenericInfoPage>
  );
}
