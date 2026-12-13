import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../components/ui';
import { useToast } from '../components/Toast';

const METHOD_META = {
  konnect:      { label: 'Carte bancaire',   sub: 'Visa · Mastercard · CIB',  emoji: '💳' },
  d17:          { label: 'D17 / Flooss',     sub: 'Portefeuille mobile',        emoji: '📱' },
  orange_money: { label: 'Orange Money',     sub: 'Paiement mobile Orange',     emoji: '🟠' },
};

export default function Subscription() {
  const toast = useToast();
  const [plans, setPlans]       = useState([]);
  const [mySub, setMySub]       = useState(null);
  const [payments, setPayments] = useState([]);
  const [billing, setBilling]   = useState('monthly'); // monthly | yearly
  const [paying, setPaying]     = useState(null);       // plan object to pay for
  const [loading, setLoading]   = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([api.plans(), api.mySubscription(), api.myPayments()])
      .then(([p, s, pay]) => { setPlans(p); setMySub(s); setPayments(pay); setLoading(false); })
      .catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const isCurrentPlan = (slug) => mySub?.plan?.slug === slug && mySub?.status === 'active';
  const savings = (p) => Math.round((p.price_monthly * 12 - p.price_yearly) / (p.price_monthly * 12) * 100);

  return (
    <>
      <div className="secthead">
        <h2>Mon abonnement</h2>
        {mySub?.plan && (
          <span className="chip c-ok">
            <span className="sd" />{mySub.plan.name} · {mySub.billing === 'yearly' ? 'Annuel' : 'Mensuel'}
          </span>
        )}
      </div>

      {/* Current subscription banner */}
      {mySub?.status === 'active' && mySub?.plan && (
        <div style={{
          background: 'var(--color-ground-alt)',
          border: '1px solid var(--color-line)', borderRadius: 'var(--radius-lg)',
          padding: '20px 24px', marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 18,
        }}>
          <div style={{
            width: 52, height: 52, borderRadius: 'var(--radius))',
            background: 'var(--color-ink))', color: 'white',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Icon name="shield" size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--color-ink))' }}>
              Plan {mySub.plan.name} actif
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-ink-muted))', marginTop: 3 }}>
              Expire le {new Date(mySub.expires_at).toLocaleDateString('fr-FR')}
              {mySub.auto_renew && ' · Renouvellement automatique activé'}
            </div>
          </div>
          {mySub.auto_renew && (
            <button
              className="btn gh sm"
              style={{ color: 'var(--color-error))' }}
              onClick={async () => {
                await api.cancelSubscription();
                toast('Renouvellement automatique désactivé.', 'warn');
                load();
              }}
            >
              Annuler le renouvellement
            </button>
          )}
        </div>
      )}

      {mySub?.status === 'trial' && (
        <div style={{
          background: 'var(--color-warn-bg))', border: '1px solid var(--color-warn))',
          borderRadius: 'var(--radius))', padding: '14px 18px', marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: 'var(--color-warn))',
        }}>
          <Icon name="bell" size={16} />
          <span>
            Votre période d'essai se termine le{' '}
            <b>{mySub.expires_at ? new Date(mySub.expires_at).toLocaleDateString('fr-FR') : '…'}</b>.
            Souscrivez pour continuer à utiliser CareLink.
          </span>
        </div>
      )}

      {/* Billing toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 20, justifyContent: 'center' }}>
        <div style={{
          display: 'inline-flex', background: 'var(--color-ground-alt)', border: '1px solid var(--color-line))',
          borderRadius: 'var(--radius))', padding: 4, gap: 4,
        }}>
          {['monthly', 'yearly'].map((b) => (
            <button
              key={b}
              onClick={() => setBilling(b)}
              style={{
                padding: '7px 20px', borderRadius: 'var(--radius-sm))', fontSize: 13, fontWeight: 600,
                background: billing === b ? 'var(--color-ground))' : 'transparent',
                color: billing === b ? 'var(--color-ink))' : 'var(--color-ink-muted))',
                boxShadow: billing === b ? 'var(--shadow-xs))' : 'none',
                transition: 'all .15s',
              }}
            >
              {b === 'monthly' ? 'Mensuel' : 'Annuel'}
              {b === 'yearly' && (
                <span style={{
                  marginLeft: 8, fontSize: 10, background: 'var(--color-ok))', color: 'white',
                  padding: '2px 7px', borderRadius: 20, fontWeight: 700,
                }}>
                  −2 mois
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Plans grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
          {[1,2,3].map((i) => (
            <div key={i} style={{ background: 'var(--color-ground))', border: '1px solid var(--color-line))', borderRadius: 'var(--radius-lg)', padding: 24 }}>
              <div className="skel skel-block" style={{ width: '60%', height: 20, marginBottom: 12 }} />
              <div className="skel skel-block" style={{ width: '40%', height: 32, marginBottom: 16 }} />
              {[1,2,3,4].map((j) => (
                <div key={j} className="skel skel-block" style={{ width: '100%', height: 12, marginBottom: 8 }} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
          {plans.map((p, idx) => {
            const current = isCurrentPlan(p.slug);
            const featured = p.slug === 'pro';
            const price = billing === 'yearly' ? p.price_yearly / 12 : p.price_monthly;

            return (
              <div
                key={p.id}
                style={{
                  background: featured ? 'linear-gradient(145deg,#EEF2FF,#F3EFFE)' : 'var(--color-ground))',
                  border: `2px solid ${featured ? 'var(--color-ink))' : current ? 'var(--color-ok))' : 'var(--color-line))'}`,
                  borderRadius: 'var(--radius-lg)', padding: 24, position: 'relative',
                  boxShadow: featured ? 'var(--shadow-md))' : 'var(--shadow-sm))',
                }}
              >
                {featured && (
                  <div style={{
                    position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                    background: 'var(--color-ink))', color: 'white',
                    padding: '3px 16px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}>
                    ⭐ Recommandé
                  </div>
                )}
                {current && (
                  <div style={{
                    position: 'absolute', top: -12, right: 16,
                    background: 'var(--color-ok))', color: 'white',
                    padding: '3px 12px', borderRadius: 20, fontSize: 10, fontWeight: 700,
                  }}>
                    Actif
                  </div>
                )}

                <div style={{ fontWeight: 800, fontSize: 19, color: 'var(--color-ink))', marginBottom: 6 }}>{p.name}</div>
                <div style={{ marginBottom: 18 }}>
                  <span style={{ fontSize: 32, fontWeight: 900, color: featured ? 'var(--color-ink))' : 'var(--color-ink))' }}>
                    {Math.round(price)}
                  </span>
                  <span style={{ fontSize: 14, color: 'var(--color-ink-muted))' }}> TND/mois</span>
                  {billing === 'yearly' && (
                    <div style={{ fontSize: 12, color: 'var(--color-ok))', marginTop: 3 }}>
                      Soit {p.price_yearly} TND/an (−{savings(p)} %)
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: 20 }}>
                  {p.features.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8, fontSize: 12.5, color: 'var(--color-ink-soft))' }}>
                      <Icon name="check" size={13} style={{ color: 'var(--color-ok))', flexShrink: 0, marginTop: 1 }} />
                      {f}
                    </div>
                  ))}
                </div>

                <button
                  className={`btn${featured ? '' : ' gh'}`}
                  style={{ width: '100%' }}
                  disabled={current}
                  onClick={() => setPaying({ ...p, billing })}
                >
                  {current ? '✓ Plan actif' : `Choisir ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment history */}
      {payments.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-ink))', marginBottom: 12 }}>
            Historique des paiements
          </h3>
          <div className="card">
            <div className="cb">
              <table>
                <thead>
                  <tr><th>Date</th><th>Description</th><th>Méthode</th><th>Montant</th><th>Réf.</th></tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontSize: 12.5, color: 'var(--color-ink-muted))' }}>
                        {new Date(p.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td style={{ fontSize: 13 }}>{p.description}</td>
                      <td>
                        <span style={{ fontSize: 12 }}>
                          {METHOD_META[p.method]?.emoji} {METHOD_META[p.method]?.label || p.method}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--color-ok))' }}>{p.amount} TND</td>
                      <td style={{ fontSize: 11.5, color: 'var(--color-ink-muted))', fontFamily: 'monospace' }}>{p.ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {paying && (
        <KonnectPayModal
          plan={paying}
          billing={billing}
          onClose={() => setPaying(null)}
          onPaid={() => { setPaying(null); load(); toast(`Abonnement ${paying.name} activé ! Merci.`); }}
        />
      )}
    </>
  );
}

