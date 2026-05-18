import GenericInfoPage from './GenericInfoPage';

export default function LegalPage() {
  return (
    <GenericInfoPage 
      title="Legal & Privacy" 
      subtitle="Our commitment to your privacy and our terms of service."
    >
      <h2>Privacy Policy</h2>
      <p>
        At Metro Kitchen, we respect your privacy and are committed to protecting your personal data. This privacy policy informs you about how we look after your personal data when you visit our website and tell you about your privacy rights.
      </p>
      <h3>Information We Collect</h3>
      <ul>
        <li><strong>Identity Data:</strong> First name, last name, username or similar identifier.</li>
        <li><strong>Contact Data:</strong> Delivery address, email address, and telephone numbers.</li>
        <li><strong>Transaction Data:</strong> Details about payments and other details of orders you have purchased from us.</li>
      </ul>
      <p>
        We do not store your credit card details. All online transactions are processed securely through our payment provider.
      </p>

      <h2>Terms of Service</h2>
      <p>
        By placing an order through Metro Kitchen, you warrant that you are legally capable of entering into binding contracts. All orders are subject to availability and confirmation of the order price.
      </p>
      <h3>Delivery Policy</h3>
      <p>
        Delivery times are estimates and may be subject to change due to weather conditions or high demand. We strive to deliver your food hot and fresh within the specified timeframe.
      </p>
      <h3>Refunds and Cancellations</h3>
      <p>
        Orders cannot be cancelled once they have reached the "Preparing" stage. If there is an issue with your order, please contact our support team immediately.
      </p>
    </GenericInfoPage>
  );
}
