import { Routes, Route } from 'react-router-dom';
import Home from '../pages/Home.jsx';
import Restaurants from '../pages/Restaurants.jsx';
import RestaurantDetails from '../pages/RestaurantDetails.jsx';
import Checkout from '../pages/Checkout.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Login from '../pages/Login.jsx';
import Signup from '../pages/Signup.jsx';
import ForgotPassword from '../pages/ForgotPassword.jsx';
import ResetPassword from '../pages/ResetPassword.jsx';
import Profile from '../pages/Profile.jsx';
import Orders from '../pages/Orders.jsx';
import { About, Contact } from '../pages/Static.jsx';
import { Blogs, BlogDetails } from '../pages/Blogs.jsx';
import AdminLogin from '../pages/admin/AdminLogin.jsx';
import AdminLayout, { RequireAdmin } from '../pages/admin/AdminLayout.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import AdminRestaurants from '../pages/admin/AdminRestaurants.jsx';
import AdminMenu from '../pages/admin/AdminMenu.jsx';
import AdminOrders from '../pages/admin/AdminOrders.jsx';
import AdminUsers from '../pages/admin/AdminUsers.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/restaurants" element={<Restaurants />} />
      <Route path="/restaurants/:id" element={<RestaurantDetails />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/ai-dashboard" element={<Dashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/blog" element={<Blogs />} />
      <Route path="/blog/:slug" element={<BlogDetails />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<AdminDashboard />} />
        <Route path="restaurants" element={<AdminRestaurants />} />
        <Route path="menu" element={<AdminMenu />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="users" element={<AdminUsers />} />
      </Route>
      <Route path="*" element={<div className="container empty">Page not found 😕</div>} />
    </Routes>
  );
}
