import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./customer-signup.css";

export default function CustomerSignup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
  });

  const [status, setStatus] = useState({ state: "idle", msg: "" });

  function updateField(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (status.state !== "idle") setStatus({ state: "idle", msg: "" });
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.fullName.trim() || !form.email.trim() || !form.password.trim()) {
      setStatus({ state: "error", msg: "Please fill in all required fields." });
      return;
    }

    localStorage.setItem("customerAccount", JSON.stringify(form));
    localStorage.setItem("customerLoggedIn", "true");

    setStatus({ state: "success", msg: "Account created successfully." });

    setTimeout(() => {
      navigate("/customer-profile");
    }, 700);
  }

  return (
    <main className="customerAuth">
      <section className="customerAuth__hero">
        <div className="container">
          <h1 className="customerAuth__title">Create Your Account</h1>
          <p className="customerAuth__lead">
            Sign up to manage bookings, save your details, and access your customer profile.
          </p>
        </div>
      </section>

      <section className="customerAuth__wrap">
  <div className="container customerAuth__grid">
    <article className="card customerAuth__card">

      <header className="customerAuth__cardhead">
        <h2>Customer Sign Up</h2>
        <p>Set up your account to continue with private flight booking.</p>
      </header>

      <form onSubmit={handleSubmit} className="customerAuth__form">

        <div className="form__row">
          <div className="form__group">
            <label htmlFor="fullName">Full Name *</label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              value={form.fullName}
              onChange={updateField}
              placeholder="Enter Name"
            />
          </div>

          <div className="form__group">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              name="phone"
              type="text"
              value={form.phone}
              onChange={updateField}
              placeholder="+1 (123) 456-7890"
            />
          </div>
        </div>

        <div className="form__group">
          <label htmlFor="email">Email *</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            placeholder="example@email.com"
          />
        </div>

        <div className="form__group">
          <label htmlFor="password">Password *</label>
          <input
            id="password"
            name="password"
            type="password"
            value={form.password}
            onChange={updateField}
            placeholder="Create a password"
          />
        </div>

        <button type="submit" className="btn btn--gold">
          Create Account
        </button>

      </form>

      <div className="customerAuth__divider"></div>

      <p className="customerAuth__switch">
        Already have an account? <Link to="/customer-login">Log in</Link>
      </p>

    </article>
  </div>
</section>
    </main>
  );
}