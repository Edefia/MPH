import GenericInfoPage from './GenericInfoPage';

export default function CareersPage() {
  return (
    <GenericInfoPage 
      title="Careers" 
      subtitle="Join the team redefining the culinary experience at UCC."
    >
      <h2>Work With Us</h2>
      <p>
        At Metro Kitchen, we are always on the lookout for passionate, driven, and talented individuals to join our growing family. Whether you are a master of traditional Ghanaian cuisine, a customer service star, or a logistics expert, there is a place for you here.
      </p>

      <h2>Current Openings</h2>
      <p>
        Currently, we are fully staffed. However, as we expand our operations, we will be looking to fill the following roles:
      </p>
      <ul>
        <li><strong>Line Cooks & Prep Chefs:</strong> Experience in local cuisine required.</li>
        <li><strong>Delivery Riders:</strong> Must have a valid license and excellent knowledge of the Amamoma area.</li>
        <li><strong>Customer Support Representatives:</strong> For handling order tracking and inquiries.</li>
      </ul>

      <h2>How to Apply</h2>
      <p>
        If you believe you have what it takes to elevate the Metro Kitchen experience, please send your CV and a brief cover letter to <strong>info@metroplushostel.com</strong>.
      </p>
    </GenericInfoPage>
  );
}
