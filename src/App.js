import logo from './logo.svg';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import OrderDetails from './pages/OrderDetails';

function App() {
  return (
    <Router>
      <div> 
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/order" element={<OrderDetails />} />
          <Route path="*" element={<Navigate to="/order" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
