import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./customer-login.css";

export default function CustomerLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [status, setStatus] = useState({ state: "idle", msg: "" });

  function updateField(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (status.state !== "idle") setStatus({ state: "idle", msg: "" });
  }

  function handleSubmit(e) {
    e.preventDefault();

    const savedAccount = JSON.parse(localStorage.getItem("customerAccount"));

    if (!form.email.trim() || !form.password.trim()) {
      setStatus({ state: "error", msg: "Please enter your email and password." });
      return;
    }

    if (
      !savedAccount ||
      form.email !== savedAccount.email ||
      form.password !== savedAccount.password
    ) {
      setStatus({ state: "error", msg: "Invalid email or password." });
      return;
    }

    localStorage.setItem("customerLoggedIn", "true");
    setStatus({ state: "success", msg: "Login successful." });

    setTimeout(() => {
      navigate("/customer-profile");
    }, 700);
  }

  return (
    <main className="customerLogin">
      <section className="customerLogin__hero">
        <div className="container">
          <h1 className="customerLogin__title">Customer Login</h1>
          <p className="customerLogin__lead">
            Access your account to view your profile and future booking activity.
          </p>
        </div>
      </section>

      <section className="customerLogin__wrap">
        <div className="container customerLogin__grid">
          <article className="card customerLogin__card">
            <header className="customerLogin__cardhead">
              <h2>Log In</h2>
              <p>Enter your customer account details below.</p>
            </header>

            <form onSubmit={handleSubmit} className="customerLogin__form">
              <div className="form__group">
                <label htmlFor="email">Email</label>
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
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Enter your password"
                />
              </div>

              <div className="form__actions">
                <button type="submit" className="btn btn--gold">
                  Log In
                </button>

                {status.state !== "idle" && (
                  <span
                    className={
                      status.state === "success"
                        ? "form__status form__status--ok"
                        : "form__status form__status--err"
                    }
                  >
                    {status.msg}
                  </span>
                )}
                <div className="customerLogin__divider" />

                <p className="customerLogin__switch">
                  Need an account? <Link to="/customer-signup">Create one here</Link>
                </p>
              </div>
            </form>
          </article>
        </div>
      </section>
    </main>
  );
}