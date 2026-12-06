import { useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';

export function About() {
  return (
    <div className="container narrow">
      <h1>About Foodie</h1>
      <p className="lead">Foodie connects hungry people with the best local restaurants — fast, fresh and simple.</p>
      <div className="grid three">
        {[['🚀', 'Fast delivery', 'Average delivery under 35 minutes from kitchens near you.'], ['🤝', 'Local partners', 'We support neighbourhood restaurants and home chefs.'], ['🤖', 'Smart picks', 'Our AI learns your taste to recommend dishes you’ll love.']].map(([e, t, d]) => (
          <div key={t} className="card pad center"><div className="emoji-lg">{e}</div><h3>{t}</h3><p className="muted">{d}</p></div>))}
      </div>
      <div className="card pad"><h3>Our mission</h3><p>To make great food accessible to everyone, while helping restaurants grow with technology. This platform is built with the MERN stack — MongoDB, Express, React and Node.js.</p></div>
      <div className="stats">{[['500+', 'Restaurants'], ['50K+', 'Happy customers'], ['25', 'Cities'], ['4.6★', 'Avg. rating']].map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
    </div>
  );
}

export function Contact() {
  const { notify } = useApp();
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return notify('Enter a valid email');
    setBusy(true);
    try { const r = await api('/contact', { method: 'POST', body: f }); notify(r.message); setF({ name: '', email: '', subject: '', message: '' }); }
    catch (er) { notify(er.message); } finally { setBusy(false); }
  };
  return (
    <div className="container narrow">
      <h1>Contact Us</h1>
      <div className="listing contact">
        <div className="card pad"><h3>Get in touch</h3><p>📍 12, MG Road, Bengaluru</p><p>📞 +91 98765 43210</p><p>✉️ support@foodie.example</p><p>🕒 Open daily 8 AM – 11 PM</p></div>
        <form className="card pad form" onSubmit={submit}>
          <input placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
          <textarea rows="5" placeholder="Message" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </div>
    </div>
  );
}
