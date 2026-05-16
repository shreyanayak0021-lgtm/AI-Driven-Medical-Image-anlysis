import { useState, useRef, useCallback, useEffect } from "react";

const usersDB = [
  { id: 1, email: "doctor@medai.com", password: "doctor123", name: "Dr. Sarah Mitchell", role: "doctor", specialty: "Radiologist", avatar: "SM", patients: 128, analyses: 342 },
  { id: 2, email: "patient@medai.com", password: "patient123", name: "Alex Johnson", role: "patient", avatar: "AJ", age: 34, condition: "Routine Checkup" },
  { id: 3, email: "admin@medai.com", password: "admin123", name: "Dr. James Carter", role: "doctor", specialty: "Neurologist", avatar: "JC", patients: 95, analyses: 211 },
];

const samplePatients = [
  { id: 1, name: "Maria Garcia", age: 45, condition: "Chest X-Ray Review", status: "pending", date: "2024-01-15", risk: "medium" },
  { id: 2, name: "Robert Chen", age: 62, condition: "MRI Brain Scan", status: "analyzed", date: "2024-01-14", risk: "high" },
  { id: 3, name: "Emily Watson", age: 38, condition: "CT Abdomen", status: "analyzed", date: "2024-01-13", risk: "low" },
  { id: 4, name: "David Kim", age: 55, condition: "Bone Density Scan", status: "pending", date: "2024-01-12", risk: "medium" },
  { id: 5, name: "Lisa Thompson", age: 29, condition: "Ultrasound", status: "analyzed", date: "2024-01-11", risk: "low" },
];

const recentAnalyses = [
  { id: 1, type: "Chest X-Ray", finding: "Mild cardiomegaly detected", confidence: 87, date: "2h ago", severity: "medium" },
  { id: 2, type: "MRI Brain", finding: "No significant abnormalities", confidence: 94, date: "5h ago", severity: "low" },
  { id: 3, type: "CT Scan", finding: "Pulmonary nodule 4mm", confidence: 91, date: "1d ago", severity: "high" },
  { id: 4, type: "Ultrasound", finding: "Normal liver echogenicity", confidence: 96, date: "1d ago", severity: "low" },
];

// ─── Color Palette ─────────────────────────────────────────────────────────
const C = {
  primary: "#0EA5E9",
  primaryDark: "#0284C7",
  secondary: "#8B5CF6",
  accent: "#10B981",
  danger: "#EF4444",
  warning: "#F59E0B",
  dark: "#0F172A",
  darker: "#070E1A",
  card: "#1E293B",
  cardLight: "#263348",
  border: "#334155",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  textDim: "#64748B",
};

