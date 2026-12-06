import { Link } from 'react-router-dom';
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container foot-in">
        <div><div className="logo">🍽️ Foodie</div><p>Delicious food from your favourite restaurants, delivered fast.</p></div>
        <div><h4>Explore</h4><Link to="/restaurants">Restaurants</Link><Link to="/blog">Blog</Link><Link to="/ai-dashboard">AI Insights</Link></div>
        <div><h4>Company</h4><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link></div>
      </div>
      <div className="copy">© 2026 Foodie. Built with MERN.</div>
    </footer>
  );
}
