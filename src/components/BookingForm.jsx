// src/components/BookingForm.jsx
import { useNavigate } from "react-router-dom";

export default function BookingForm() {
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const from = (fd.get("from") || "").toString().trim();
    const to = (fd.get("to") || "").toString().trim();
    const depart = (fd.get("depart") || "").toString();
    const ret = (fd.get("return") || "").toString();
    const pax = (fd.get("pax") || "1").toString();

    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (depart) params.set("depart", depart);
    if (ret) params.set("return", ret);
    if (pax) params.set("pax", pax);

    navigate(`/book?${params.toString()}`);
  }

  return (
    <section id="booking" className="booking">
      <div className="container">
        <form className="booking__grid" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">From</span>
            <div className="field__input">
              <span className="field__icon">📍</span>
              <input className="input" name="from" placeholder="Departure City" />
            </div>
          </label>

          <label className="field">
            <span className="field__label">To</span>
            <div className="field__input">
              <span className="field__icon">📍</span>
              <input className="input" name="to" placeholder="Arrival City" />
            </div>
          </label>

          <label className="field">
            <span className="field__label">Departure</span>
            <div className="field__input">
              <span className="field__icon">📅</span>
              <input className="input" type="date" name="depart" />
            </div>
          </label>

          <label className="field">
            <span className="field__label">Return (Optional)</span>
            <div className="field__input">
              <span className="field__icon">📅</span>
              <input className="input" type="date" name="return" />
            </div>
          </label>

          <label className="field">
            <span className="field__label">Passengers</span>
            <div className="field__input">
              <span className="field__icon">🛫</span>
              <input
                className="input"
                name="pax"
                type="number"
                min="1"
                defaultValue="1"
              />
            </div>
          </label>

          <div className="booking__cta">
            <button type="submit" className="btn btn--gold btn--full">
              Search Flights
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}