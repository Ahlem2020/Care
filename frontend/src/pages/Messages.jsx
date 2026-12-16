import { useEffect, useState, useRef } from 'react';
import { api, wsUrl } from '../api';
import { useAuth } from '../auth';
import { Icon, Avatar } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Messages() {
  const { user }   = useAuth();
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [active, setActive]   = useState(null);
  const [msgs, setMsgs]       = useState([]);
  const [text, setText]       = useState('');
  const ws  = useRef(null);
  const end = useRef(null);

  useEffect(() => {
    api.doctors().then((ds) => {
      const others = ds.filter((d) => d.id !== user.id);
      setDoctors(others);
      if (others[0]) setActive(others[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const sock = new WebSocket(wsUrl());
      sock.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        setMsgs((prev) => prev.concat(m));
      };
      ws.current = sock;
      return () => sock.close();
    } catch { /* ws optional */ }
  }, []);

  useEffect(() => {
    if (active) api.conversation(active.id).then(setMsgs).catch(() => {});
  }, [active]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const visible = msgs.filter(
    (m) =>
      active &&
      ((m.sender_id === user.id && m.recipient_id === active.id) ||
       (m.sender_id === active.id && m.recipient_id === user.id)),
  );

  const send = async () => {
    const body = text.trim();
    if (!body || !active) return;
    setText('');
    try {
      if (ws.current?.readyState === 1) {
        ws.current.send(JSON.stringify({ recipient_id: active.id, patient_id: null, body }));
      } else {
        const m = await api.sendMessage({ recipient_id: active.id, body });
        setMsgs((prev) => prev.concat(m));
      }
    } catch {
      toast('Erreur lors de l\'envoi du message.', 'error');
      setText(body);
    }
  };

  const fmt = (ts) =>
    new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className="secthead">
        <h2>Messagerie</h2>
        <span className="chip c-act" style={{ marginLeft: 8 }}><span className="sd" />Temps réel</span>
      </div>

      <div className="chatwrap">
        {/* Contact list */}
        <div className="clist">
          <div className="clist-hd">
            <h4>Confrères</h4>
          </div>
          {doctors.map((d) => (
            <div
              key={d.id}
              className={`crow ${active?.id === d.id ? 'on' : ''}`}
              onClick={() => setActive(d)}
            >
              <Avatar role={d.role} gender={d.avatar_gender} variant={d.avatar_variant} accent={d.avatar_accent} name={d.full_name} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{d.full_name}</b>
                <small>{d.specialty || 'Médecin'}</small>
              </div>
            </div>
          ))}
          {doctors.length === 0 && (
            <p className="empty" style={{ padding: '16px 14px', fontSize: 12 }}>
              Aucun confrère disponible.
            </p>
          )}
        </div>

        {/* Conversation */}
        <div className="conv">
          {active ? (
            <>
              <div className="chh">
                <Avatar role={active.role} gender={active.avatar_gender} variant={active.avatar_variant} accent={active.avatar_accent} name={active.full_name} size={34} />
                <div>
                  <b style={{ fontSize: 14, display: 'block' }}>{active.full_name}</b>
                  <span style={{ fontSize: 11.5, color: 'var(--color-ink-muted)' }}>
                    {active.specialty || 'Médecin'}
                  </span>
                </div>
                <span className="chip c-ok" style={{ marginLeft: 'auto' }}><span className="sd" />En ligne</span>
              </div>

              <div className="msgs">
                {visible.length === 0 && (
                  <div style={{ textAlign: 'center', color: 'var(--color-ink-muted)', fontSize: 13, marginTop: 32 }}>
                    Démarrez la conversation avec {active.full_name}
                  </div>
                )}
                {visible.map((m) => (
                  <div key={m.id} className={`msg ${m.sender_id === user.id ? 'me' : 'them'}`}>
                    {m.body}
                    <div className="t">{fmt(m.created_at)}</div>
                  </div>
                ))}
                <div ref={end} />
              </div>

              <div className="cbar">
                <input
                  className=""
                  value={text}
                  placeholder={`Message à ${active.full_name}…`}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
                />
                <button className="send" onClick={send} disabled={!text.trim()}>
                  <Icon name="send" size={17} />
                </button>
              </div>
            </>
          ) : (
            <div className="center" style={{ color: 'var(--color-ink-muted)', fontSize: 13 }}>
              Sélectionnez un confrère pour démarrer
            </div>
          )}
        </div>
      </div>
    </>
  );
}
