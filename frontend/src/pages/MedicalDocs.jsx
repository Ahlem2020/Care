import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { Icon, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';

const DOC_TYPES = [
  { key: 'ordonnance_libre',  label: 'Ordonnance libre',       icon: 'rx',         color: '#B89030' },
  { key: 'certificat_medical',label: 'Certificat médical',     icon: 'shield',     color: '#2E7D32' },
  { key: 'arret_travail',     label: 'Arrêt de travail',       icon: 'calendar',   color: '#C47600' },
  { key: 'attestation_soins', label: 'Attestation de soins',   icon: 'check',      color: '#3D5A4F' },
  { key: 'compte_rendu',      label: 'Compte-rendu médical',   icon: 'doc',        color: '#3D5A4F' },
];

const TYPE_MAP = Object.fromEntries(DOC_TYPES.map((t) => [t.key, t]));

const METHOD_ICONS = { konnect: '💳', d17: '📱', orange_money: '🟠' };

export default function MedicalDocs() {
  const { user } = useAuth();
  const toast = useToast();
  const [docs, setDocs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [creating, setCreating] = useState(null); // doc_type key or null
  const [preview, setPreview]   = useState(null); // doc object

  const load = () => {
    setLoading(true);
    api.medicalDocs().then((d) => { setDocs(d); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="secthead">
        <h2>Documents médicaux</h2>
      </div>

      {/* Quick-create cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10, marginBottom: 22 }}>
        {DOC_TYPES.map((t) => (
          <button
            key={t.key}
            onClick={() => setCreating(t.key)}
            style={{
              background: 'var(--color-ground))', border: '1px solid var(--color-line))',
              borderRadius: 'var(--radius))', padding: '14px 10px',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
              cursor: 'pointer', transition: 'all .15s', textAlign: 'center',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = t.color; e.currentTarget.style.background = t.color + '12'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-line))'; e.currentTarget.style.background = 'var(--color-ground))'; }}
          >
            <div style={{
              width: 40, height: 40, borderRadius: 'var(--radius-sm))',
              background: t.color + '20', color: t.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name={t.icon} size={18} />
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--color-ink-soft))', lineHeight: 1.3 }}>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Document list */}
      <div className="card">
        <div className="cb">
          {loading ? (
            [1,2,3].map((i) => (
              <div key={i} className="skel-row">
                <div className="skel skel-block" style={{ width: 38, height: 38, borderRadius: 'var(--radius-sm))' }} />
                <div style={{ flex: 1 }}>
                  <div className="skel skel-block" style={{ width: '40%', height: 13, marginBottom: 6 }} />
                  <div className="skel skel-block" style={{ width: '60%', height: 10 }} />
                </div>
                <div className="skel skel-block" style={{ width: 70, height: 26, borderRadius: 20 }} />
              </div>
            ))
          ) : docs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 24px', color: 'var(--color-ink-muted))' }}>
              <div style={{
                width: 56, height: 56, borderRadius: 'var(--radius-lg))',
                background: 'var(--color-accent-soft))', color: 'var(--color-ink))',
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px',
              }}>
                <Icon name="doc" size={24} />
              </div>
              <p style={{ fontWeight: 600, color: 'var(--color-ink))', marginBottom: 6 }}>Aucun document</p>
              <p style={{ fontSize: 13 }}>Créez votre premier document médical ci-dessus.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th style={{ width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => {
                  const t = TYPE_MAP[d.doc_type] || { label: d.doc_type, color: 'var(--color-ink-muted))', icon: 'doc' };
                  return (
                    <tr key={d.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <div style={{
                            width: 36, height: 36, borderRadius: 'var(--radius-sm))', flexShrink: 0,
                            background: t.color + '20', color: t.color,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Icon name={t.icon} size={15} />
                          </div>
                          <div>
                            <b style={{ fontSize: 13, color: 'var(--color-ink))' }}>{d.title}</b>
                            {d.content?.patient_name && (
                              <small style={{ display: 'block', color: 'var(--color-ink-muted))', fontSize: 11.5 }}>
                                {d.content.patient_name}
                              </small>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: 11.5, fontWeight: 600, color: t.color,
                          background: t.color + '15', padding: '3px 10px',
                          borderRadius: 20, whiteSpace: 'nowrap',
                        }}>{t.label}</span>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--color-ink-muted))' }}>
                        {new Date(d.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td>
                        {d.is_draft
                          ? <StatusChip value="pending" label="Brouillon" />
                          : <StatusChip value="done" label="Finalisé" />}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn gh sm" onClick={() => setPreview(d)} title="Aperçu / Imprimer">
                            <Icon name="eye" size={13} />
                          </button>
                          <button
                            className="btn gh sm"
                            style={{ color: 'var(--color-error))' }}
                            onClick={async () => {
                              await api.deleteMedicalDoc(d.id);
                              load();
                              toast('Document supprimé.');
                            }}
                            title="Supprimer"
                          >
                            <Icon name="close" size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {creating && (
        <CreateDocModal
          docType={creating}
          doctor={user}
          onClose={() => setCreating(null)}
          onSaved={(doc) => { setCreating(null); load(); toast('Document créé.'); setPreview(doc); }}
        />
      )}

      {preview && (
        <PrintModal doc={preview} onClose={() => setPreview(null)} />
      )}
    </>
  );
}

/* ─── Create Document Modal ──────────────────────────── */
function CreateDocModal({ docType, doctor, onClose, onSaved }) {
  const t = TYPE_MAP[docType];
  const [patients, setPatients] = useState([]);
  const [pid, setPid]           = useState('');
  const [fields, setFields]     = useState({});
  const [busy, setBusy]         = useState(false);

  useEffect(() => { api.patients().then(setPatients).catch(() => {}); }, []);

  const set = (k) => (e) => setFields((f) => ({ ...f, [k]: e.target.value }));

  const save = async (isDraft = false) => {
    setBusy(true);
    try {
      const doc = await api.createMedicalDoc({
        doc_type: docType,
        patient_id: pid ? Number(pid) : null,
        is_draft: isDraft,
        title: buildTitle(docType, fields, patients.find((p) => String(p.id) === pid)),
        content: fields,
      });
      onSaved(doc);
    } finally { setBusy(false); }
  };

  const patient = patients.find((p) => String(p.id) === pid);

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 'var(--radius-sm))',
            background: t.color + '20', color: t.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon name={t.icon} size={16} />
          </div>
          <h3 style={{ margin: 0 }}>Nouveau · {t.label}</h3>
        </div>

        {/* Patient selector */}
        <div className="field">
          <label>Patient (optionnel)</label>
          <select value={pid} onChange={(e) => {
            setPid(e.target.value);
            const p = patients.find((x) => String(x.id) === e.target.value);
            if (p) {
              const dob = p.birth_date
                ? new Date(p.birth_date).toLocaleDateString('fr-FR')
                : '';
              setFields((f) => ({ ...f, patient_name: `${p.first_name} ${p.last_name}`, dob }));
            }
          }}>
            <option value="">— sans patient —</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
            ))}
          </select>
        </div>

        <DocFields docType={docType} fields={fields} set={set} patient={patient} />

        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn gh" onClick={() => save(true)} disabled={busy}>
            Brouillon
          </button>
          <button className="btn" onClick={() => save(false)} disabled={busy}>
            <Icon name="check" size={14} />{busy ? 'Création…' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DocFields({ docType, fields, set }) {
  const F = ({ label, k, type = 'text', placeholder = '' }) => (
    <div className="field">
      <label>{label}</label>
      {type === 'textarea'
        ? <textarea rows={3} value={fields[k] || ''} onChange={set(k)} placeholder={placeholder} />
        : <input type={type} value={fields[k] || ''} onChange={set(k)} placeholder={placeholder} />}
    </div>
  );

  if (docType === 'ordonnance_libre') return (
    <>
      <F label="Médicament / posologie" k="med1" placeholder="Amoxicilline 500 mg · 3/j · 7 jours" />
      <F label="Ligne 2 (optionnel)" k="med2" />
      <F label="Ligne 3 (optionnel)" k="med3" />
      <F label="Instructions" k="notes" type="textarea" placeholder="Prendre pendant les repas…" />
    </>
  );

  if (docType === 'certificat_medical') return (
    <>
      <div className="row2">
        <F label="Motif / Raison" k="reason" placeholder="inaptitude temporaire au travail" />
        <F label="Durée" k="duration" placeholder="7 jours" />
      </div>
      <div className="row2">
        <F label="Date de début" k="start_date" type="date" />
        <F label="Date de fin" k="end_date" type="date" />
      </div>
      <F label="Observations" k="notes" type="textarea" placeholder="Repos recommandé, éviter…" />
    </>
  );

  if (docType === 'arret_travail') return (
    <>
      <F label="Diagnostic" k="diagnosis" placeholder="Bronchite aiguë, HTA décompensée…" />
      <div className="row2">
        <F label="Durée (jours)" k="duration_days" type="number" placeholder="7" />
        <F label="Date de début" k="start_date" type="date" />
      </div>
      <F label="Observations / Restrictions" k="notes" type="textarea" placeholder="Repos strict, reprise progressive…" />
    </>
  );

  if (docType === 'attestation_soins') return (
    <>
      <div className="row2">
        <F label="Acte(s) réalisé(s)" k="act" placeholder="Consultation + ECG" />
        <F label="Date de soins" k="date" type="date" />
      </div>
      <div className="row2">
        <F label="Montant (TND)" k="amount" type="number" placeholder="85" />
        <F label="Organisme assureur" k="insurance" placeholder="CNAM, STAR…" />
      </div>
    </>
  );

  if (docType === 'compte_rendu') return (
    <>
      <F label="Motif de consultation" k="reason" placeholder="Suivi HTA, bilan cardiaque…" />
      <F label="Examen clinique" k="exam" type="textarea" placeholder="TA : 135/82 mmHg, FC : 72 bpm…" />
      <F label="Conclusion / Plan thérapeutique" k="conclusion" type="textarea" placeholder="Maintien du traitement, renouvellement dans 3 mois…" />
    </>
  );

  return null;
}

function buildTitle(docType, fields, patient) {
  const name = patient ? `${patient.first_name} ${patient.last_name}` : '';
  const map = {
    ordonnance_libre:   `Ordonnance${name ? ' — ' + name : ''}`,
    certificat_medical: `Certificat médical${name ? ' — ' + name : ''}`,
    arret_travail:      `Arrêt de travail${name ? ' — ' + name : ''}`,
    attestation_soins:  `Attestation de soins${name ? ' — ' + name : ''}`,
    compte_rendu:       `Compte-rendu${name ? ' — ' + name : ''}`,
  };
  return map[docType] || 'Document médical';
}

/* ─── Print Modal ────────────────────────────────────── */
function PrintModal({ doc, onClose }) {
  const t = TYPE_MAP[doc.doc_type] || {};
  const c = doc.content || {};

  const print = () => {
    const el = document.getElementById('print-area');
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>${doc.title}</title>
      <style>
        body { font-family: 'Times New Roman', serif; margin: 40px; color: #111; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #1a2332; padding-bottom: 18px; margin-bottom: 24px; }
        .doctor-info h2 { font-size: 20px; margin: 0 0 4px; }
        .doctor-info p { margin: 2px 0; font-size: 13px; color: #444; }
        .doc-type { font-size: 18px; font-weight: bold; color: #B89030; text-align: right; }
        .section { margin-bottom: 18px; }
        .section h3 { font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; color: #666; margin-bottom: 6px; border-bottom: 1px solid #eee; padding-bottom: 4px; }
        .section p { font-size: 15px; margin: 4px 0; }
        .footer { margin-top: 48px; display: flex; justify-content: flex-end; }
        .sig { text-align: center; }
        .sig-line { width: 200px; border-top: 1px solid #111; margin-top: 40px; padding-top: 6px; font-size: 13px; }
        @media print { body { margin: 20px; } }
      </style></head>
      <body>${el.innerHTML}</body></html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); w.close(); }, 300);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 600, maxHeight: '90vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h3 style={{ margin: 0 }}>Aperçu — {t.label || doc.doc_type}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn sm" onClick={print}>
              <Icon name="up" size={14} />Imprimer
            </button>
            <button className="btn gh sm" onClick={onClose}><Icon name="close" size={14} /></button>
          </div>
        </div>

        {/* Print area */}
        <div id="print-area" style={{
          background: 'white', border: '1px solid var(--color-line))',
          borderRadius: 'var(--radius))', padding: '32px',
          fontFamily: 'Georgia, serif', fontSize: 14, color: '#111',
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #1a2332', paddingBottom: 16, marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Dr. Salma Riahi</div>
              <div style={{ fontSize: 12, color: '#555', marginTop: 3 }}>Cardiologie · CNOM N° 8821</div>
              <div style={{ fontSize: 12, color: '#555' }}>12 Av. Habib Bourguiba, Tunis</div>
              <div style={{ fontSize: 12, color: '#555' }}>+216 71 234 567</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#B89030' }}>{t.label || doc.doc_type}</div>
              <div style={{ fontSize: 12, color: '#777', marginTop: 4 }}>
                Tunis, le {new Date(doc.created_at).toLocaleDateString('fr-FR')}
              </div>
            </div>
          </div>

          {/* Patient info */}
          {(c.patient_name || c.dob) && (
            <div style={{ background: '#f8f9fa', borderRadius: 6, padding: '12px 16px', marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Patient</div>
              {c.patient_name && <div style={{ fontWeight: 700, fontSize: 15 }}>{c.patient_name}</div>}
              {c.dob && <div style={{ fontSize: 13, color: '#555' }}>Né(e) le {c.dob}</div>}
            </div>
          )}

          {/* Content by doc type */}
          <PrintContent docType={doc.doc_type} c={c} />

          {/* Signature */}
          <div style={{ marginTop: 48, display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 200, borderTop: '1px solid #111', marginTop: 40, paddingTop: 6, fontSize: 12 }}>
                Signature et cachet du médecin
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrintContent({ docType, c }) {
  const S = ({ label, children }) => children ? (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5, borderBottom: '1px solid #eee', paddingBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 14, lineHeight: 1.6 }}>{children}</div>
    </div>
  ) : null;

  if (docType === 'ordonnance_libre') return (
    <>
      <S label="Prescription">
        {[c.med1, c.med2, c.med3].filter(Boolean).map((m, i) => (
          <div key={i} style={{ padding: '6px 0', borderBottom: '1px dashed #eee' }}>· {m}</div>
        ))}
      </S>
      <S label="Instructions">{c.notes}</S>
    </>
  );

  if (docType === 'certificat_medical') return (
    <>
      <div style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 16 }}>
        Je soussigné(e), <b>Dr. Salma Riahi</b>, certifie avoir examiné le/la patient(e) susmentionné(e)
        et atteste de son/sa <b>{c.reason || '…'}</b> pour une durée de <b>{c.duration || '…'}</b>,
        du <b>{c.start_date || '…'}</b> au <b>{c.end_date || '…'}</b>.
      </div>
      <S label="Observations">{c.notes}</S>
    </>
  );

  if (docType === 'arret_travail') return (
    <>
      <div style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 16 }}>
        Je soussigné(e) prescris un arrêt de travail pour le/la patient(e) susmentionné(e),
        pour le diagnostic : <b>{c.diagnosis || '…'}</b>.
        Durée : <b>{c.duration_days || '…'} jours</b>, à compter du <b>{c.start_date || '…'}</b>.
      </div>
      <S label="Observations / Restrictions">{c.notes}</S>
    </>
  );

  if (docType === 'attestation_soins') return (
    <>
      <div style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 16 }}>
        Je soussigné(e) atteste avoir dispensé les soins suivants :
        <b> {c.act || '…'}</b>, en date du <b>{c.date || '…'}</b>.
        Montant des honoraires : <b>{c.amount || '…'} TND</b>.
        Organisme assureur : <b>{c.insurance || '—'}</b>.
      </div>
    </>
  );

  if (docType === 'compte_rendu') return (
    <>
      <S label="Motif de consultation">{c.reason}</S>
      <S label="Examen clinique">{c.exam}</S>
      <S label="Conclusion & Plan thérapeutique">{c.conclusion}</S>
    </>
  );

  return <pre style={{ fontSize: 12, color: '#555' }}>{JSON.stringify(c, null, 2)}</pre>;
}
