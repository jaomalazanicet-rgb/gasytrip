import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Admin({ onBack }) {
  const [stats, setStats] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    charger();
  }, []);

  const charger = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const [s, r] = await Promise.all([
        axios.get(`${API_URL}/api/admin/statistiques`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/api/admin/reservations`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setStats(s.data);
      setReservations(r.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const embarquer = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`${API_URL}/api/admin/reservations/${id}/embarquer`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      charger();
    } catch (err) {
      alert('Erreur lors de l embarquement');
    }
  };

  return (
    <div style={styles.container}>
      <button style={styles.backBtn} onClick={onBack}>← Retour</button>
      <h1 style={styles.title}>Dashboard coopérative</h1>

      {loading && <p style={styles.info}>Chargement...</p>}
      {error && <p style={styles.error}>{error}</p>}

      {stats && (
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Réservations confirmées</p>
            <p style={styles.statValue}>{stats.reservations_confirmees || 0}</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>En attente</p>
            <p style={styles.statValue}>{stats.reservations_en_attente || 0}</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Chiffre d'affaires</p>
            <p style={styles.statValue}>{Number(stats.chiffre_affaires || 0).toLocaleString('fr-FR')} Ar</p>
          </div>
        </div>
      )}

      {reservations.length === 0 && !loading && !error && (
        <p style={styles.empty}>Aucune réservation pour cette coopérative.</p>
      )}

      {reservations.map((r) => (
        <div key={r.id} style={styles.card}>
          <div style={styles.cardHeader}>
            <span style={styles.code}>{r.code_reservation}</span>
            <span style={r.statut === 'confirmee' ? styles.badgeGreen : styles.badgeOrange}>{r.statut}</span>
          </div>
          <p style={styles.route}>{r.ville_depart} → {r.ville_arrivee}</p>
          <p style={styles.info}>👤 {r.passager_nom} — {r.passager_tel}</p>
          <p style={styles.info}>🪑 Place {r.numero_place} — {new Date(r.date_heure_depart).toLocaleString('fr-FR')}</p>
          <p style={styles.info}>🚌 {r.vehicule} ({r.classe})</p>
          <div style={styles.cardFooter}>
            <span style={styles.prix}>{Number(r.montant_total).toLocaleString('fr-FR')} Ar</span>
            {r.statut === 'confirmee' && (
              <button style={styles.embarquerBtn} onClick={() => embarquer(r.id)}>Marquer embarqué</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: { maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'Poppins, sans-serif', backgroundColor: '#FAFAFA', minHeight: '100vh' },
  backBtn: { background: 'none', border: 'none', color: '#1B5E20', fontSize: '16px', cursor: 'pointer', marginBottom: '10px', padding: 0 },
  title: { color: '#1B5E20', fontSize: '28px', marginBottom: '20px' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' },
  statCard: { backgroundColor: 'white', padding: '15px', borderRadius: '12px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  statLabel: { color: '#666', fontSize: '12px', margin: 0 },
  statValue: { color: '#F57C00', fontSize: '24px', fontWeight: 'bold', margin: '5px 0 0' },
  card: { backgroundColor: 'white', padding: '15px', borderRadius: '12px', marginBottom: '12px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'center' },
  code: { fontFamily: 'monospace', fontWeight: 'bold', color: '#1B5E20', fontSize: '14px' },
  badgeGreen: { backgroundColor: '#1B5E20', color: 'white', padding: '4px 10px', borderRadius: '12px', fontSize: '11px' },
  badgeOrange: { backgroundColor: '#F57C00', color: 'white', padding: '4px 10px', borderRadius: '12px', fontSize: '11px' },
  route: { color: '#1B5E20', fontWeight: 'bold', fontSize: '16px', margin: '5px 0' },
  info: { color: '#666', fontSize: '14px', margin: '3px 0' },
  cardFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' },
  prix: { fontSize: '18px', fontWeight: 'bold', color: '#F57C00' },
  embarquerBtn: { backgroundColor: '#1B5E20', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  error: { color: 'red', textAlign: 'center' },
  empty: { textAlign: 'center', color: '#999', marginTop: '30px' },
  info: { color: '#666', fontSize: '14px' },
};
