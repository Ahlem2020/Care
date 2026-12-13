import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Icon, Avatar, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';

const age = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 3.15576e10) : null);

const METRICS = {
  glycemia:      { label: 'Glycémie',   unit: 'g/L',  color: '#B89030' },
  weight:        { label: 'Poids',      unit: 'kg',   color: '#2E7D32' },
  blood_pressure:{ label: 'Tension',    unit: 'mmHg', color: '#C47600' },
};

function Spark({ points, color }) {
  if (!points.length) return null;
  const w = 120, h = 36, min = Math.min(...points), max = Math.max(...points), rng = max - min || 1;
  const pts = points
    .map((v, i) => `${(i / (points.length - 1 || 1)) * w},${h - 4 - ((v - min) / rng) * (h - 8)}`)
    .join(' ');
  return (
    <svg width="100%" height="36" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [p, setP] = useState(null);
  const [tab, setTab] = useState('clin');

  useEffect(() => { api.patient(id).then(setP).catch(() => nav('/patients')); }, [id]);
  if (!p) return (
    <div style={{ padding: '0 0 24px' }}>
      <div className="skel skel-block" style={{ width: 120, height: 14, marginBottom: 20 }} />
      <div style={{ background: 'var(--color-ground))', border: '1px solid var(--color-line))', borderRadius: 'var(--radius-lg))', padding: 20, display: 'flex', gap: 18, alignItems: 'center', marginBottom: 18 }}>
        <div className="skel skel-circle" style={{ width: 56, height: 56 }} />
        <div style={{ flex: 1 }}>
          <div className="skel skel-block" style={{ width: 180, height: 18, marginBottom: 8 }} />
          <div className="skel skel-block" style={{ width: 260, height: 12 }} />
        </div>
      </div>
    </div>
  );

  const TABS = [
    ['clin', 'Clinique'],
    ['exam', 'Examens'],
    ['doc',  'Documents & OCR'],
    ['hist', 'Historique'],
    ['ord',  'Ordonnances'],
  ];

  return (
    <>
      <button className="back-btn" onClick={() => nav('/patients')}>
        <Icon name="back" size={15} />Retour aux patients
      </button>

      {/* Patient header */}
      <div className="phead">
        <Avatar name={`${p.first_name} ${p.last_name}`} size={56} />
        <div style={{ flex: 1 }}>
          <h2>{p.first_name} {p.last_name}</h2>
          <div className="meta">
            {p.sex || '—'} · né(e) le <b>{p.birth_date || '—'}</b>
            {age(p.birth_date) != null && ` (${age(p.birth_date)} ans)`}
            · Dossier <b>#PT-{p.id}</b>
            {p.insurance_regime && <> · Régime <b>{p.insurance_regime}</b></>}
          </div>
        </div>
        <StatusChip value={p.status} />
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'clin' && <Clinical id={id} toast={toast} />}
      {tab === 'exam' && <Exams id={id} toast={toast} />}
      {tab === 'doc'  && <Documents id={id} toast={toast} />}
      {tab === 'hist' && <History id={id} toast={toast} />}
      {tab === 'ord'  && <Prescriptions id={id} toast={toast} />}
    </>
  );
}

/* ─── Clinical ───────────────────────────────────── */
function Clinical({ id, toast }) {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const load = () => api.clinical(id).then(setRows).catch(() => {});
  useEffect(() => { load(); }, [id]);
  const byMetric = (m) => rows.filter((r) => r.metric === m);

  return (
    <>
      <div className="secthead" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15 }}>Constantes cliniques</h2>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Ajouter une mesure
        </button>
      </div>

      <div className="clinrow">
        {Object.entries(METRICS).map(([key, { label, unit, color }]) => {
          const series = byMetric(key);
          const last   = series[series.length - 1];
          return (
            <div className="clincard" key={key} style={{ borderTop: `3px solid ${color}` }}>
              <div className="lab">{label}</div>
              <div className="v">
                {last ? last.value : '—'}
                {last && <span> {unit}</span>}
              </div>
              {series.length > 1 && (
                <div style={{ marginTop: 10 }}>
                  <Spark points={series.map((r) => r.value)} color={color} />
                </div>
              )}
              {series.length === 0 && (
                <div className="empty" style={{ marginTop: 6, fontSize: 12 }}>Aucune mesure</div>
              )}
            </div>
          );
        })}
      </div>

      {open && (
        <ClinicalModal
          id={id}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Mesure enregistrée.'); }}
        />
      )}
    </>
  );
}

