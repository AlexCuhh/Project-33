// src/components/Contact.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./contact.css";

/*
Backend (DB) endpoints expected:
- GET  /api/auth/me                 -> 200 { user:{id,name,email} } or 401
- GET  /api/messages/me             -> 200 { items:[threads...] } (or array)
- GET  /api/messages/:threadId      -> 200 { messages:[...] } (or array)
- POST /api/messages                -> 201 { threadId }
*/

export default function Contact() {
  const navigate = useNavigate();

  const CONTACT_CONFIG = useMemo(
    () => ({
      brand: "Altitude",
      responseSLA: "within an hour",
      concierge: {
        phoneDisplay: "+1 (555) 013-0145",
        phoneHref: "+15550130145",
        email: "concierge@altitudecharter.com",
        hqLines: ["501 Skyway Blvd, Suite 300", "Scottsdale, AZ 85260"],
        hours: "Always open — 24/7",
      },
      topics: ["Charter Inquiry", "Membership", "Partnership", "Other"],
      preferenceHints: [
        "Specific cabin layout",
        "Pet-friendly crew",
        "On-board catering",
        "Special assistance",
      ],
      MAX_CHARS: 1000,
      MAX_WORDS: 200,
    }),
    []
  );

  // --- auth ---
  const [authLoading, setAuthLoading] = useState(true);
  const [me, setMe] = useState(null);

  // --- ui ---
  const [status, setStatus] = useState({ state: "idle", msg: "" });

  // --- “two-page inside this page” state ---
  // "compose" = form only
  // "inbox"   = messages center (only after first message exists)
  const [view, setView] = useState("compose");

  // --- inbox data ---
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState("");
  const [messages, setMessages] = useState([]);

  // --- form ---
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    topic: CONTACT_CONFIG.topics[0],
    message: "",
  });

  // --------- helpers ----------
  const wordCount = useMemo(() => {
    const t = form.message.trim();
    if (!t) return 0;
    return t.split(/\s+/).filter(Boolean).length;
  }, [form.message]);

  const requiredMissing = !form.name.trim() || !form.email.trim() || !form.message.trim();
  const overChar = form.message.length > CONTACT_CONFIG.MAX_CHARS;
  const overWords = wordCount > CONTACT_CONFIG.MAX_WORDS;

  function updateField(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (status.state !== "idle") setStatus({ state: "idle", msg: "" });
  }

  async function loadThreadsAndMaybeSwitchView() {
    const res = await fetch("/api/messages/me", { credentials: "include" });
    if (!res.ok) throw new Error(`Failed to load conversations (${res.status})`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.items ?? [];

    setThreads(list);

    // ✅ only show “Your Messages” after they have at least 1 conversation
    if (list.length > 0) {
      const firstId = list[0]?.id ?? list[0]?.threadId ?? "";
      if (firstId) setActiveThreadId(firstId);
      setView("inbox");
    } else {
      setView("compose");
    }
  }

  async function loadThread(threadId) {
    if (!threadId) return;
    const res = await fetch(`/api/messages/${threadId}`, { credentials: "include" });
    if (!res.ok) throw new Error(`Failed to load thread (${res.status})`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.messages ?? [];
    setMessages(list);
  }

  // --------- auth guard ----------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setAuthLoading(true);
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.status === 401) {
          navigate("/login?next=/contact");
          return;
        }
        if (!res.ok) throw new Error(`Auth failed (${res.status})`);
        const data = await res.json();
        if (cancelled) return;

        const user = data.user ?? data;
        setMe(user);
        setForm((p) => ({
          ...p,
          name: user?.name ?? p.name,
          email: user?.email ?? p.email,
        }));

        // ✅ decide which “subpage” to show
        await loadThreadsAndMaybeSwitchView();
      } catch (e) {
        if (!cancelled) setStatus({ state: "error", msg: e?.message || "Login check failed." });
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  // load messages when active thread changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!activeThreadId) return;
        await loadThread(activeThreadId);
      } catch (e) {
        if (!cancelled) setStatus({ state: "error", msg: e?.message || "Failed to load messages." });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThreadId]);

  // --------- submit ----------
  async function handleSubmit(e) {
    e.preventDefault();

    if (requiredMissing) return setStatus({ state: "error", msg: "Please fill in all required fields." });
    if (overChar) return setStatus({ state: "error", msg: `Max ${CONTACT_CONFIG.MAX_CHARS} characters.` });
    if (overWords) return setStatus({ state: "error", msg: `Max ${CONTACT_CONFIG.MAX_WORDS} words.` });

    setStatus({ state: "loading", msg: "Sending…" });

    try {
      const payload = {
        topic: form.topic,
        name: form.name,
        email: form.email,
        phone: form.phone,
        body: form.message,
      };

      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`Send failed (${res.status})`);
      const data = await res.json();

      const newThreadId = data.threadId ?? data.thread?.id ?? data.id ?? "";

      setForm((p) => ({ ...p, message: "" }));
      setStatus({ state: "success", msg: "Message sent! We’ll get back shortly." });

      // ✅ after first message, switch to inbox view
      await loadThreadsAndMaybeSwitchView();

      // open the new thread if returned
      if (newThreadId) {
        setActiveThreadId(newThreadId);
        await loadThread(newThreadId);
      }
    } catch (e) {
      setStatus({ state: "error", msg: e?.message || "Failed to send message." });
    }
  }

  if (authLoading) {
    return (
      <main className="contact">
        <section className="contact__hero">
          <div className="container">
            <h1 className="contact__title">Get in Touch</h1>
            <p className="contact__lead">Checking your account…</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="contact">
      {/* Hero / Banner */}
      <section className="contact__hero">
        <div className="container">
          <h1 className="contact__title">Get in Touch</h1>
          <p className="contact__lead">
            Tell us about your trip, schedule, or preferences. Our concierge team is available 24/7.
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="contact__wrap">
        <div className="container contact__grid">
          {/* Left: Compose OR Inbox (two-page inside same card) */}
          <article className="contact__card contact__formcard">
            {view === "compose" ? (
              <>
                <header className="contact__cardhead">
                  <h2>Send a Message</h2>
                  <p>We typically reply {CONTACT_CONFIG.responseSLA}.</p>
                </header>

                <form onSubmit={handleSubmit} className="contact__form" noValidate>
                  <div className="form__row">
                    <div className="form__group">
                      <label htmlFor="name">Full Name *</label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Avery Collins"
                        value={form.name}
                        onChange={updateField}
                        required
                      />
                    </div>

                    <div className="form__group">
                      <label htmlFor="email">Email *</label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="avery@email.com"
                        value={form.email}
                        onChange={updateField}
                        required
                      />
                    </div>
                  </div>

                  <div className="form__row">
                    <div className="form__group">
                      <label htmlFor="phone">Phone</label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="+1 (555) 013-0145"
                        value={form.phone}
                        onChange={updateField}
                      />
                    </div>

                    <div className="form__group">
                      <label htmlFor="topic">Topic</label>
                      <select id="topic" name="topic" value={form.topic} onChange={updateField}>
                        {CONTACT_CONFIG.topics.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form__group">
                    <label htmlFor="message">Message *</label>
                    <textarea
                      id="message"
                      name="message"
                      rows="6"
                      placeholder="Tell us..."
                      value={form.message}
                      onChange={(e) => {
                        if (e.target.value.length <= CONTACT_CONFIG.MAX_CHARS) updateField(e);
                      }}
                      required
                    />
                    <div className="form__meta">
                      <span>
                        {requiredMissing
                          ? "Required fields missing."
                          : overWords
                          ? `Too many words (max ${CONTACT_CONFIG.MAX_WORDS}).`
                          : "Looks good."}
                      </span>
                      <span>
                        {wordCount}/{CONTACT_CONFIG.MAX_WORDS} •{" "}
                        {form.message.length}/{CONTACT_CONFIG.MAX_CHARS}
                      </span>
                    </div>
                  </div>

                  <div className="form__actions">
                    <button
                      className="btn btn--gold"
                      disabled={status.state === "loading" || requiredMissing || overWords || overChar}
                    >
                      {status.state === "loading" ? "Sending…" : "Send Message"}
                    </button>

                    {status.state !== "idle" && (
                      <span
                        className={
                          status.state === "success"
                            ? "form__status form__status--ok"
                            : status.state === "error"
                            ? "form__status form__status--err"
                            : "form__status"
                        }
                        role="status"
                        aria-live="polite"
                      >
                        {status.msg}
                      </span>
                    )}
                  </div>
                </form>
              </>
            ) : (
              <>
                <header className="contact__cardhead contact__inboxHeader">
                  <div>
                    <h2>Your Messages</h2>
                    <p>Replies from the flight desk will show here.</p>
                  </div>

                  <button className="btn btn--ghost" type="button" onClick={() => setView("compose")}>
                    New Message
                  </button>
                </header>

                <div className="contact__inbox">
                  {threads.length === 0 ? (
                    <div className="contact__empty">No conversations yet.</div>
                  ) : (
                    <>
                      <div className="contact__threadRow">
                        <label htmlFor="thread">Conversation</label>
                        <select
                          id="thread"
                          value={activeThreadId}
                          onChange={(e) => setActiveThreadId(e.target.value)}
                        >
                          {threads.map((t) => {
                            const id = t.id ?? t.threadId;
                            const label =
                              t.topic ??
                              t.subject ??
                              `Conversation • ${new Date(t.updatedAt ?? t.createdAt ?? Date.now()).toLocaleDateString()}`;
                            return (
                              <option key={id} value={id}>
                                {label}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <whitespace />

                      <div className="contact__messages">
                        {messages.length === 0 ? (
                          <div className="contact__empty">No messages in this conversation yet.</div>
                        ) : (
                          messages.map((m) => (
                            <div
                              key={m.id ?? `${m.createdAt}-${m.body}`}
                              className={`msg ${m.senderRole === "ADMIN" ? "msg--admin" : "msg--user"}`}
                            >
                              <div className="msg__meta">
                                <span className="msg__who">
                                  {m.senderRole === "ADMIN" ? "Concierge" : me?.name || "You"}
                                </span>
                                <span className="msg__time">
                                  {m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}
                                </span>
                              </div>
                              <div className="msg__body">{m.body}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </article>

          {/* Right: Concierge (KEEP ORIGINAL LOOK) */}
          <aside className="contact__card contact__infocard">
            <header className="contact__cardhead">
              <h2>Concierge</h2>
              <p>Direct lines to our 24/7 flight desk.</p>
            </header>

            <ul className="contact__list">
              <li>
                <div className="contact__pill">Phone</div>
                <a href={`tel:${CONTACT_CONFIG.concierge.phoneHref}`} className="contact__link">
                  {CONTACT_CONFIG.concierge.phoneDisplay}
                </a>
              </li>

              <li>
                <div className="contact__pill">Email</div>
                <a href={`mailto:${CONTACT_CONFIG.concierge.email}`} className="contact__link">
                  {CONTACT_CONFIG.concierge.email}
                </a>
              </li>

              <li>
                <div className="contact__pill">HQ</div>
                <div>
                  {CONTACT_CONFIG.concierge.hqLines.map((line, i) => (
                    <div key={line}>
                      {line}
                      {i < CONTACT_CONFIG.concierge.hqLines.length - 1 ? <br /> : null}
                    </div>
                  ))}
                </div>
              </li>

              <li>
                <div className="contact__pill">Hours</div>
                <div>{CONTACT_CONFIG.concierge.hours}</div>
              </li>
            </ul>

            <div className="contact__divider" />

            <div className="contact__mini">
              <h3>Flight Preferences</h3>
              <p>
                Prefer {CONTACT_CONFIG.preferenceHints.slice(0, -1).join(", ")} or{" "}
                {CONTACT_CONFIG.preferenceHints.at(-1)}? Include it in your message—we’ll tailor the
                aircraft and service.
              </p>
            </div>

            <div className="contact__badge">
              <span>🛡️ {CONTACT_CONFIG.brand} Certified</span>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}