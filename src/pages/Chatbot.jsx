import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./chatbot.css";

export default function Chatbot() {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hi! Ask me about quotes, bookings, jets, login, or the website.",
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function getBotReply(message) {
    const text = message.toLowerCase();

    if (text.includes("home")) {
      return {
        text: "You can return to the homepage here.",
        buttons: [{ label: "Go Home", path: "/" }],
      };
    }

    if (text.includes("quote") || text.includes("price")) {
      return {
        text: "You can request a quote by entering your trip details.",
        buttons: [{ label: "Go to Quotes", path: "/quotes" }],
      };
    }

    if (text.includes("book")) {
      return {
        text: "You can book a flight through the Book Now page.",
        buttons: [{ label: "Book Now", path: "/book" }],
      };
    }

    if (text.includes("jet") || text.includes("aircraft") || text.includes("fleet")) {
      return {
        text: "You can explore all available aircraft on the Full Fleet page.",
        buttons: [{ label: "View Full Fleet", path: "/full-fleet" }],
      };
    }

    if (text.includes("login") || text.includes("log in") || text.includes("sign in")) {
      return {
        text: "Customers can log in to access their account or sign up to create an account.",
        buttons: [{ label: "Login", path: "/customer-login" }],
      };
    }

    if (text.includes("signup") || text.includes("sign up") || text.includes("sign")) {
      return {
        text: "You can create a new account here or log in to access your account.",
        buttons: [{ label: "Sign Up", path: "/customer-signup" }],
      };
    }

    // if (text.includes("profile")) {
    //   return {
    //     text: "You can access your profile page here.",
    //     buttons: [{ label: "Go to Profile", path: "/customer-profile" }],
    //   };
    // }

    if (text.includes("contact") || text.includes("help")) {
      return {
        text: "You can reach out through the contact page.",
        buttons: [{ label: "Contact Us", path: "/contact" }],
      };
    }

    return {
      text: "I’m not able to answer that yet. Please visit the Contact page for more help.",
      buttons: [
        { label: "Contact Us", path: "/contact" },
        { label: "Go Home", path: "/" },
      ],
    };
  }

  function handleSend() {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMessage = { sender: "user", text: trimmed };
    const botReply = getBotReply(trimmed);

    const botMessage = {
      sender: "bot",
      text: botReply.text,
      buttons: botReply.buttons || [],
    };

    setMessages((prev) => [...prev, userMessage, botMessage]);
    setInput("");
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="chatbot">
      <button className="chatbot__toggle" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "Close Chat" : "Chat"}
      </button>

      {isOpen && (
        <div className="chatbot__window">
          <div className="chatbot__header">Flight Assistant</div>

          <div className="chatbot__messages">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`chatbot__message chatbot__message--${msg.sender}`}
              >
                <div>{msg.text}</div>

                {msg.buttons && msg.buttons.length > 0 && (
                  <div className="chatbot__buttons">
                    {msg.buttons.map((btn, i) => (
                      <button
                        key={i}
                        className="chatbot__btn"
                        onClick={() => navigate(btn.path)}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* 👇 auto scroll target */}
            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot__inputRow">
            <input
              value={input}
              placeholder="Type your question..."
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button onClick={handleSend}>Send</button>
          </div>
        </div>
      )}
    </div>
  );
}