
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Wifi } from 'lucide-react';
import './index.css';

const CaptivePortalDash = () => {
  return (
    <div className="app-container glass">
      <div className="header">
        <Wifi size={32} color="var(--primary)" />
        <h1>Metro Plus Captive Portal</h1>
      </div>
      <p>Captive WiFi portal initialized. Ready for device authorization interface integration.</p>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CaptivePortalDash />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
