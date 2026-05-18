import GenericInfoPage from './GenericInfoPage';

export default function SustainabilityPage() {
  return (
    <GenericInfoPage 
      title="Sustainability" 
      subtitle="Our commitment to the environment and our community."
    >
      <h2>Eco-Friendly Packaging</h2>
      <p>
        At Metro Kitchen, we recognize the environmental impact of food delivery. We are actively transitioning to 100% biodegradable and recyclable packaging materials to reduce our carbon footprint in the Amamoma and UCC communities.
      </p>

      <h2>Locally Sourced Ingredients</h2>
      <p>
        We believe in supporting the local economy. Over 80% of our fresh produce, meats, and spices are sourced directly from local farmers and markets in the Central Region. This not only ensures maximum freshness but also minimizes transportation emissions.
      </p>

      <h2>Waste Reduction</h2>
      <ul>
        <li>Strict portion control to minimize food waste.</li>
        <li>Composting organic kitchen waste.</li>
        <li>Recycling cooking oils through certified local partners.</li>
      </ul>
    </GenericInfoPage>
  );
}
