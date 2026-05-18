import GenericInfoPage from './GenericInfoPage';

export default function DeliveryInfoPage() {
  return (
    <GenericInfoPage 
      title="Delivery Information" 
      subtitle="Fast, fresh, and reliable delivery directly to your door."
    >
      <h2>Delivery Zones</h2>
      <p>
        Metro Kitchen currently offers fast delivery services exclusively within the UCC Amamoma area and surrounding hostels. We are working hard to expand our delivery zones to cover the entirety of Cape Coast.
      </p>

      <h2>Delivery Times</h2>
      <p>
        Our standard delivery time is <strong>15 - 30 minutes</strong> depending on your exact location and the complexity of your order. You can track your order live via the Track Order page once your payment is confirmed.
      </p>

      <h2>Delivery Fees</h2>
      <p>
        Delivery fees are totally free on all orders within the UCC. We are working hard to expand our delivery zones to cover the entirety of Cape Coast.
      </p>

      <h2>Handling & Care</h2>
      <ul>
        <li>All meals are packed in high-quality, heat-retaining luxury packaging.</li>
        <li>Our delivery riders are trained in food safety and hygiene protocols.</li>
        <li>Contactless delivery is available upon request in the order notes.</li>
      </ul>
    </GenericInfoPage>
  );
}
