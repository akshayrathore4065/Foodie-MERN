import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';

export function Blogs() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    api('/blogs').then((d) => setList(Array.isArray(d) ? d : [])).catch((e) => setErr(e.message));
  }, []);
  return (
    <div className="container">
      <h1>Food & Restaurant Blog</h1>
      {err && <div className="alert">⚠️ {err}</div>}
      <div className="grid">
        {list.map((b) => (
          <Link key={b._id} to={`/blog/${b.slug}`} className="card blog">
            <div className="blog-img">{b.emoji}</div>
            <div className="pad"><span className="tag mid">{b.category}</span><h3>{b.title}</h3><p className="muted">{b.excerpt}</p><small className="muted">{b.author} · {b.date}</small></div>
          </Link>))}
      </div>
    </div>
  );
}

export function BlogDetails() {
  const { slug } = useParams();
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/blogs/' + slug).then(setB).catch((e) => setErr(e.message)); }, [slug]);
  if (err) return <div className="container empty">{err}</div>;
  if (!b) return <div className="container empty">Loading…</div>;
  return (
    <div className="container narrow">
      <Link to="/blog" className="link">← Back to blog</Link>
      <div className="blog-hero">{b.emoji}</div>
      <span className="tag mid">{b.category}</span>
      <h1>{b.title}</h1>
      <p className="muted">By {b.author} · {b.date}</p>
      {(b.content || []).map((p, i) => <p key={i} className="lead-sm">{p}</p>)}
    </div>
  );
}
