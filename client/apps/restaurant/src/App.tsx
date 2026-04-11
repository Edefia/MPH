
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import './index.css';

const PointOfSaleDash = () => {
  return (
    <div className="app-container glass">
      <div className="header">
        <UtensilsCrossed size={32} color="var(--primary)" />
        <h1>Metro Plus Restaurant POS</h1>
      </div>
      <p>Point of Sale environment initialized. Integrating with main server logic...</p>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PointOfSaleDash />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
