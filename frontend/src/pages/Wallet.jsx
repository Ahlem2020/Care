import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon, Avatar } from '../components/ui';

const METHOD_META = {
  konnect:      { label: 'Konnect',      emoji: '💳', color: '#B89030' },
  d17:          { label: 'D17',          emoji: '📱', color: '#3D5A4F' },
  orange_money: { label: 'Orange Money', emoji: '🟠', color: '#C47600' },
};

export default function Wallet() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.wallet().then((d) => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading || !data) return (
    <>
      <div className="secthead"><h2>Portefeuille</h2></div>
      <div className="kpis">
        {[1,2,3,4].map((i) => (
          <div key={i} className="kpi" style={{ '--kpi-accent': 'var(--color-ink))', '--kpi-accent-bg': 'var(--color-accent-soft))' }}>
            <div className="skel skel-circle" style={{ width: 44, height: 44, marginBottom: 12 }} />
            <div className="skel skel-block" style={{ width: '60%', height: 12, marginBottom: 8 }} />
            <div className="skel skel-block" style={{ width: '40%', height: 28 }} />
          </div>
        ))}
      </div>
    </>
  );

  const maxRevenue = Math.max(...(data.monthly_series.map((m) => m.revenue)), 1);

  return (
    <>
      <div className="secthead"><h2>Portefeuille</h2></div>

      {/* KPI cards */}
      <div className="kpis" style={{ marginBottom: 22 }}>
        <div className="kpi" style={{ '--kpi-accent': 'var(--color-ok))', '--kpi-accent-bg': 'var(--color-ok-bg))' }}>
          <div className="ic-badge"><Icon name="card" size={18} /></div>
          <div className="lab">Solde total</div>
          <div className="val">{data.balance.toLocaleString('fr-FR')} TND</div>
          <div className="trd">depuis le lancement</div>
        </div>
        <div className="kpi" style={{ '--kpi-accent': 'var(--color-accent-strong))', '--kpi-accent-bg': 'var(--color-accent-soft))' }}>
          <div className="ic-badge"><Icon name="arrow-up" size={18} /></div>
          <div className="lab">Ce mois</div>
          <div className="val">{data.this_month.toLocaleString('fr-FR')} TND</div>
          <div className="trd">revenus juin 2026</div>
        </div>
        <div className="kpi" style={{ '--kpi-accent': 'var(--color-ink-soft))', '--kpi-accent-bg': 'var(--color-ground-alt))' }}>
          <div className="ic-badge"><Icon name="users" size={18} /></div>
          <div className="lab">Abonnés actifs</div>
          <div className="val">{data.active_subs}</div>
          <div className="trd">médecins abonnés</div>
        </div>
        <div className="kpi" style={{ '--kpi-accent': 'var(--color-warn))', '--kpi-accent-bg': 'var(--color-warn-bg))' }}>
          <div className="ic-badge"><Icon name="check" size={18} /></div>
          <div className="lab">Transactions</div>
          <div className="val">{data.total_transactions}</div>
          <div className="trd">paiements réussis</div>
        </div>
      </div>

      <div className="grid2" style={{ marginBottom: 22 }}>
        {/* Revenue chart */}
        <div className="card">
          <div className="ch">
            <Icon name="arrow-up" size={15} style={{ color: 'var(--color-ink-muted))' }} />
            <h3>Revenus mensuels (6 mois)</h3>
          </div>
          <div className="cb" style={{ paddingTop: 8 }}>
            {data.monthly_series.length === 0 ? (
              <p className="empty">Aucune donnée disponible.</p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, paddingTop: 8 }}>
                {data.monthly_series.map((m) => {
                  const pct = (m.revenue / maxRevenue) * 100;
                  const [y, mo] = m.month.split('-');
                  const monthName = new Date(Number(y), Number(mo) - 1).toLocaleDateString('fr-FR', { month: 'short' });
                  return (
                    <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                      <div style={{ fontSize: 10, color: 'var(--color-ink-muted))', fontWeight: 600 }}>
                        {m.revenue > 0 ? Math.round(m.revenue) : ''}
                      </div>
                      <div style={{ width: '100%', position: 'relative', flex: 1, display: 'flex', alignItems: 'flex-end' }}>
                        <div style={{
                          width: '100%', height: `${pct}%`, minHeight: 4,
                          background: 'linear-gradient(180deg, var(--color-ink)) 0%, var(--color-line-strong)) 100%)',
                          borderRadius: '4px 4px 0 0',
                          transition: 'height .3s ease',
                        }} />
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--color-ink-muted))', textTransform: 'capitalize' }}>{monthName}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Payment methods breakdown */}
        <div className="card">
          <div className="ch">
            <Icon name="shield" size={15} style={{ color: 'var(--color-ink-muted))' }} />
            <h3>Modes de paiement</h3>
          </div>
          <div className="cb">
            {data.method_breakdown.map((m) => {
              const meta = METHOD_META[m.method] || { label: m.method, emoji: '💰', color: 'var(--color-ink))' };
              const pct = Math.round((m.total / data.balance) * 100);
              return (
                <div key={m.method} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink-soft))' }}>
                      {meta.emoji} {meta.label}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--color-ink-muted))' }}>{m.total} TND ({pct}%)</span>
                  </div>
                  <div style={{ height: 7, background: 'var(--color-line))', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${pct}%`, height: '100%',
                      background: meta.color, borderRadius: 4, transition: 'width .4s ease',
                    }} />
                  </div>
                </div>
              );
            })}
            {data.method_breakdown.length === 0 && <p className="empty">Aucune transaction.</p>}
          </div>
        </div>
      </div>

      {/* Transaction history */}
      <div className="card">
        <div className="ch">
          <Icon name="card" size={15} style={{ color: 'var(--color-ink-muted))' }} />
          <h3>Transactions récentes</h3>
        </div>
        <div className="cb">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Médecin</th>
                <th>Plan</th>
                <th>Méthode</th>
                <th>Montant</th>
                <th>Réf.</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.map((t) => {
                const meta = METHOD_META[t.method] || { label: t.method, emoji: '💰' };
                return (
                  <tr key={t.id}>
                    <td style={{ fontSize: 12.5, color: 'var(--color-ink-muted))' }}>
                      {new Date(t.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Avatar name={t.doctor_name} size={28} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{t.doctor_name}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{
                        fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 12,
                        background: 'var(--color-accent-soft))', color: 'var(--color-ink))',
                      }}>{t.plan_name}</span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{meta.emoji} {meta.label}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--color-ok))', fontSize: 14 }}>
                        +{t.amount} TND
                      </span>
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--color-ink-muted))', fontFamily: 'monospace' }}>{t.ref}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data.transactions.length === 0 && <p className="empty">Aucune transaction.</p>}
        </div>
      </div>
    </>
  );
}
