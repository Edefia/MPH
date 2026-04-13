import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import BuyPage from './pages/BuyPage';
import ActivatePage from './pages/ActivatePage';
import SuccessPage from './pages/SuccessPage';
import ErrorPage from './pages/ErrorPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="captive-app">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/buy" element={<BuyPage />} />
          <Route path="/activate" element={<ActivatePage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/error" element={<ErrorPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
