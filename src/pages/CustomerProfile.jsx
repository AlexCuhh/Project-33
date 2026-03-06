import { Link, useNavigate } from "react-router-dom";
import "./customer-profile.css";

export default function CustomerProfile() {
  const navigate = useNavigate();
  const customer = JSON.parse(localStorage.getItem("customerAccount"));
  const isLoggedIn = localStorage.getItem("customerLoggedIn") === "true";

  function handleLogout() {
    localStorage.removeItem("customerLoggedIn");
    navigate("/customer-login");
  }

  if (!customer || !isLoggedIn) {
    return (
      <main className="customerProfile">
        <section className="customerProfile__hero">
          <div className="container">
            <h1 className="customerProfile__title">Customer Profile</h1>
            <p className="customerProfile__lead">
              Please log in to access your account.
            </p>
          </div>
        </section>

        <section className="customerProfile__wrap">
          <div className="container">
            <article className="card customerProfile__card customerProfile__empty">
              <h2>No customer session found</h2>
              <p>Please sign up or log in first.</p>
              <div className="customerProfile__actions">
                <Link to="/customer-signup" className="btn btn--gold">
                  Sign Up
                </Link>
                <Link to="/customer-login" className="btn btn--ghost">
                  Log In
                </Link>
              </div>
            </article>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="customerProfile">
      <section className="customerProfile__hero">
        <div className="container">
          <h1 className="customerProfile__title">Welcome, {customer.fullName}</h1>
          <p className="customerProfile__lead">
            Manage your account details and view your customer information.
          </p>
        </div>
      </section>

      <section className="customerProfile__wrap">
        <div className="container customerProfile__grid">
          <article className="card customerProfile__card">
            <header className="customerProfile__cardhead">
              <h2>Account Information</h2>
              <p>Your saved customer details are shown below.</p>
            </header>

            <div className="customerProfile__info">
              <div className="customerProfile__row">
                <span className="customerProfile__label">Full Name</span>
                <span className="customerProfile__value">{customer.fullName || "—"}</span>
              </div>

              <div className="customerProfile__row">
                <span className="customerProfile__label">Email</span>
                <span className="customerProfile__value">{customer.email || "—"}</span>
              </div>

              <div className="customerProfile__row">
                <span className="customerProfile__label">Phone</span>
                <span className="customerProfile__value">{customer.phone || "—"}</span>
              </div>

              <div className="customerProfile__row">
                <span className="customerProfile__label">Past Flights</span>
                <span className="customerProfile__value">No past flights yet</span>
              </div>
            </div>

            <div className="customerProfile__actions">
              <button type="button" className="btn btn--ghost">
                Edit Profile
              </button>
              <button type="button" className="btn btn--gold" onClick={handleLogout}>
                Log Out
              </button>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}