/* ─── Konnect Payment Modal ──────────────────────────── */
function KonnectPayModal({ plan, billing, onClose, onPaid }) {
  const [method, setMethod]   = useState('konnect');
  const [step, setStep]       = useState('method');   // method | card | processing | success
  const [card, setCard]       = useState({ num: '', exp: '', cvv: '', name: '' });
  const [phone, setPhone]     = useState('');
  const amount = billing === 'yearly' ? plan.price_yearly : plan.price_monthly;

  const pay = async () => {
    setStep('processing');
    await new Promise((r) => setTimeout(r, 2200));
    await api.initiatePayment({ plan_slug: plan.slug, billing, method });
    setStep('success');
    setTimeout(onPaid, 1800);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 'var(--radius))',
            background: 'var(--color-ink)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 20 }}>💳</span>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--color-ink))' }}>Paiement sécurisé</div>
            <div style={{ fontSize: 12, color: 'var(--color-ink-muted))' }}>via Konnect · Tunisie</div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-ink))' }}>{amount} TND</div>
            <div style={{ fontSize: 11, color: 'var(--color-ink-muted))' }}>Plan {plan.name} · {billing === 'yearly' ? 'Annuel' : 'Mensuel'}</div>
          </div>
        </div>

        {step === 'method' && (
          <>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink-muted))', marginBottom: 10 }}>
              Choisir un mode de paiement
            </div>
            {Object.entries(METHOD_META).map(([k, m]) => (
              <div
                key={k}
                onClick={() => setMethod(k)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '13px 15px', borderRadius: 'var(--radius))',
                  border: `2px solid ${method === k ? 'var(--color-ink))' : 'var(--color-line))'}`,
                  background: method === k ? 'var(--color-ground-alt)' : 'var(--color-ground))',
                  cursor: 'pointer', marginBottom: 10, transition: 'all .15s',
                }}
              >
                <span style={{ fontSize: 24 }}>{m.emoji}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--color-ink))' }}>{m.label}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-ink-muted))' }}>{m.sub}</div>
                </div>
                <div style={{
                  marginLeft: 'auto', width: 18, height: 18, borderRadius: '50%',
                  border: `2px solid ${method === k ? 'var(--color-ink))' : 'var(--color-line))'}`,
                  background: method === k ? 'var(--color-ink))' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {method === k && <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'white' }} />}
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, padding: '10px 12px', background: 'var(--color-ground))', borderRadius: 'var(--radius-sm))', fontSize: 11.5, color: 'var(--color-ink-muted))' }}>
              <Icon name="shield" size={14} style={{ color: 'var(--color-ok))' }} />
              Paiement 3D-Sécure · Données chiffrées SSL · Conforme Banque Centrale de Tunisie
            </div>

            <div className="modal-actions">
              <button className="btn gh" onClick={onClose}>Annuler</button>
              <button className="btn" onClick={() => setStep('card')}>
                Continuer →
              </button>
            </div>
          </>
        )}

        {step === 'card' && method === 'konnect' && (
          <>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink-muted))', marginBottom: 14 }}>
              💳 Informations de carte
            </div>
            <div className="field">
              <label>Titulaire de la carte</label>
              <input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })}
                placeholder="SALMA RIAHI" style={{ textTransform: 'uppercase' }} />
            </div>
            <div className="field">
              <label>Numéro de carte</label>
              <input value={card.num}
                onChange={(e) => setCard({ ...card, num: e.target.value.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim() })}
                placeholder="1234 5678 9012 3456" maxLength={19} style={{ letterSpacing: 2, fontFamily: 'monospace' }} />
            </div>
            <div className="row2">
              <div className="field">
                <label>Expiration</label>
                <input value={card.exp}
                  onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/[^\d\/]/g,'').slice(0,5) })}
                  placeholder="MM/AA" maxLength={5} />
              </div>
              <div className="field">
                <label>CVV</label>
                <input value={card.cvv}
                  onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g,'').slice(0,3) })}
                  placeholder="123" maxLength={3} type="password" />
              </div>
            </div>
            {/* Accepted cards */}
            <div style={{ display: 'flex', gap: 8, marginTop: 4, marginBottom: 16 }}>
              {['VISA', 'MC', 'CIB'].map((b) => (
                <div key={b} style={{
                  padding: '4px 10px', borderRadius: 4,
                  border: '1px solid var(--color-line))', fontSize: 10.5, fontWeight: 800,
                  color: b === 'VISA' ? '#1a1f71' : b === 'MC' ? '#EB001B' : '#0066CC',
                  background: 'white',
                }}>{b}</div>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn gh" onClick={() => setStep('method')}>← Retour</button>
              <button className="btn" onClick={pay}
                disabled={!card.name || card.num.replace(/\s/g,'').length < 16 || card.exp.length < 5 || card.cvv.length < 3}>
                Payer {amount} TND
              </button>
            </div>
          </>
        )}

        {step === 'card' && method !== 'konnect' && (
          <>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink-muted))', marginBottom: 14 }}>
              {METHOD_META[method].emoji} {METHOD_META[method].label}
            </div>
            <div className="field">
              <label>Numéro de téléphone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g,'').slice(0,8))}
                placeholder="XX XXX XXX" maxLength={8}
                style={{ letterSpacing: 2, fontFamily: 'monospace', fontSize: 18 }} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--color-ink-muted))', marginBottom: 14 }}>
              Un code de confirmation vous sera envoyé par SMS.
            </div>
            <div className="modal-actions">
              <button className="btn gh" onClick={() => setStep('method')}>← Retour</button>
              <button className="btn" onClick={pay} disabled={phone.length < 8}>
                Envoyer le code · {amount} TND
              </button>
            </div>
          </>
        )}

        {step === 'processing' && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{
              width: 60, height: 60, borderRadius: '50%',
              border: '4px solid var(--color-accent-soft)',
              borderTopColor: 'var(--color-ink))',
              margin: '0 auto 18px',
              animation: 'spin 0.8s linear infinite',
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-ink))', marginBottom: 6 }}>
              Traitement en cours…
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-ink-muted))' }}>
              Sécurisation via Konnect · Banque Centrale de Tunisie
            </div>
          </div>
        )}

        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'var(--color-ok-bg))', color: 'var(--color-ok))',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px',
            }}>
              <Icon name="check" size={28} />
            </div>
            <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--color-ok))', marginBottom: 6 }}>
              Paiement confirmé !
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-ink-muted))' }}>
              Votre abonnement {plan.name} est maintenant actif.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