function ClinicalModal({ id, onClose, onSaved }) {
  const [metric, setMetric] = useState('glycemia');
  const [value, setValue]   = useState('');
  const [busy, setBusy]     = useState(false);

  const save = async () => {
    const v = parseFloat(value);
    if (!v) return;
    setBusy(true);
    try { await api.addClinical(id, { metric, value: v }); onSaved(); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Nouvelle mesure clinique</h3>
        <div className="row2">
          <div className="field">
            <label>Type de constante</label>
            <select value={metric} onChange={(e) => setMetric(e.target.value)}>
              <option value="glycemia">Glycémie (g/L)</option>
              <option value="weight">Poids (kg)</option>
              <option value="blood_pressure">Tension artérielle (mmHg)</option>
            </select>
          </div>
          <div className="field">
            <label>Valeur</label>
            <input
              type="number" step="0.01" value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={metric === 'glycemia' ? '1.20' : metric === 'weight' ? '72' : '120'}
              autoFocus
            />
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={busy || !value} onClick={save}>
            <Icon name="check" size={14} />{busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Exams ──────────────────────────────────────── */
function Exams({ id, toast }) {
  const [rows, setRows]     = useState([]);
  const [types, setTypes]   = useState([]);
  const [open, setOpen]     = useState(false);
  const load = () => api.examsForPatient(id).then(setRows).catch(() => {});

  useEffect(() => {
    load();
    api.examTypes().then(setTypes).catch(() => {});
  }, [id]);

  const STATUS_LABEL = { to_do: 'À faire', in_progress: 'En cours', done: 'Terminé' };

  return (
    <>
      <div className="secthead" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15 }}>Examens prescrits</h2>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Prescrire un examen
        </button>
      </div>

      {rows.length === 0 && (
        <div style={{
          background: 'var(--color-ground))', border: '1px solid var(--color-line))',
          borderRadius: 'var(--radius-lg))', padding: '40px 24px',
          textAlign: 'center', boxShadow: 'var(--shadow-sm))',
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 'var(--radius))',
            background: 'var(--color-accent-soft))', color: 'var(--color-ink))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px',
          }}>
            <Icon name="stethoscope" size={22} />
          </div>
          <p style={{ fontWeight: 600, color: 'var(--color-ink))', marginBottom: 6 }}>Aucun examen prescrit</p>
          <p style={{ color: 'var(--color-ink-muted))', fontSize: 13, marginBottom: 16 }}>
            Prescrivez un examen pour activer l'affectation IA.
          </p>
          <button className="btn sm" onClick={() => setOpen(true)}>
            <Icon name="plus" size={14} />Prescrire un examen
          </button>
        </div>
      )}

      {rows.map((e) => (
        <div className="exam-card" key={e.id}>
          <div className="exam-ico"><Icon name="stethoscope" size={18} /></div>
          <div className="exam-info">
            <b>{e.exam_type}</b>
            <small>Spécialité : {e.specialty}</small>
          </div>
          <StatusChip value={e.status || 'to_do'} label={STATUS_LABEL[e.status] || e.status} />
        </div>
      ))}

      {open && (
        <ExamModal
          patientId={id}
          types={types}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Examen prescrit. Utilisez l\'Affectation IA pour assigner un médecin.'); }}
        />
      )}
    </>
  );
}

