import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, PLANES_PERMITIDOS } from "../firebase";
import Background from "../components/Background.jsx";

// ---------- Herramientas (solo interfaz) ----------
const HERRAMIENTAS = [
  {
    id: "apps",
    titulo: "Abrir apps",
    desc: "Inicia aplicaciones del teléfono por voz o texto.",
    icon: `<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`,
    respuesta: "Abriendo aplicaciones… (demo) Dime qué app quieres iniciar: WhatsApp, Cámara, Ajustes…",
  },
  {
    id: "mensajes",
    titulo: "Mensajes",
    desc: "Redacta y responde mensajes automáticamente.",
    icon: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
    respuesta: "Listo para redactar mensajes. ¿A quién quieres escribir y qué debo decir?",
  },
  {
    id: "llamadas",
    titulo: "Llamadas",
    desc: "Realiza llamadas a tus contactos.",
    icon: `<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>`,
    respuesta: "¿A quién deseas llamar? Dime el nombre del contacto.",
  },
  {
    id: "clima",
    titulo: "Clima",
    desc: "Consulta el clima de tu ubicación.",
    icon: `<path d="M17.5 19a4.5 4.5 0 1 0 0-9 6 6 0 0 0-11.5 2A4 4 0 0 0 6 19z"/>`,
    respuesta: "Consultando el clima… (demo) En tu zona: 24°C, parcialmente nublado.",
  },
  {
    id: "recordatorios",
    titulo: "Recordatorios",
    desc: "Crea alarmas y recordatorios rápidos.",
    icon: `<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/>`,
    respuesta: "¿Qué recordatorio quieres crear y a qué hora?",
  },
  {
    id: "musica",
    titulo: "Música",
    desc: "Reproduce música y controla el audio.",
    icon: `<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`,
    respuesta: "Reproduciendo música… (demo) ¿Qué canción o artista quieres escuchar?",
  },
];

function saludoHora() {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

// Respuestas demo según palabras clave
function interpretar(orden) {
  const o = orden.toLowerCase();
  if (o.includes("hola") || o.includes("buenas")) return "Hola. Estoy listo para ayudarte.";
  if (o.includes("abre") || o.includes("app")) return "Abriendo la aplicación solicitada… (demo)";
  if (o.includes("mensaje") || o.includes("escrib")) return "Preparando el mensaje… ¿Confirmas el envío?";
  if (o.includes("llama")) return "Iniciando la llamada… (demo)";
  if (o.includes("clima") || o.includes("tiempo")) return "En tu zona: 24°C, parcialmente nublado.";
  if (o.includes("hora"))
    return `Son las ${new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}.`;
  if (o.includes("gracias")) return "Un placer. Aquí estaré cuando me necesites.";
  return "Entendido. Esta es una demostración de interfaz, la ejecución real llegará pronto.";
}

export default function Assistant() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState("—");
  const [userName, setUserName] = useState("Usuario");
  const [greeting, setGreeting] = useState("Hola");
  const [status, setStatus] = useState("Asistente en línea");
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      who: "jarvis",
      text: "Sistemas activos. Soy JARVIS, tu asistente personal. Puedo abrir aplicaciones, responder mensajes y ayudarte con tus tareas. ¿Qué necesitas?",
    },
  ]);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    document.body.className = "app-body";
    return () => {
      document.body.className = "";
    };
  }, []);

  // ---------- Protección de ruta + carga de plan ----------
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/");
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const userPlan = snap.exists() ? snap.data().plan || "Free" : "Free";

        if (!PLANES_PERMITIDOS.includes(userPlan)) {
          await signOut(auth);
          navigate("/");
          return;
        }

        const nombre = user.displayName || (snap.exists() ? snap.data().name : null) || "Usuario";
        setUserName(nombre.split(" ")[0]);
        setGreeting(saludoHora());
        setPlan(userPlan);
        setLoading(false);
      } catch (err) {
        console.error(err);
        navigate("/");
      }
    });
    return unsub;
  }, [navigate]);

  // ---------- Auto-scroll del chat ----------
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  // ---------- Reconocimiento de voz ----------
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const texto = e.results[0][0].transcript;
      enviarOrden(texto);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setStatus("Asistente en línea");
    };
    recognitionRef.current = recognition;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addMessage(text, who = "jarvis") {
    setMessages((prev) => [...prev, { who, text }]);
  }

  function jarvisResponde(texto) {
    setStatus("Procesando…");
    setTimeout(() => {
      addMessage(texto, "jarvis");
      setStatus("Asistente en línea");
    }, 650);
  }

  function enviarOrden(textoDirecto) {
    const texto = (textoDirecto ?? input).trim();
    if (!texto) return;
    addMessage(texto, "user");
    setInput("");
    jarvisResponde(interpretar(texto));
  }

  function usarHerramienta(tool) {
    addMessage(`Usar herramienta: ${tool.titulo}`, "user");
    jarvisResponde(tool.respuesta);
  }

  function activarMicro() {
    const recognition = recognitionRef.current;
    if (!recognition) {
      jarvisResponde("El reconocimiento de voz no está disponible en este navegador.");
      return;
    }
    setListening(true);
    setStatus("Escuchando…");
    try {
      recognition.start();
    } catch (_) {
      /* ya estaba activo */
    }
  }

  async function cerrarSesion() {
    await signOut(auth);
    navigate("/");
  }

  if (loading) {
    return (
      <div className="screen-loader">
        <h1 className="brand-title">JARVIS-HRZ</h1>
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <Background />

      <header className="app-header">
        <div className="app-brand">
          <img src="/logo.jpeg" alt="JARVIS-HRZ" className="brand-logo" />
          <div>
            <h1>JARVIS-HRZ</h1>
            <span className="plan-chip">{plan}</span>
          </div>
        </div>
        <button className="icon-btn" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={cerrarSesion}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </header>

      <main className="app-main">
        <section className="assistant-core">
          <div className="core-ring">
            <div className="ring ring-1"></div>
            <div className="ring ring-2"></div>
            <div className="ring ring-3"></div>
            <img src="/logo.jpeg" alt="JARVIS-HRZ" className="core-logo" />
          </div>
          <h2>
            {greeting}, <span>{userName}</span>
          </h2>
          <p>¿En qué puedo ayudarte hoy?</p>
          <div className="core-status">
            <span className="dot"></span>
            <span>{status}</span>
          </div>
        </section>

        <h3 className="section-title">Herramientas</h3>
        <div className="tools-grid">
          {HERRAMIENTAS.map((t) => (
            <button key={t.id} className="tool-card" onClick={() => usarHerramienta(t)}>
              <span className="tool-ico">
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dangerouslySetInnerHTML={{ __html: t.icon }}
                />
              </span>
              <h3>{t.titulo}</h3>
              <p>{t.desc}</p>
            </button>
          ))}
        </div>

        <h3 className="section-title">Conversación</h3>
        <div className="chat-log">
          {messages.map((m, i) => (
            <div key={i} className={`msg msg-${m.who}`}>
              {m.text}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      </main>

      <div className="app-input">
        <button
          className={`mic-btn ${listening ? "listening" : ""}`}
          aria-label="Hablar"
          onClick={activarMicro}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
          </svg>
        </button>
        <div className="input-shell">
          <input
            type="text"
            placeholder="Escribe una orden…"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enviarOrden()}
          />
        </div>
        <button className="send-btn" aria-label="Enviar" onClick={() => enviarOrden()}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </>
  );
}