const styles = {
  app: { fontFamily: "'Inter', 'Segoe UI', sans-serif", background: C.dark, minHeight: "100vh", color: C.text },
  // Auth
  authPage: { minHeight: "100vh", background: `linear-gradient(135deg, ${C.darker} 0%, #0D1B2E 50%, #0A1628 100%)`, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", position: "relative", overflow: "hidden" },
  authCard: { background: "rgba(30,41,59,0.95)", backdropFilter: "blur(20px)", border: `1px solid ${C.border}`, borderRadius: "20px", padding: "2.5rem", width: "100%", maxWidth: "440px", position: "relative", zIndex: 1 },
  authTitle: { fontSize: "28px", fontWeight: 700, background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", marginBottom: "0.25rem" },
  authSubtitle: { color: C.textMuted, fontSize: "14px", marginBottom: "2rem" },
  input: { width: "100%", padding: "12px 16px", background: "rgba(15,23,42,0.8)", border: `1px solid ${C.border}`, borderRadius: "10px", color: C.text, fontSize: "14px", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" },
  label: { display: "block", fontSize: "13px", fontWeight: 500, color: C.textMuted, marginBottom: "6px" },
  btn: { width: "100%", padding: "13px", background: `linear-gradient(135deg, ${C.primary}, ${C.primaryDark})`, border: "none", borderRadius: "10px", color: "#fff", fontSize: "15px", fontWeight: 600, cursor: "pointer", transition: "opacity 0.2s, transform 0.1s" },
  btnSecondary: { padding: "10px 20px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: "10px", color: C.textMuted, fontSize: "14px", cursor: "pointer", transition: "all 0.2s" },
  btnPrimary: { padding: "10px 20px", background: `linear-gradient(135deg, ${C.primary}, ${C.primaryDark})`, border: "none", borderRadius: "10px", color: "#fff", fontSize: "14px", fontWeight: 600, cursor: "pointer" },
  btnDanger: { padding: "10px 20px", background: `linear-gradient(135deg, ${C.danger}, #DC2626)`, border: "none", borderRadius: "10px", color: "#fff", fontSize: "14px", fontWeight: 600, cursor: "pointer" },
  // Layout
  layout: { display: "flex", minHeight: "100vh", background: C.dark },
  sidebar: { width: "260px", background: C.darker, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", position: "fixed", height: "100vh", zIndex: 100 },
  sidebarLogo: { padding: "1.5rem", borderBottom: `1px solid ${C.border}` },
  sidebarNav: { flex: 1, padding: "1rem 0.75rem", overflowY: "auto" },
  sidebarFooter: { padding: "1rem", borderTop: `1px solid ${C.border}` },
  mainContent: { marginLeft: "260px", flex: 1, overflow: "auto" },
  topbar: { background: C.darker, borderBottom: `1px solid ${C.border}`, padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 50 },
  pageContent: { padding: "1.5rem" },
  // Cards
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: "16px", padding: "1.5rem" },
  statCard: { background: C.card, border: `1px solid ${C.border}`, borderRadius: "16px", padding: "1.25rem" },
  // Grid
  grid2: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem" },
  grid3: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" },
  grid4: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" },
  // Nav item
  navItem: (active) => ({
    display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "10px", cursor: "pointer", transition: "all 0.2s", fontSize: "14px", fontWeight: 500, marginBottom: "2px",
    background: active ? `rgba(14,165,233,0.15)` : "transparent",
    color: active ? C.primary : C.textMuted,
    borderLeft: active ? `3px solid ${C.primary}` : "3px solid transparent",
  }),
};

// ─── Report Download Helper ───────────────────────────────────────────────────────
function downloadReport(reportTitle, reportContent) {
  const timestamp = new Date().toLocaleDateString('en-US');
  const filename = `${reportTitle.replace(/\s+/g, '_')}_${timestamp}.txt`;
  const content = `MedAI Medical Analysis Report\n${'='.repeat(60)}\n\nReport: ${reportTitle}\nDate: ${timestamp}\nGenerated by: MedAI Analysis Suite\n\n${reportContent}\n\n${'='.repeat(60)}\n\nNote: This report is for informational purposes only.\nPlease consult a licensed healthcare provider for medical decisions.`;
  
  const blob = new Blob([content], { type: 'text/plain' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token && token !== 'demo' ? { Authorization: `Bearer ${token}` } : {};
}

function isDemoMode() {
  return localStorage.getItem('token') === 'demo';
}

// ─── Gemini Analysis ───────────────────────────────────────────────────────
async function analyzeImageWithGemini(base64Image, mimeType, analysisType) {
  try {
    const response = await fetch('http://localhost:5000/api/analyses/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({
        image: base64Image,
        mimeType,
        analysisType
      })
    });

    if (!response.ok) {
      throw new Error(`Analysis failed: ${response.statusText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Analysis error:', error);
    throw error;
  }
}

// ─── Components ───────────────────────────────────────────────────────────

function Logo({ size = 28 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <div style={{ width: size, height: size, background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`, borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={size * 0.65} height={size * 0.65} viewBox="0 0 20 20" fill="none">
          <path d="M10 2L3 6v8l7 4 7-4V6L10 2z" stroke="#fff" strokeWidth="1.5" fill="none"/>
          <circle cx="10" cy="10" r="2.5" fill="#fff"/>
          <path d="M7 10h2M11 10h2M10 7v2M10 11v2" stroke={C.primary} strokeWidth="1.5"/>
        </svg>
      </div>
      <div>
        <div style={{ fontSize: size * 0.6, fontWeight: 700, color: C.text, lineHeight: 1 }}>MedAI</div>
        <div style={{ fontSize: size * 0.38, color: C.textMuted, lineHeight: 1 }}>Analysis Suite</div>
      </div>
    </div>
  );
}

function Badge({ text, color = "blue" }) {
  const colors = {
    blue: { bg: "rgba(14,165,233,0.15)", text: C.primary },
    green: { bg: "rgba(16,185,129,0.15)", text: C.accent },
    red: { bg: "rgba(239,68,68,0.15)", text: C.danger },
    yellow: { bg: "rgba(245,158,11,0.15)", text: C.warning },
    purple: { bg: "rgba(139,92,246,0.15)", text: C.secondary },
  };
  const c = colors[color] || colors.blue;
  return <span style={{ padding: "3px 10px", borderRadius: "20px", background: c.bg, color: c.text, fontSize: "12px", fontWeight: 600 }}>{text}</span>;
}

function SeverityBadge({ severity }) {
  const map = { low: ["Low Risk", "green"], medium: ["Medium Risk", "yellow"], high: ["High Risk", "red"] };
  const [label, color] = map[severity] || ["Unknown", "blue"];
  return <Badge text={label} color={color} />;
}

// ─── Auth Pages ────────────────────────────────────────────────────────────

function FloatingOrbs() {
  return (
    <>
      {[
        { size: 300, top: "-80px", left: "-80px", color: `${C.primary}15` },
        { size: 200, bottom: "10%", right: "-50px", color: `${C.secondary}10` },
        { size: 150, top: "40%", left: "30%", color: `${C.accent}08` },
      ].map((orb, i) => (
        <div key={i} style={{ position: "absolute", width: orb.size, height: orb.size, borderRadius: "50%", background: orb.color, top: orb.top, left: orb.left, bottom: orb.bottom, right: orb.right, filter: "blur(60px)", pointerEvents: "none" }} />
      ))}
    </>
  );
}

function SignupPage({ onNavigate }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", role: "patient" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.password) return setError("All fields are required");
    if (form.password !== form.confirm) return setError("Passwords do not match");
    if (form.password.length < 6) return setError("Password must be at least 6 characters");
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Registration failed');

      setSuccess(true);
      setTimeout(() => onNavigate("login"), 2000);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.authPage}>
      <FloatingOrbs />
      <div style={styles.authCard}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <Logo size={36} />
          <div style={{ marginTop: "1.5rem" }}>
            <div style={styles.authTitle}>Create Account</div>
            <div style={styles.authSubtitle}>Join the AI-powered medical imaging platform</div>
          </div>
        </div>

        {success ? (
          <div style={{ textAlign: "center", padding: "2rem" }}>
            <div style={{ fontSize: "48px", marginBottom: "1rem" }}>✅</div>
            <div style={{ color: C.accent, fontWeight: 600, fontSize: "18px" }}>Account created!</div>
            <div style={{ color: C.textMuted, fontSize: "14px", marginTop: "0.5rem" }}>Redirecting to login...</div>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Full Name</label>
              <input style={styles.input} placeholder="Dr. John Smith" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Email Address</label>
              <input style={styles.input} placeholder="john@hospital.com" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Role</label>
              <select style={{...styles.input, cursor: "pointer"}} value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor / Radiologist</option>
              </select>
            </div>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Password</label>
              <input style={styles.input} placeholder="••••••••" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            </div>
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={styles.label}>Confirm Password</label>
              <input style={styles.input} placeholder="••••••••" type="password" value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})} />
            </div>
            {error && <div style={{ color: C.danger, fontSize: "13px", marginBottom: "1rem", padding: "10px", background: "rgba(239,68,68,0.1)", borderRadius: "8px" }}>⚠️ {error}</div>}
            <button style={styles.btn} onClick={handleSubmit} disabled={loading}>
              {loading ? "Creating Account..." : "Create Account"}
            </button>
            <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "14px", color: C.textMuted }}>
              Already have an account?{" "}
              <span style={{ color: C.primary, cursor: "pointer", fontWeight: 500 }} onClick={() => onNavigate("login")}>Sign In</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function LoginPage({ onLogin, onNavigate }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Login failed');

      localStorage.setItem('token', data.token);

      if (data.user) {
        onLogin(data.user);
      } else {
        throw new Error('User not found');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (email, password) => {
    setForm({ email, password });
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    const user = usersDB.find(u => u.email === email);
    setLoading(false);
    localStorage.setItem('token', 'demo');
    onLogin(user);
  };

  return (
    <div style={styles.authPage}>
      <FloatingOrbs />
      <div style={styles.authCard}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <Logo size={36} />
          <div style={{ marginTop: "1.5rem" }}>
            <div style={styles.authTitle}>Welcome Back</div>
            <div style={styles.authSubtitle}>Sign in to access your medical dashboard</div>
          </div>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label style={styles.label}>Email Address</label>
          <input style={styles.input} placeholder="doctor@medai.com" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label style={styles.label}>Password</label>
          <input style={styles.input} placeholder="••••••••" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        {error && <div style={{ color: C.danger, fontSize: "13px", marginBottom: "1rem", padding: "10px", background: "rgba(239,68,68,0.1)", borderRadius: "8px" }}>⚠️ {error}</div>}
        <button style={styles.btn} onClick={handleLogin} disabled={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <div style={{ marginTop: "1.5rem", padding: "1rem", background: "rgba(14,165,233,0.06)", borderRadius: "12px", border: `1px solid rgba(14,165,233,0.15)` }}>
          <div style={{ fontSize: "12px", color: C.textMuted, marginBottom: "0.75rem", fontWeight: 500 }}>DEMO ACCOUNTS</div>
          {[
            { label: "👨‍⚕️ Doctor", email: "doctor@medai.com", password: "doctor123" },
            { label: "🧑‍💼 Patient", email: "patient@medai.com", password: "patient123" },
          ].map(d => (
            <button key={d.email} onClick={() => demoLogin(d.email, d.password)} style={{ display: "block", width: "100%", padding: "8px 12px", marginBottom: "6px", background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: "8px", color: C.textMuted, fontSize: "13px", cursor: "pointer", textAlign: "left" }}>
              {d.label} — {d.email}
            </button>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "14px", color: C.textMuted }}>
          No account?{" "}
          <span style={{ color: C.primary, cursor: "pointer", fontWeight: 500 }} onClick={() => onNavigate("signup")}>Create one</span>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ───────────────────────────────────────────────────────────────

function Sidebar({ user, activePage, setActivePage, onLogout }) {
  const doctorNav = [
    { id: "dashboard", icon: "🏠", label: "Dashboard" },
    { id: "analyze", icon: "🔬", label: "Analyze Image" },
    { id: "patients", icon: "👥", label: "Patients" },
    { id: "reports", icon: "📊", label: "Reports" },
    { id: "history", icon: "📋", label: "History" },
    { id: "settings", icon: "⚙️", label: "Settings" },
  ];
  const patientNav = [
    { id: "patient-home", icon: "🏠", label: "Home" },
    { id: "analyze", icon: "🔬", label: "My Scans" },
    { id: "results", icon: "📋", label: "My Results" },
    { id: "profile", icon: "👤", label: "Profile" },
  ];
  const nav = user.role === "doctor" ? doctorNav : patientNav;

  return (
    <div style={styles.sidebar}>
      <div style={styles.sidebarLogo}>
        <Logo size={30} />
      </div>
      <nav style={styles.sidebarNav}>
        {nav.map(item => (
          <div key={item.id} style={styles.navItem(activePage === item.id)} onClick={() => setActivePage(item.id)}>
            <span style={{ fontSize: "16px" }}>{item.icon}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </nav>
      <div style={styles.sidebarFooter}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px", background: C.card, borderRadius: "12px", marginBottom: "10px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 700, color: "#fff", flexShrink: 0 }}>
            {user.avatar}
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "13px", fontWeight: 600, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
            <div style={{ fontSize: "11px", color: C.textMuted }}>{user.role === "doctor" ? user.specialty : "Patient"}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{ width: "100%", padding: "8px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "8px", color: C.danger, fontSize: "13px", cursor: "pointer" }}>
          Sign Out
        </button>
      </div>
    </div>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color = C.primary }) {
  return (
    <div style={styles.statCard}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.75rem" }}>
        <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: `${color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px" }}>
          {icon}
        </div>
        {sub && <span style={{ fontSize: "12px", color: C.accent, background: "rgba(16,185,129,0.1)", padding: "3px 8px", borderRadius: "6px" }}>{sub}</span>}
      </div>
      <div style={{ fontSize: "26px", fontWeight: 700, color: C.text }}>{value}</div>
      <div style={{ fontSize: "13px", color: C.textMuted, marginTop: "4px" }}>{label}</div>
    </div>
  );
}

function DoctorDashboard({ user, setActivePage }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      if (isDemoMode()) {
        setPatients(samplePatients);
        return;
      }

      const response = await fetch('http://localhost:5000/api/patients', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setPatients(data.patients || []);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  // Use real patients if available, otherwise show sample data
  const displayPatients = patients.length > 0 ? patients.slice(0, 4) : samplePatients.slice(0, 4);

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Good Morning, {user?.name ? user.name.split(" ")[0] : "Doctor"} 👋</h1>
        <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>Here's your clinical overview for today</p>
      </div>

      <div style={styles.grid4}>
        <StatCard icon="👥" label="Total Patients" value={patients.length || user.patients?.length || 128} sub={patients.length > 0 ? "Active patients" : "+12 this week"} color={C.primary} />
        <StatCard icon="🔬" label="Analyses Done" value={user.analyses?.length || 342} sub="+8 today" color={C.secondary} />
        <StatCard icon="⚠️" label="Pending Review" value={patients.filter(p => p.status === 'pending').length || 7} sub="Urgent: 2" color={C.warning} />
        <StatCard icon="✅" label="Reports Sent" value="15" sub="This month" color={C.accent} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1.5rem" }}>
        {/* Recent analyses */}
        <div style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>Recent AI Analyses</h2>
            <span style={{ color: C.primary, fontSize: "13px", cursor: "pointer" }} onClick={() => setActivePage("history")}>View all →</span>
          </div>
          {recentAnalyses.map(a => (
            <div key={a.id} style={{ padding: "12px", background: C.cardLight, borderRadius: "12px", marginBottom: "8px", display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: `linear-gradient(135deg, ${C.primary}30, ${C.secondary}30)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "18px" }}>
                {a.type.includes("X-Ray") ? "🩻" : a.type.includes("MRI") ? "🧠" : a.type.includes("CT") ? "💊" : "🔊"}
              </div>
              <div style={{ flex: 1, overflow: "hidden" }}>
                <div style={{ fontSize: "13px", fontWeight: 600 }}>{a.type}</div>
                <div style={{ fontSize: "12px", color: C.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.finding}</div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: C.accent }}>{a.confidence}%</div>
                <div style={{ fontSize: "11px", color: C.textDim }}>{a.date}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Patients list */}
        <div style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>Patient Queue</h2>
            <span style={{ color: C.primary, fontSize: "13px", cursor: "pointer" }} onClick={() => setActivePage("patients")}>Manage →</span>
          </div>
          {loading ? (
            <div style={{ textAlign: "center", padding: "2rem", color: C.textMuted }}>Loading patients...</div>
          ) : displayPatients.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem", color: C.textMuted }}>
              No patients found. <span style={{ color: C.primary, cursor: "pointer" }} onClick={() => setActivePage("patients")}>Add your first patient →</span>
            </div>
          ) : (
            displayPatients.map(p => (
              <div key={p._id || p.id} style={{ padding: "12px", background: C.cardLight, borderRadius: "12px", marginBottom: "8px", display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.secondary}60, ${C.primary}60)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 700, flexShrink: 0 }}>
                  {p.name.split(" ").map(n => n[0]).join("")}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "13px", fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: "12px", color: C.textMuted }}>{p.currentCondition || p.condition}</div>
                </div>
                <SeverityBadge severity={p.riskLevel || p.risk} />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ ...styles.card, marginTop: "1rem" }}>
        <h2 style={{ fontSize: "16px", fontWeight: 600, margin: "0 0 1rem" }}>Quick Actions</h2>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          {[
            { icon: "🔬", label: "New Analysis", action: "analyze", color: C.primary },
            { icon: "👥", label: "View Patients", action: "patients", color: C.secondary },
            { icon: "📊", label: "Generate Report", action: "reports", color: C.accent },
            { icon: "📋", label: "View History", action: "history", color: C.warning },
          ].map(a => (
            <button key={a.action} onClick={() => setActivePage(a.action)} style={{ padding: "12px 20px", background: `${a.color}15`, border: `1px solid ${a.color}30`, borderRadius: "12px", color: a.color, fontSize: "14px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
              <span>{a.icon}</span> {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── AI Image Analysis ─────────────────────────────────────────────────────

function AnalysisPage({ user }) {
  const [dragOver, setDragOver] = useState(false);
  const [image, setImage] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageMime, setImageMime] = useState(null);
  const [analysisType, setAnalysisType] = useState("X-Ray");
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const fileRef = useRef();

  const processFile = (file) => {
    if (!file.type.startsWith("image/")) return setError("Please upload an image file");
    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target.result);
      const base64 = e.target.result.split(",")[1];
      setImageBase64(base64);
      setImageMime(file.type);
      setResult(null);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64) return setError("Please upload an image first");
    setAnalyzing(true);
    setError("");
    setProgress(0);
    
    const steps = [
      { p: 15, msg: "Preprocessing image..." },
      { p: 35, msg: "Running AI detection models..." },
      { p: 60, msg: "Analyzing anatomical structures..." },
      { p: 80, msg: "Generating clinical report..." },
      { p: 95, msg: "Finalizing analysis..." },
    ];
    
    for (const step of steps) {
      setProgress(step.p);
      await new Promise(r => setTimeout(r, 600));
    }

    try {
      const analysis = await analyzeImageWithGemini(imageBase64, imageMime, analysisType);
      setResult(analysis);
      setProgress(100);
    } catch (e) {
      setError("Analysis failed: " + e.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null); setImageBase64(null); setResult(null); setError(""); setProgress(0);
  };

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>AI Medical Image Analysis</h1>
        <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>Upload a medical image for instant AI-powered analysis using Gemini Vision</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Upload Panel */}
        <div>
          <div style={styles.card}>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Scan Type</label>
              <select style={styles.input} value={analysisType} onChange={e => setAnalysisType(e.target.value)}>
                {["X-Ray", "MRI", "CT Scan", "Ultrasound", "PET Scan", "Mammography", "Bone Density", "Angiography"].map(t => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>

            <div
              onClick={() => !image && fileRef.current.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              style={{
                border: `2px dashed ${dragOver ? C.primary : C.border}`,
                borderRadius: "16px",
                padding: image ? "0" : "3rem 1rem",
                textAlign: "center",
                cursor: image ? "default" : "pointer",
                transition: "all 0.3s",
                background: dragOver ? `${C.primary}08` : "transparent",
                overflow: "hidden",
                minHeight: "200px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {image ? (
                <div style={{ position: "relative", width: "100%" }}>
                  <img src={image} alt="Medical scan" style={{ width: "100%", maxHeight: "300px", objectFit: "contain", display: "block", borderRadius: "14px" }} />
                  {result?.boxes?.map((box, index) => (
                    <div key={index} style={{
                      position: "absolute",
                      top: `${box.y * 100}%`,
                      left: `${box.x * 100}%`,
                      width: `${box.width * 100}%`,
                      height: `${box.height * 100}%`,
                      border: "2px solid rgba(239,68,68,0.95)",
                      boxShadow: "0 0 0 4px rgba(239,68,68,0.15)",
                      borderRadius: "8px",
                      pointerEvents: "none"
                    }}>
                      <div style={{ position: "absolute", top: "-24px", left: "0", background: "rgba(239,68,68,0.95)", color: "#fff", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap" }}>
                        {box.label}
                      </div>
                    </div>
                  ))}
                  <button onClick={(e) => { e.stopPropagation(); reset(); }} style={{ position: "absolute", top: "10px", right: "10px", width: "28px", height: "28px", borderRadius: "50%", background: "rgba(239,68,68,0.9)", border: "none", color: "#fff", cursor: "pointer", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: "48px", marginBottom: "0.75rem" }}>🩻</div>
                  <div style={{ color: C.text, fontWeight: 600, marginBottom: "0.5rem" }}>Drop image here or click to browse</div>
                  <div style={{ color: C.textMuted, fontSize: "13px" }}>Supports JPEG, PNG, DICOM preview</div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files[0] && processFile(e.target.files[0])} />

            {analyzing && (
              <div style={{ marginTop: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "13px", color: C.textMuted }}>Analyzing with Gemini AI...</span>
                  <span style={{ fontSize: "13px", color: C.primary, fontWeight: 600 }}>{progress}%</span>
                </div>
                <div style={{ height: "6px", background: C.border, borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${progress}%`, background: `linear-gradient(90deg, ${C.primary}, ${C.secondary})`, borderRadius: "10px", transition: "width 0.5s ease" }} />
                </div>
              </div>
            )}

            {error && <div style={{ color: C.danger, fontSize: "13px", marginTop: "0.75rem", padding: "10px", background: "rgba(239,68,68,0.1)", borderRadius: "8px" }}>⚠️ {error}</div>}

            <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
              <button style={{ ...styles.btnPrimary, flex: 1, padding: "12px" }} onClick={handleAnalyze} disabled={analyzing || !image}>
                {analyzing ? "⏳ Analyzing..." : "🔬 Run AI Analysis"}
              </button>
              {image && <button style={styles.btnSecondary} onClick={reset}>Reset</button>}
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div>
          {!result ? (
            <div style={{ ...styles.card, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", minHeight: "400px" }}>
              <div style={{ fontSize: "64px", marginBottom: "1rem", opacity: 0.4 }}>🤖</div>
              <div style={{ color: C.textMuted, fontWeight: 500 }}>AI Analysis Results</div>
              <div style={{ color: C.textDim, fontSize: "13px", marginTop: "0.5rem" }}>Upload a medical image and click "Run AI Analysis"</div>
              <div style={{ marginTop: "2rem", display: "flex", flexDirection: "column", gap: "8px", width: "100%", maxWidth: "280px" }}>
                {["🔍 Multi-model AI detection", "📊 Confidence scoring", "💊 Clinical recommendations", "⚡ Instant analysis"].map(f => (
                  <div key={f} style={{ fontSize: "13px", color: C.textMuted, background: C.cardLight, padding: "8px 12px", borderRadius: "8px" }}>{f}</div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Header result */}
              <div style={{ ...styles.card, background: result.severity === "high" ? "rgba(239,68,68,0.08)" : result.severity === "medium" ? "rgba(245,158,11,0.08)" : "rgba(16,185,129,0.08)", borderColor: result.severity === "high" ? "rgba(239,68,68,0.3)" : result.severity === "medium" ? "rgba(245,158,11,0.3)" : "rgba(16,185,129,0.3)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: "12px", color: C.textMuted, marginBottom: "4px" }}>PRIMARY DIAGNOSIS</div>
                    <div style={{ fontSize: "18px", fontWeight: 700 }}>{result.diagnosis}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "28px", fontWeight: 700, color: C.accent }}>{result.confidence}%</div>
                    <div style={{ fontSize: "12px", color: C.textMuted }}>Confidence</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "0.75rem", flexWrap: "wrap" }}>
                  <SeverityBadge severity={result.severity} />
                  <Badge text={result.urgency?.toUpperCase() || "ROUTINE"} color={result.urgency === "emergency" ? "red" : result.urgency === "urgent" ? "yellow" : "blue"} />
                  <Badge text={`${analysisType}`} color="purple" />
                </div>
              </div>

              {/* Findings */}
              <div style={styles.card}>
                <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "0.75rem", color: C.primary }}>📝 Clinical Findings</div>
                <div style={{ fontSize: "13px", color: C.textMuted, lineHeight: 1.7 }}>{result.findings}</div>
              </div>

              {/* Abnormalities */}
              {result.abnormalities?.length > 0 && (
                <div style={styles.card}>
                  <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "0.75rem", color: C.danger }}>⚠️ Abnormalities Detected</div>
                  {result.abnormalities.map((a, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.danger, flexShrink: 0 }} />
                      <span style={{ fontSize: "13px", color: C.textMuted }}>{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Normal aspects */}
              {result.normalAspects?.length > 0 && (
                <div style={styles.card}>
                  <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "0.75rem", color: C.accent }}>✅ Normal Findings</div>
                  {result.normalAspects.map((a, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.accent, flexShrink: 0 }} />
                      <span style={{ fontSize: "13px", color: C.textMuted }}>{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Recommendations */}
              <div style={styles.card}>
                <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "0.75rem", color: C.secondary }}>💊 Clinical Recommendations</div>
                {result.recommendations?.map((r, i) => (
                  <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", padding: "8px 12px", background: C.cardLight, borderRadius: "8px" }}>
                    <span style={{ color: C.secondary, fontWeight: 700, fontSize: "13px" }}>{i + 1}.</span>
                    <span style={{ fontSize: "13px", color: C.textMuted }}>{r}</span>
                  </div>
                ))}
                <div style={{ marginTop: "0.75rem", padding: "10px 12px", background: `${C.warning}15`, borderRadius: "8px", border: `1px solid ${C.warning}30` }}>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: C.warning }}>📅 Follow-up: </span>
                  <span style={{ fontSize: "12px", color: C.textMuted }}>{result.followUp}</span>
                </div>
              </div>

              <div style={{ padding: "10px", background: "rgba(14,165,233,0.06)", borderRadius: "10px", border: "1px solid rgba(14,165,233,0.15)" }}>
                <div style={{ fontSize: "11px", color: C.textDim }}>⚕️ This AI analysis is for clinical decision support only. Always consult a licensed physician for medical diagnosis and treatment decisions.</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Patients Page ─────────────────────────────────────────────────────────

function PatientsPage({ setActivePage }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: "",
    age: "",
    gender: "male",
    email: "",
    phone: "",
    currentCondition: "",
    riskLevel: "low"
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      if (isDemoMode()) {
        setPatients(samplePatients);
        return;
      }

      const response = await fetch('http://localhost:5000/api/patients', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setPatients(data.patients || []);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async () => {
    if (isDemoMode()) {
      const newPatientEntry = {
        ...newPatient,
        id: Date.now(),
        status: 'pending',
        date: new Date().toLocaleDateString('en-US')
      };
      setPatients([...patients, newPatientEntry]);
      setShowAddForm(false);
      setNewPatient({
        name: "",
        age: "",
        gender: "male",
        email: "",
        phone: "",
        currentCondition: "",
        riskLevel: "low"
      });
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(newPatient)
      });
      const data = await response.json();
      if (response.ok) {
        setPatients([...patients, data.patient]);
        setShowAddForm(false);
        setNewPatient({
          name: "",
          age: "",
          gender: "male",
          email: "",
          phone: "",
          currentCondition: "",
          riskLevel: "low"
        });
      } else {
        alert(data.message || 'Error adding patient');
      }
    } catch (error) {
      console.error('Error adding patient:', error);
      alert('Error adding patient');
    }
  };

  const filtered = patients.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                       (p.currentCondition && p.currentCondition.toLowerCase().includes(search.toLowerCase()));
    const matchFilter = filter === "all" ||
                       (p.riskLevel === filter) ||
                       (p.status === filter);
    return matchSearch && matchFilter;
  });

  return (
    <div style={styles.pageContent}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Patient Management</h1>
          <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>
            {loading ? "Loading..." : `${patients.length} total patients`}
          </p>
        </div>
        <div>
          <button style={styles.btnPrimary} onClick={() => setShowAddForm(!showAddForm)}>+ Add Patient</button>
        </div>
      </div>

      {showAddForm && (
        <div style={{ ...styles.card, marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "1rem" }}>Add New Patient</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
            <input style={styles.input} placeholder="Full Name" value={newPatient.name} onChange={e => setNewPatient({...newPatient, name: e.target.value})} />
            <input style={styles.input} type="number" placeholder="Age" value={newPatient.age} onChange={e => setNewPatient({...newPatient, age: e.target.value})} />
            <select style={styles.input} value={newPatient.gender} onChange={e => setNewPatient({...newPatient, gender: e.target.value})}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            <input style={styles.input} type="email" placeholder="Email" value={newPatient.email} onChange={e => setNewPatient({...newPatient, email: e.target.value})} />
            <input style={styles.input} placeholder="Phone" value={newPatient.phone} onChange={e => setNewPatient({...newPatient, phone: e.target.value})} />
            <input style={styles.input} placeholder="Current Condition" value={newPatient.currentCondition} onChange={e => setNewPatient({...newPatient, currentCondition: e.target.value})} />
            <select style={styles.input} value={newPatient.riskLevel} onChange={e => setNewPatient({...newPatient, riskLevel: e.target.value})}>
              <option value="low">Low Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
            <button style={styles.btnPrimary} onClick={handleAddPatient}>Add Patient</button>
            <button style={{ ...styles.btnSecondary, background: C.danger + "15", borderColor: C.danger + "30", color: C.danger }} onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
        <input style={{ ...styles.input, maxWidth: "300px" }} placeholder="🔍 Search patients..." value={search} onChange={e => setSearch(e.target.value)} />
        <select style={{ ...styles.input, maxWidth: "160px" }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Patients</option>
          <option value="high">High Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="low">Low Risk</option>
          <option value="pending">Pending</option>
          <option value="analyzed">Analyzed</option>
        </select>
      </div>

      <div style={styles.card}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              {["Patient", "Age", "Condition", "Date", "Status", "Risk", "Action"].map(h => (
                <th key={h} style={{ padding: "12px 10px", textAlign: "left", fontSize: "12px", fontWeight: 600, color: C.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "3rem", color: C.textMuted }}>Loading patients...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "3rem", color: C.textMuted }}>
                  No patients found. <span style={{ color: C.primary, cursor: "pointer" }} onClick={() => setActivePage("analyze")}>Add your first patient →</span>
                </td>
              </tr>
            ) : (
              filtered.map(p => (
                <tr key={p._id} style={{ borderBottom: `1px solid ${C.border}10` }}>
                  <td style={{ padding: "14px 10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: "34px", height: "34px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.secondary}60, ${C.primary}60)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700, flexShrink: 0 }}>
                        {p.name.split(" ").map(n => n[0]).join("")}
                      </div>
                      <span style={{ fontSize: "14px", fontWeight: 500 }}>{p.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: "14px 10px", color: C.textMuted, fontSize: "14px" }}>{p.age}</td>
                  <td style={{ padding: "14px 10px", color: C.textMuted, fontSize: "13px" }}>{p.currentCondition || "No condition specified"}</td>
                  <td style={{ padding: "14px 10px", color: C.textMuted, fontSize: "13px" }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: "14px 10px" }}>
                    <Badge text={p.status === "active" ? "✓ Active" : p.status === "inactive" ? "⏸️ Inactive" : "📁 Archived"} color={p.status === "active" ? "green" : "gray"} />
                  </td>
                  <td style={{ padding: "14px 10px" }}><SeverityBadge severity={p.riskLevel} /></td>
                  <td style={{ padding: "14px 10px" }}>
                    <button style={{ padding: "6px 14px", background: `${C.primary}15`, border: `1px solid ${C.primary}30`, borderRadius: "8px", color: C.primary, fontSize: "12px", cursor: "pointer", fontWeight: 600 }} onClick={() => setActivePage("analyze")}>
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Reports Page ──────────────────────────────────────────────────────────

function ReportsPage() {
  const reports = [
    { id: 1, title: "Monthly Analysis Summary", date: "Jan 2024", type: "Summary", scans: 42, findings: 12, content: "This report summarizes all AI-powered medical image analyses completed in January 2024.\n\nTotal Scans Analyzed: 42\nAbnormalities Found: 12\nNormal Results: 30\n\nTop Findings:\n- 3 cases of pneumonia\n- 2 cases of cardiac abnormalities\n- 4 cases of nodules requiring follow-up\n- 3 other significant findings\n\nRecommendations:\n- Follow-up imaging for 7 cases\n- Specialist consultation for 5 cases\n- Routine follow-up for remaining cases" },
    { id: 2, title: "Radiological Report - Individual Case", date: "Jan 15, 2024", type: "Individual", scans: 1, findings: 2, content: "PATIENT: Garcia, Maria\nDATE: January 15, 2024\nTYPE: Chest X-Ray\n\nFINDINGS:\n- 2.3 cm nodule in right upper lobe\n- Mild pleural effusion left side\n\nIMPRESSION:\nPossible pulmonary nodule with pleural effusion. Recommend high-resolution CT for further characterization.\n\nRECOMMENDATIONS:\n- CT chest with contrast\n- Pulmonology consultation\n- Follow-up imaging in 3 months" },
    { id: 3, title: "Department Performance Q4", date: "Dec 2023", type: "Department", scans: 156, findings: 47, content: "QUARTERLY PERFORMANCE REPORT - Q4 2023\n\nOVERALL STATISTICS:\nTotal Scans: 156\nAbnormal Findings: 47 (30.1%)\nNormal Results: 109 (69.9%)\n\nBREAKDOWN BY TYPE:\n- X-Ray: 65 scans, 18 findings (27.7%)\n- MRI: 45 scans, 12 findings (26.7%)\n- CT Scan: 30 scans, 12 findings (40%)\n- Ultrasound: 16 scans, 5 findings (31.3%)\n\nCRITICAL CASES: 8\nURGENT CASES: 18\nROUTINE CASES: 130\n\nAI ACCURACY: 94.2% (based on specialist verification)" }
  ];

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Reports & Analytics</h1>
          <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>AI-generated clinical reports and performance analytics</p>
        </div>
        <button style={styles.btnPrimary}>📊 Generate New Report</button>
      </div>

      <div style={styles.grid4}>
        <StatCard icon="📊" label="Total Reports" value="47" color={C.primary} />
        <StatCard icon="🔬" label="Total Scans" value="342" color={C.secondary} />
        <StatCard icon="⚠️" label="Critical Findings" value="23" color={C.danger} />
        <StatCard icon="✅" label="Normal Results" value="319" color={C.accent} />
      </div>

      <div style={{ marginTop: "1.5rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <div style={styles.card}>
          <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "1rem" }}>📈 Analysis Trends</h2>
          {["X-Ray", "MRI", "CT Scan", "Ultrasound"].map((type, i) => {
            const pct = [65, 45, 30, 25][i];
            return (
              <div key={type} style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "13px", color: C.textMuted }}>{type}</span>
                  <span style={{ fontSize: "13px", fontWeight: 600 }}>{pct}%</span>
                </div>
                <div style={{ height: "6px", background: C.border, borderRadius: "10px" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg, ${[C.primary, C.secondary, C.accent, C.warning][i]}, ${[C.primaryDark, "#7C3AED", "#059669", "#D97706"][i]})`, borderRadius: "10px" }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={styles.card}>
          <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "1rem" }}>📋 Recent Reports</h2>
          {reports.map(r => (
            <div key={r.id} style={{ padding: "12px", background: C.cardLight, borderRadius: "10px", marginBottom: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontSize: "12px", color: C.textMuted, marginTop: "2px" }}>{r.date} • {r.scans} scans • {r.findings} findings</div>
                </div>
                <Badge text={r.type} color="purple" />
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <button style={{ fontSize: "12px", padding: "5px 12px", background: `${C.primary}15`, border: `1px solid ${C.primary}30`, borderRadius: "6px", color: C.primary, cursor: "pointer" }} onClick={() => alert(`Report: ${r.title}\n\n${r.content}`)}>View</button>
                <button style={{ fontSize: "12px", padding: "5px 12px", background: `${C.accent}15`, border: `1px solid ${C.accent}30`, borderRadius: "6px", color: C.accent, cursor: "pointer" }} onClick={() => downloadReport(r.title, r.content)}>📥 Download</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── History Page ──────────────────────────────────────────────────────────

function HistoryPage() {
  const history = [
    ...recentAnalyses,
    { id: 5, type: "Mammography", finding: "No suspicious masses", confidence: 93, date: "2d ago", severity: "low" },
    { id: 6, type: "PET Scan", finding: "Focal uptake suspicious region", confidence: 82, date: "3d ago", severity: "high" },
    { id: 7, type: "Bone Density", finding: "Osteopenia T-score -1.8", confidence: 97, date: "4d ago", severity: "medium" },
  ];

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Analysis History</h1>
        <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>All AI-powered image analyses</p>
      </div>
      <div style={styles.card}>
        {history.map((item, i) => (
          <div key={item.id} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "16px 0", borderBottom: i < history.length - 1 ? `1px solid ${C.border}20` : "none" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: `linear-gradient(135deg, ${C.primary}30, ${C.secondary}30)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0 }}>
              {item.type.includes("X-Ray") ? "🩻" : item.type.includes("MRI") ? "🧠" : item.type.includes("CT") ? "💊" : item.type.includes("Mammo") ? "🔬" : item.type.includes("PET") ? "⚡" : "🦴"}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "14px", fontWeight: 600 }}>{item.type}</div>
              <div style={{ fontSize: "13px", color: C.textMuted, marginTop: "2px" }}>{item.finding}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <SeverityBadge severity={item.severity} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "16px", fontWeight: 700, color: C.accent }}>{item.confidence}%</div>
                <div style={{ fontSize: "12px", color: C.textDim }}>{item.date}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Settings Page ─────────────────────────────────────────────────────────

function SettingsPage({ user }) {
  const [notifications, setNotifications] = useState(true);
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  const Toggle = ({ val, set, label, desc }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: `1px solid ${C.border}20` }}>
      <div>
        <div style={{ fontSize: "14px", fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: "12px", color: C.textMuted, marginTop: "2px" }}>{desc}</div>
      </div>
      <div onClick={() => set(!val)} style={{ width: "44px", height: "24px", borderRadius: "12px", background: val ? C.primary : C.border, cursor: "pointer", position: "relative", transition: "background 0.3s" }}>
        <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#fff", position: "absolute", top: "2px", left: val ? "22px" : "2px", transition: "left 0.3s" }} />
      </div>
    </div>
  );

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Settings</h1>
        <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>Manage your account and preferences</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <div style={styles.card}>
          <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "1.25rem" }}>👤 Profile</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "1.5rem" }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", fontWeight: 700, color: "#fff" }}>{user.avatar}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: "16px" }}>{user.name}</div>
              <div style={{ color: C.textMuted, fontSize: "13px" }}>{user.email}</div>
              <div style={{ marginTop: "4px" }}><Badge text={user.role === "doctor" ? user.specialty || "Doctor" : "Patient"} color="blue" /></div>
            </div>
          </div>
          {[{ l: "Full Name", v: user.name }, { l: "Email", v: user.email }, { l: "Department", v: user.specialty || "General" }].map(f => (
            <div key={f.l} style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>{f.l}</label>
              <input style={styles.input} defaultValue={f.v} />
            </div>
          ))}
          <button style={{ ...styles.btnPrimary, width: "100%", padding: "12px" }}>Save Changes</button>
        </div>

        <div style={styles.card}>
          <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "1.25rem" }}>⚙️ Preferences</h2>
          <Toggle val={notifications} set={setNotifications} label="Analysis Notifications" desc="Get notified when AI analysis completes" />
          <Toggle val={autoAnalyze} set={setAutoAnalyze} label="Auto-Analyze on Upload" desc="Automatically run analysis on new uploads" />
          <Toggle val={highContrast} set={setHighContrast} label="High Contrast Mode" desc="Enhance image contrast for viewing" />
          <div style={{ marginTop: "1.5rem" }}>
            <h3 style={{ fontSize: "14px", fontWeight: 600, marginBottom: "0.75rem" }}>🔑 AI Model Settings</h3>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>AI Provider</label>
              <select style={styles.input}><option>Google Gemini 1.5 Flash</option><option>Gemini 1.5 Pro</option></select>
            </div>
            <div style={{ marginBottom: "1rem" }}>
              <label style={styles.label}>Analysis Sensitivity</label>
              <select style={styles.input}><option>Standard</option><option>High Sensitivity</option><option>Research Mode</option></select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Patient Home ──────────────────────────────────────────────────────────

function PatientHome({ user, setActivePage }) {
  const patientScans = [
    { id: 1, type: "Chest X-Ray", date: "Jan 15, 2024", status: "Completed", finding: "Clear lungs, normal heart size", severity: "low", confidence: 92 },
    { id: 2, type: "MRI Brain", date: "Jan 10, 2024", status: "Completed", finding: "No abnormalities detected", severity: "low", confidence: 96 },
    { id: 3, type: "CT Abdomen", date: "Jan 5, 2024", status: "Completed", finding: "Normal liver and pancreas", severity: "low", confidence: 94 },
    { id: 4, type: "Ultrasound Pelvis", date: "Dec 28, 2023", status: "Pending", finding: "Awaiting analysis", severity: "medium", confidence: 0 },
  ];
  const totalScans = patientScans.length;
  const completedScans = patientScans.filter(s => s.status === "Completed").length;
  const normalResults = patientScans.filter(s => s.severity === "low").length;

  return (
    <div style={styles.pageContent}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Hello, {user?.name ? user.name.split(" ")[0] : "User"} 👋</h1>
        <p style={{ color: C.textMuted, marginTop: "4px", fontSize: "14px" }}>Email: {user.email} • Role: {user.role}</p>
      </div>
      <div style={styles.grid3}>
        <StatCard icon="🩻" label="Total Scans" value={totalScans} color={C.primary} />
        <StatCard icon="✅" label="Normal Results" value={normalResults} color={C.accent} />
        <StatCard icon="⏳" label="Pending" value={totalScans - completedScans} color={C.warning} />
      </div>
      <div style={{ marginTop: "1.5rem", display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1rem" }}>
        <div style={styles.card}>
          <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "1rem" }}>📋 Your Medical Scans</h2>
          {patientScans.map(scan => (
            <div key={scan.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px", background: C.cardLight, borderRadius: "10px", marginBottom: "8px" }}>
              <div style={{ fontSize: "24px" }}>{scan.type.includes("X-Ray") ? "🩻" : scan.type.includes("MRI") ? "🧠" : scan.type.includes("CT") ? "💊" : "🔊"}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "13px", fontWeight: 600 }}>{scan.type}</div>
                <div style={{ fontSize: "12px", color: C.textMuted }}>{scan.date} • {scan.finding}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <Badge text={scan.status === "Completed" ? "✓ Done" : "⏳ Pending"} color={scan.status === "Completed" ? "green" : "yellow"} />
                {scan.confidence > 0 && <div style={{ fontSize: "12px", color: C.accent, marginTop: "4px", fontWeight: 600 }}>{scan.confidence}%</div>}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ ...styles.card, textAlign: "center", cursor: "pointer" }} onClick={() => setActivePage("analyze")}>
            <div style={{ fontSize: "40px", marginBottom: "0.5rem" }}>🔬</div>
            <div style={{ fontWeight: 600, color: C.primary }}>Upload New Scan</div>
            <div style={{ fontSize: "13px", color: C.textMuted, marginTop: "4px" }}>Get instant AI analysis</div>
          </div>
          <div style={{ ...styles.card, textAlign: "center", cursor: "pointer" }} onClick={() => setActivePage("results")}>
            <div style={{ fontSize: "40px", marginBottom: "0.5rem" }}>📊</div>
            <div style={{ fontWeight: 600, color: C.secondary }}>View Reports</div>
            <div style={{ fontSize: "13px", color: C.textMuted, marginTop: "4px" }}>Download your results</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main App Shell ────────────────────────────────────────────────────────

function AppShell({ user, onLogout }) {
  const [activePage, setActivePage] = useState(user.role === "doctor" ? "dashboard" : "patient-home");

  const pageTitle = {
    dashboard: "Dashboard", analyze: "Image Analysis", patients: "Patients",
    reports: "Reports", history: "History", settings: "Settings",
    "patient-home": "Home", results: "My Results", profile: "Profile"
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard": return <DoctorDashboard user={user} setActivePage={setActivePage} />;
      case "analyze": return <AnalysisPage user={user} />;
      case "patients": return <PatientsPage setActivePage={setActivePage} />;
      case "reports": return <ReportsPage />;
      case "history": return <HistoryPage />;
      case "settings": return <SettingsPage user={user} />;
      case "patient-home": return <PatientHome user={user} setActivePage={setActivePage} />;
      case "results": return <HistoryPage />;
      case "profile": return <SettingsPage user={user} />;
      default: return <DoctorDashboard user={user} setActivePage={setActivePage} />;
    }
  };

  return (
    <div style={styles.layout}>
      <Sidebar user={user} activePage={activePage} setActivePage={setActivePage} onLogout={onLogout} />
      <div style={styles.mainContent}>
        <div style={styles.topbar}>
          <div>
            <div style={{ fontWeight: 600, fontSize: "16px" }}>{pageTitle[activePage] || "Dashboard"}</div>
            <div style={{ fontSize: "12px", color: C.textMuted }}>MedAI Analysis Suite</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ padding: "8px 14px", background: `${C.accent}15`, border: `1px solid ${C.accent}30`, borderRadius: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: C.accent }} />
              <span style={{ fontSize: "12px", color: C.accent, fontWeight: 600 }}>AI Online</span>
            </div>
            <div style={{ fontSize: "13px", color: C.textMuted }}>🔔</div>
            <div style={{ width: "34px", height: "34px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.primary}, ${C.secondary})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 700, color: "#fff" }}>
              {user.avatar}
            </div>
          </div>
        </div>
        {renderPage()}
      </div>
    </div>
  );
}

// ─── Root ──────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  const handleLogin = (u) => { setUser(u); setPage("app"); };
  const handleLogout = () => { localStorage.removeItem('token'); setUser(null); setPage("login"); };

  return (
    <div style={styles.app}>
      {page === "signup" && <SignupPage onNavigate={setPage} />}
      {page === "login" && <LoginPage onLogin={handleLogin} onNavigate={setPage} />}
      {page === "app" && user && <AppShell user={user} onLogout={handleLogout} />}
    </div>
  );
}
