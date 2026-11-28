// src/pages/Home.jsx
import { Link, useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();
  return (
    <div className="page-center">
      <div className="page-container tall">
        <h1 className="page-title">ParkingEase</h1>
        <p className="page-subtitle">Find and book parking across Delhi</p>

        <ul className="feature-list">
          <li>See live availability for every parking lot</li>
          <li>Book a slot in advance for your vehicle type</li>
          <li>Skip the search: your slot is held for you</li>
        </ul>

        <button className="btn-primary" onClick={() => navigate('/book')}>
          Book a parking spot
        </button>

        <div className="link-row">
          Parking staff? <Link to="/staff/login">Staff login</Link>
          <Link to="/admin/login">Admin login</Link>
        </div>
      </div>
    </div>
  );
}