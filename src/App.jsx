import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Fleet from "./pages/Fleet.jsx";
import FullFleet from "./pages/FullFleet.jsx";   
import Contact from "./pages/Contact.jsx";
import Quotes from "./pages/Quotes.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Admin from "./pages/Admin.jsx";
import Login from "./pages/Login.jsx";
import BookNow from "./pages/BookNow";
import CustomerSignup from "./pages/CustomerSignup";
import CustomerLogin from "./pages/CustomerLogin";
import CustomerProfile from "./pages/CustomerProfile";
import Chatbot from "./pages/Chatbot";

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/fleet" element={<Fleet />} />
        <Route path="/full-fleet" element={<FullFleet />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/quotes" element={<Quotes />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Login />} />
        <Route path="/book" element={<BookNow />} />
        <Route path="/customer-signup" element={<CustomerSignup />} />
        <Route path="/customer-login" element={<CustomerLogin />} />
        <Route path="/customer-profile" element={<CustomerProfile />} />
      </Routes>
      <Chatbot />
      <Footer />
    </>
  );
}
