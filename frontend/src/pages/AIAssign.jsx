import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Icon, Avatar, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';

export default function AIAssign() {
  const [patients, setPatients] = useState([]);
  const [pid, setPid]           = useState('');
  const [exams, setExams]       = useState([]);
  const [examId, setExamId]     = useState('');
  const [sugg, setSugg]         = useState([]);
  const [loading, setLoading]   = useState(false);
  const nav = useNavigate();
  const toast = useToast();

  useEffect(() => { api.patients().then(setPatients).catch(() => {}); }, []);

  useEffect(() => {
    setExams([]); setExamId(''); setSugg([]);
    if (pid) api.examsForPatient(pid).then(setExams).catch(() => {});
  }, [pid]);

  useEffect(() => {
    setSugg([]);
    if (examId) {
      setLoading(true);
      api.suggest(examId).then((r) => { setSugg(r); setLoading(false); }).catch(() => setLoading(false));
    }
  }, [examId]);

  const exam    = exams.find((e) => String(e.id) === String(examId));
  const patient = patients.find((p) => String(p.id) === String(pid));

  const assign = async (doctorId, name) => {
    await api.assign(examId, doctorId);
    toast(`Examen affecté à ${name}. Le médecin a été notifié.`);
    api.suggest(examId).then(setSugg);
  };

  return (
    <>
      <div className="secthead"><h2>Affectation intelligente</h2></div>

      {/* Selectors */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="cb" style={{ paddingTop: 14 }}>
          <div className="row2">
            <div className="field">
              <label>Patient</label>
              <select value={pid} onChange={(e) => setPid(e.target.value)}>
                <option value="">— sélectionner —</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.first_name} {p.last_name} — {p.condition}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Examen</label>
              <select value={examId} onChange={(e) => setExamId(e.target.value)} disabled={!pid}>
                <option value="">— sélectionner —</option>
                {exams.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.exam_type} ({e.specialty})
                  </option>
                ))}
              </select>
            </div>
          </div>
          {pid && exams.length === 0 && (
            <div style={{
              background: 'var(--color-warn-bg)', border: '1px solid var(--color-warn)',
              borderRadius: 'var(--radius-sm)', padding: '12px 15px',
              display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: 'var(--color-warn)',
              marginTop: 8,
            }}>
              <Icon name="bell" size={16} />
              <span>
                Ce patient n'a pas encore d'examen prescrit.{' '}
                <button
                  style={{ color: 'var(--color-ink)', fontWeight: 600, textDecoration: 'underline', fontSize: 13 }}
                  onClick={() => nav(`/patients/${pid}`)}
                >
                  Ouvrir son dossier → onglet Examens
                </button>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* AI + suggestions */}
      {exam && (
        <div className="aiwrap">
          {/* Left: AI context */}
          <div className="aibox">
            <span className="tg">
              <Icon name="spark" size={13} />
              Assistant d'orientation IA
            </span>
            <h3>{patient?.first_name} {patient?.last_name}</h3>
            <p>
              {patient?.condition}. Examen requis :{' '}
              <b style={{ color: 'var(--color-ink)' }}>{exam.exam_type}</b>{' '}
              — spécialité <b style={{ color: 'var(--color-ink)' }}>{exam.specialty}</b>.
            </p>
            <div className="reason" style={{ marginTop: 14 }}>
              Critères de sélection : <b>spécialité</b> · <b>charge actuelle</b> · <b>habilitation</b>
              <br />
              <span style={{ opacity: .7, fontSize: 11 }}>
                V2 : proximité géographique · L'IA propose, le médecin valide.
              </span>
            </div>

            {/* Steps */}
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                ['1', 'Analyse du cas patient', 'ok'],
                ['2', 'Recherche des spécialistes', 'ok'],
                ['3', 'Classement par correspondance', 'ok'],
                ['4', 'Validation par le médecin', 'wait'],
              ].map(([n, label, status]) => (
                <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: '50%',
                    background: status === 'ok' ? 'var(--color-ink)' : 'rgba(91,127,255,.2)',
                    color: status === 'ok' ? 'white' : 'var(--color-ink)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 700, flexShrink: 0,
                  }}>{n}</span>
                  <span style={{ color: status === 'ok' ? 'var(--color-ink-soft)' : 'var(--color-ink-muted)' }}>{label}</span>
                  {status === 'ok' && <Icon name="check" size={13} style={{ marginLeft: 'auto', color: 'var(--color-ok)' }} />}
                </div>
              ))}
            </div>
          </div>

          {/* Right: suggestions */}
          <div>
            {loading && (
              <div style={{ padding: '20px 0' }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skel-row" style={{ marginBottom: 10 }}>
                    <div className="skel skel-circle" style={{ width: 38, height: 38 }} />
                    <div style={{ flex: 1 }}>
                      <div className="skel skel-block" style={{ width: '50%', height: 13, marginBottom: 6 }} />
                      <div className="skel skel-block" style={{ width: '70%', height: 10 }} />
                    </div>
                    <div className="skel skel-block" style={{ width: 50, height: 24 }} />
                  </div>
                ))}
              </div>
            )}

            {!loading && (
              <>
                <p className="empty" style={{ marginBottom: 10 }}>
                  Suggestions classées par correspondance :
                </p>

                {sugg.map((s) => {
                  const matchColor = s.match >= 80 ? 'var(--color-ok)' : s.match >= 60 ? 'var(--color-warn)' : 'var(--color-ink-muted)';
                  return (
                    <div key={s.doctor_id} style={{ marginBottom: 10 }}>
                      <div className="sugg">
                        <Avatar role="doctor" gender={s.avatar_gender} variant={s.avatar_variant} accent={s.avatar_accent} name={s.full_name} size={38} />
                        <div>
                          <b style={{ fontSize: 13.5, display: 'block' }}>{s.full_name}</b>
                          <small style={{ color: 'var(--color-ink-muted)', fontSize: 12 }}>
                            {s.specialty} · {s.active_cases} cas actifs
                          </small>
                        </div>
                        <div className="pct">
                          <b style={{ color: matchColor }}>{s.match} %</b>
                          <small>correspondance</small>
                        </div>
                      </div>
                      <div className="reason" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 0 }}>
                        <span style={{ flex: 1 }}>{s.reason}</span>
                        <button
                          className="btn tl sm"
                          style={{ flexShrink: 0 }}
                          onClick={() => assign(s.doctor_id, s.full_name)}
                        >
                          <Icon name="check" size={13} />Affecter
                        </button>
                      </div>
                    </div>
                  );
                })}

                {sugg.length === 0 && (
                  <p className="empty" style={{ textAlign: 'center', padding: '20px 0' }}>
                    Sélectionnez un examen pour voir les suggestions.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