function ExamModal({ patientId, types, onClose, onSaved }) {
  const [examType, setExamType] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [busy, setBusy] = useState(false);

  const handleTypeChange = (e) => {
    const name = e.target.value;
    setExamType(name);
    const found = types.find((t) => t.name === name);
    if (found) setSpecialty(found.specialty);
  };

  const save = async () => {
    if (!examType || !specialty) return;
    setBusy(true);
    try {
      await api.createExam({ patient_id: Number(patientId), exam_type: examType, specialty });
      onSaved();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Prescrire un examen</h3>

        {types.length > 0 ? (
          <div className="field">
            <label>Type d'examen</label>
            <select value={examType} onChange={handleTypeChange}>
              <option value="">— sélectionner —</option>
              {types.map((t) => (
                <option key={t.id} value={t.name}>{t.name} ({t.specialty})</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="field">
            <label>Type d'examen</label>
            <input
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              placeholder="Ex. : ECG, IRM cérébrale…"
              autoFocus
            />
          </div>
        )}

        <div className="field">
          <label>Spécialité requise</label>
          <input
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            placeholder="Ex. : Cardiologie, Neurologie…"
          />
        </div>

        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={busy || !examType || !specialty} onClick={save}>
            <Icon name="check" size={14} />{busy ? 'Enregistrement…' : 'Prescrire'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Documents ──────────────────────────────────── */
function Documents({ id, toast }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const ref = useRef();

  const load = () => api.documents(id).then(setRows).catch(() => {});
  useEffect(() => { load(); }, [id]);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    try {
      await api.uploadDocument(id, file);
      load();
      toast('Document téléversé et indexé par OCR.');
    } catch {
      toast('Erreur lors du téléversement.', 'error');
    } finally {
      setBusy(false);
      ref.current.value = '';
    }
  };

  return (
    <>
      <div className="ocrbox">
        <Icon name="spark" size={18} />
        <div>
          <b>OCR automatique</b> — à l'upload, le système détecte le{' '}
          <em style={{ color: 'var(--color-ink))', fontStyle: 'normal', fontWeight: 600 }}>nom du médecin</em> et la{' '}
          <em style={{ color: 'var(--color-ink))', fontStyle: 'normal', fontWeight: 600 }}>date d'examen</em>, puis classe le document.
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <button className="btn sm" disabled={busy} onClick={() => ref.current.click()}>
          <Icon name="up" size={15} />
          {busy ? 'Téléversement…' : 'Téléverser un document'}
        </button>
        <input type="file" hidden ref={ref} onChange={upload} />
      </div>

      {rows.map((d) => (
        <div className="docrow" key={d.id}>
          <div className="fic">{(d.filename.split('.').pop() || 'DOC').toUpperCase().slice(0, 3)}</div>
          <div style={{ flex: 1 }}>
            <b style={{ fontSize: 13.5, color: 'var(--color-ink))' }}>{d.filename}</b>
            <div className="ocrline">
              Médecin : <em>{d.ocr_doctor_name || '—'}</em> · Date : <em>{d.ocr_exam_date || '—'}</em>
            </div>
          </div>
          <StatusChip value={d.ocr_status} />
        </div>
      ))}

      {rows.length === 0 && (
        <p className="empty" style={{ textAlign: 'center', padding: '24px 0' }}>
          Aucun document. Téléversez un PDF pour tester l'OCR.
        </p>
      )}
    </>
  );
}

/* ─── History ────────────────────────────────────── */
function History({ id, toast }) {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const load = () => api.history(id).then(setRows).catch(() => {});
  useEffect(() => { load(); }, [id]);
  const finalize = async (hid) => {
    await api.finalizeDraft(id, hid);
    load();
    toast('Note validée.');
  };

  return (
    <>
      <div className="secthead" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15 }}>Historique chronologique</h2>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Ajouter une note
        </button>
      </div>

      <div className="hist">
        {rows.map((h) => (
          <div className="hitem" key={h.id}>
            <div className={`hdot ${h.is_draft ? 'draft' : ''}`} />
            <div className="hbody">
              <div className="ht">
                <b>{h.title}</b>
                {h.is_draft && <StatusChip value="pending" label="Brouillon" />}
                <span className="when">{new Date(h.created_at).toLocaleDateString('fr-FR')}</span>
              </div>
              {h.detail && <div className="hm">{h.detail}</div>}
              {h.is_draft && (
                <button
                  className="btn tl sm"
                  style={{ marginTop: 8 }}
                  onClick={() => finalize(h.id)}
                >
                  <Icon name="check" size={14} />Valider le brouillon
                </button>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="empty">Aucune entrée dans l'historique.</p>}
      </div>

      {open && (
        <NoteModal
          id={id}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Note ajoutée à l\'historique.'); }}
        />
      )}
    </>
  );
}

function NoteModal({ id, onClose, onSaved }) {
  const [title, setTitle]   = useState('');
  const [detail, setDetail] = useState('');

  const save = async (isDraft) => {
    await api.addHistory(id, { title, detail, is_draft: isDraft });
    onSaved();
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Nouvelle note / observation</h3>
        <div className="field">
          <label>Titre</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Consultation de suivi…" autoFocus />
        </div>
        <div className="field">
          <label>Détail</label>
          <textarea rows={4} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Observations cliniques, remarques…" />
        </div>
        <div className="modal-actions">
          <button className="btn gh" onClick={() => save(true)} disabled={!title}>
            Enregistrer en brouillon
          </button>
          <button className="btn" onClick={() => save(false)} disabled={!title}>
            <Icon name="check" size={14} />Valider
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Prescriptions ──────────────────────────────── */
function Prescriptions({ id, toast }) {
  const [rows, setRows]           = useState([]);
  const [templates, setTemplates] = useState([]);

  const load = () => api.prescriptions(id).then(setRows).catch(() => {});
  useEffect(() => { load(); api.templates().then(setTemplates).catch(() => {}); }, [id]);

  const fromTemplate = async (t) => {
    await api.addPrescription(id, {
      patient_id: Number(id),
      template_name: t.name,
      lines: t.lines,
      is_draft: false,
    });
    load();
    toast(`Ordonnance « ${t.name} » créée.`);
  };

  return (
    <>
      <div className="secthead" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 15 }}>Ordonnances</h2>
      </div>

      {templates.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <p className="empty" style={{ marginBottom: 8 }}>Créer depuis un modèle :</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {templates.map((t) => (
              <button key={t.id} className="btn gh sm" onClick={() => fromTemplate(t)}>
                <Icon name="rx" size={14} />{t.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {rows.map((rx) => (
        <div className="rx" key={rx.id} style={{ marginBottom: 14 }}>
          <div className="rxh">
            <div>
              <b>Ordonnance</b>
              <div style={{ fontSize: 11.5, color: 'var(--color-ink-muted))', marginTop: 2 }}>
                Modèle : {rx.template_name || '—'}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--color-ink-muted))' }}>
              {new Date(rx.created_at).toLocaleDateString('fr-FR')}
              {rx.is_draft && <span style={{ color: 'var(--color-ink-soft))' }}> · brouillon</span>}
            </div>
          </div>
          {rx.lines.map((l, i) => <div className="med" key={i}>{l}</div>)}
        </div>
      ))}

      {rows.length === 0 && (
        <p className="empty" style={{ textAlign: 'center', padding: '24px 0' }}>
          {templates.length === 0
            ? 'Aucune ordonnance. Créez d\'abord un modèle dans l\'onglet Ordonnances.'
            : 'Aucune ordonnance. Utilisez un modèle ci-dessus.'}
        </p>
      )}
    </>
  );
}
