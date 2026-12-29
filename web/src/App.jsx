import { useState, useEffect } from 'react';
import axios from 'axios';
import Legal from './Legal.jsx';
import Admin from './Admin.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function App() {
  const [user, setUser] = useState(null);
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [codeReset, setCodeReset] = useState('');
  const [nouveauPassword, setNouveauPassword] = useState('');
  const [etapeReset, setEtapeReset] = useState(1);
  const [nom, setNom] = useState('');
  const [mode, setMode] = useState('login');
  const [depart, setDepart] = useState('Antananarivo');
  const [arrivee, setArrivee] = useState('Fianarantsoa');
  const [dateVoyage, setDateVoyage] = useState(new Date().toISOString().split('T')[0]);
  const [trajets, setTrajets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [vue, setVue] = useState('accueil');
  const [trajetSelectionne, setTrajetSelectionne] = useState(null);
  const [placeSelectionnee, setPlaceSelectionnee] = useState(null);
  const [placesOccupees, setPlacesOccupees] = useState([]);
  const [reservation, setReservation] = useState(null);
  const [methodePaiement, setMethodePaiement] = useState('mvola');
  const [telephonePayeur, setTelephonePayeur] = useState('');
  const [paiementEnCours, setPaiementEnCours] = useState(false);
  const [mesReservations, setMesReservations] = useState([]);
  const [showLegal, setShowLegal] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const chargerMesReservations = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/mes-reservations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMesReservations(res.data);
    } catch (err) {
      alert('Erreur lors du chargement de vos reservations');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) setUser(JSON.parse(savedUser));
  }, []);

  useEffect(() => {
    if (vue === 'reservation' && trajetSelectionne) {
      axios.get(`${API_URL}/api/trajets/${trajetSelectionne.trajet_id}/places-occupees`)
        .then(res => setPlacesOccupees(res.data))
        .catch(() => setPlacesOccupees([]));
    }
  }, [vue, trajetSelectionne]);

  const connecter = async () => {
    try {
      const res = await axios.post(`${API_URL}/api/login`, { telephone, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur de connexion');
    }
  };

  const inscrire = async () => {
    if (!nom || !telephone || !password) { alert('Remplis tous les champs'); return; }
    try {
      await axios.post(`${API_URL}/api/register`, { nom, telephone, password });
      alert('Compte cree ! Connecte-toi.');
      setMode('login');
      setNom('');
      setPassword('');
    } catch (err) {
      alert(err.response?.data?.error || "Erreur lors de l'inscription");
    }
  };

  const demanderCode = async () => {
    if (!telephone) { alert('Entre ton numero'); return; }
    try {
      await axios.post(`${API_URL}/api/forgot-password`, { telephone });
      alert('Code envoye ! Verifie la console du backend pour le test.');
      setEtapeReset(2);
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur');
    }
  };

  const reinitialiser = async () => {
    if (!codeReset || !nouveauPassword) { alert('Remplis tous les champs'); return; }
    try {
      await axios.post(`${API_URL}/api/reset-password`, { telephone, code: codeReset, nouveauPassword });
      alert('Mot de passe reinitialise ! Connecte-toi.');
      setMode('login');
      setEtapeReset(1);
      setCodeReset('');
      setNouveauPassword('');
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur');
    }
  };

  const deconnecter = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setVue('accueil');
  };

  const rechercher = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/api/trajets`, {
        params: { depart, arrivee, date: dateVoyage }
      });
      setTrajets(res.data);
    } catch (err) {
      setError('Erreur : impossible de charger les trajets');
    } finally {
      setLoading(false);
    }
  };

  const confirmerReservation = async () => {
    if (!placeSelectionnee) { alert('Choisis une place'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/api/reservations`,
        { trajet_id: trajetSelectionne.trajet_id, numero_place: placeSelectionnee },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReservation(res.data.reservation);
      setVue('paiement');
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors de la reservation');
    }
  };

  const payer = async () => {
    if (!reservation) { alert('Aucune reservation'); return; }
    setPaiementEnCours(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/paiements`,
        { reservation_id: reservation.id, methode: methodePaiement, telephone_payeur: telephonePayeur },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVue('confirmation');
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors du paiement');
    } finally {
      setPaiementEnCours(false);
    }
  };

  if (showLegal) {
    return <Legal onBack={() => setShowLegal(false)} />;
  }
  if (showAdmin) {
    return <Admin onBack={() => setShowAdmin(false)} />;
  }

  if (!user) {
    return (
      <div style={{ ...styles.container, background: 'linear-gradient(135deg, #1B5E20 0%, #0D1B3E 100%)' }}>
        <div style={styles.loginBox}>
          <img src="/logo.png" alt="Gasy Trip" style={styles.logoImg} />
          <p style={styles.slogan}>{mode === 'login' ? 'Connectez-vous pour reserver' : 'Creez votre compte'}</p>

          {mode === 'register' && (
            <>
              <label style={styles.label}>Nom complet</label>
              <input style={styles.input} value={nom} onChange={(e) => setNom(e.target.value)} />
            </>
          )}

          <label style={styles.label}>Telephone</label>
          <input style={styles.input} value={telephone} onChange={(e) => setTelephone(e.target.value)} />

          <label style={styles.label}>Mot de passe</label>
          <div style={styles.passwordWrapper}>
            <input
              style={styles.passwordInput}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              style={styles.eyeBtn}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>

          {mode === 'login' && (
            <p style={{ textAlign: 'right', marginTop: '5px' }}>
              <span
                onClick={() => setMode('forgot')}
                style={{ color: '#1B5E20', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Mot de passe oublie ?
              </span>
            </p>
          )}

          {mode === 'forgot' && (
            <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '16px', color: '#1B5E20' }}>Mot de passe oublie</h3>

              {etapeReset === 1 && (
                <>
                  <p style={{ fontSize: '13px', color: '#666', margin: '0 0 10px' }}>
                    Entre ton numero de telephone pour recevoir un code.
                  </p>
                  <button style={styles.button} onClick={demanderCode}>
                    Envoyer le code
                  </button>
                </>
              )}

              {etapeReset === 2 && (
                <>
                  <p style={{ fontSize: '13px', color: '#666', margin: '0 0 10px' }}>
                    Entre le code recu (dans la console backend) et ton nouveau mot de passe.
                  </p>
                  <label style={styles.label}>Code recu</label>
                  <input style={styles.input} value={codeReset} onChange={(e) => setCodeReset(e.target.value)} placeholder="123456" />
                  <label style={styles.label}>Nouveau mot de passe</label>
                  <input style={styles.input} type="password" value={nouveauPassword} onChange={(e) => setNouveauPassword(e.target.value)} />
                  <button style={styles.button} onClick={reinitialiser}>
                    Reinitialiser
                  </button>
                </>
              )}

              <p style={{ textAlign: 'center', marginTop: '10px' }}>
                <span
                  onClick={() => { setMode('login'); setEtapeReset(1); }}
                  style={{ color: '#1B5E20', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Retour a la connexion
                </span>
              </p>
            </div>
          )}

          <button style={styles.button} onClick={mode === 'login' ? connecter : inscrire}>
            {mode === 'login' ? 'Se connecter' : 'Creer un compte'}
          </button>

          <p style={{ textAlign: 'center', marginTop: '15px', fontSize: '14px' }}>
            {mode === 'login' ? (
              <>Pas encore de compte ?{' '}
                <span onClick={() => setMode('register')} style={{ color: '#1B5E20', fontWeight: 'bold', cursor: 'pointer' }}>Inscris-toi</span>
              </>
            ) : (
              <>Deja un compte ?{' '}
                <span onClick={() => setMode('login')} style={{ color: '#1B5E20', fontWeight: 'bold', cursor: 'pointer' }}>Connecte-toi</span>
              </>
            )}
          </p>

          <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '11px', color: '#999' }}>
            En continuant, vous acceptez nos{' '}
            <span onClick={() => setShowLegal(true)} style={{ color: '#1B5E20', cursor: 'pointer', textDecoration: 'underline' }}>
              Conditions d'utilisation
            </span>{' '}
            et notre{' '}
            <span onClick={() => setShowLegal(true)} style={{ color: '#1B5E20', cursor: 'pointer', textDecoration: 'underline' }}>
              Politique de confidentialite
            </span>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <img src="/logo.png" alt="Gasy Trip" style={styles.topLogo} />
          <span style={styles.topUser}>👤 {user.nom}</span>
        </div>
        <div style={styles.topBarRight}>
          <button style={styles.navBtn} onClick={() => { chargerMesReservations(); setVue('mes-reservations'); }}>
            Mes reservations
          </button>
          {user.role === 'agent' && (
            <button style={styles.navBtn} onClick={() => setShowAdmin(true)}>
              Dashboard
            </button>
          )}
          <button style={styles.logoutBtn} onClick={deconnecter}>
            Deconnexion
          </button>
        </div>
      </div>

      {vue === 'accueil' && (
        <>
          <header style={styles.header}>
            <img src="/logo.png" alt="Gasy Trip" style={styles.logoImg} />
            <p style={styles.slogan}>Reservez votre place depuis chez vous</p>
          </header>
          <div style={styles.searchBox}>
            <label style={styles.label}>Ville de depart</label>
            <input style={styles.input} value={depart} onChange={(e) => setDepart(e.target.value)} />

            <label style={styles.label}>Ville d'arrivee</label>
            <input style={styles.input} value={arrivee} onChange={(e) => setArrivee(e.target.value)} />

            <label style={styles.label}>Date du voyage</label>
            <input
              style={styles.input}
              type="date"
              value={dateVoyage}
              onChange={(e) => setDateVoyage(e.target.value)}
            />
            {dateVoyage && (
              <p style={styles.dateLabel}>
                {new Date(dateVoyage + 'T00:00:00').toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            )}

            <button style={styles.button} onClick={rechercher} disabled={loading}>
              {loading ? 'Recherche...' : 'Rechercher un trajet'}
            </button>
          </div>
          {error && <p style={styles.error}>{error}</p>}
          {trajets.length > 0 && (
            <div style={styles.results}>
              <h2 style={styles.resultsTitle}>{trajets.length} trajet(s) trouve(s)</h2>
              {trajets.map((t) => (
                <div key={t.trajet_id} style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.cooperative}>{t.cooperative}</span>
                    <span style={styles.classe}>{t.classe}</span>
                  </div>
                  <h3 style={styles.route}>{t.ville_depart} → {t.ville_arrivee}</h3>
                  <div style={styles.infoRow}>
                    <span style={styles.infoIcon}>🚌</span>
                    <span style={styles.info}>{t.vehicule}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoIcon}>⏰</span>
                    <span style={styles.info}>{new Date(t.date_heure_depart).toLocaleString('fr-FR')}</span>
                  </div>
                  <div style={styles.cardFooter}>
                    <div>
                      <span style={styles.prix}>{Number(t.prix).toLocaleString('fr-FR')} Ar</span>
                      <span style={styles.places}>🪑 {t.places_disponibles} places</span>
                    </div>
                    <button style={styles.reserveBtn} onClick={() => { setTrajetSelectionne(t); setPlaceSelectionnee(null); setVue('reservation'); }}>
                      Réserver
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loading && trajets.length === 0 && !error && (
            <div style={styles.emptyBox}>
              <p style={styles.emptyIcon}>✅</p>
              <p style={styles.emptyTitle}>Demande bien recue !</p>
              <p style={styles.emptyText}>
                {dateVoyage
                  ? `Votre demande de depart le ${new Date(dateVoyage + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} a bien ete enregistree.`
                  : 'Votre demande a bien ete enregistree.'}
              </p>
              <p style={styles.emptyHint}>
                La cooperative vous contactera pour vous proposer un vehicule a cette date.
              </p>
            </div>
          )}
        </>
      )}

      {vue === 'reservation' && trajetSelectionne && (
        <>
          <button style={styles.backBtn} onClick={() => setVue('accueil')}>Retour</button>
          <h2 style={styles.title}>Choisir ma place</h2>
          <div style={styles.recap}>
            <p><strong>{trajetSelectionne.cooperative}</strong> - {trajetSelectionne.vehicule}</p>
            <p>{trajetSelectionne.ville_depart} vers {trajetSelectionne.ville_arrivee}</p>
            <p style={styles.prixBig}>{Number(trajetSelectionne.prix).toLocaleString('fr-FR')} Ar</p>
          </div>

          <div style={styles.busLayout}>
            <div style={styles.driverRow}>
              <span style={styles.driverLabel}>Chauffeur</span>
            </div>

            <div style={styles.seatRow}>
              {[1, 2, 3].map((num) => {
                const place = `${num}`;
                const occupee = placesOccupees.includes(place);
                const selectionnee = placeSelectionnee === place;
                return (
                  <button key={place} disabled={occupee} onClick={() => setPlaceSelectionnee(place)}
                    style={{ ...styles.seat, backgroundColor: occupee ? '#ccc' : selectionnee ? '#F57C00' : 'white', color: occupee ? '#999' : selectionnee ? 'white' : '#333' }}>
                    {place}
                  </button>
                );
              })}
            </div>

            {[4, 8, 12, 16, 20, 24].map((start) => (
              <div key={start} style={styles.seatRow}>
                {[0, 1, 2, 3].map((offset) => {
                  const num = start + offset;
                  const place = `${num}`;
                  const occupee = placesOccupees.includes(place);
                  const selectionnee = placeSelectionnee === place;
                  return (
                    <button key={place} disabled={occupee} onClick={() => setPlaceSelectionnee(place)}
                      style={{ ...styles.seat, backgroundColor: occupee ? '#ccc' : selectionnee ? '#F57C00' : 'white', color: occupee ? '#999' : selectionnee ? 'white' : '#333' }}>
                      {place}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <button style={styles.button} onClick={confirmerReservation} disabled={!placeSelectionnee}>
            {placeSelectionnee ? `Confirmer la place ${placeSelectionnee}` : 'Choisis une place'}
          </button>
        </>
      )}

      {vue === 'paiement' && reservation && (
        <>
          <h2 style={styles.title}>Paiement</h2>
          <div style={styles.recap}>
            <p><strong>{trajetSelectionne.cooperative}</strong> - {trajetSelectionne.vehicule}</p>
            <p>{trajetSelectionne.ville_depart} vers {trajetSelectionne.ville_arrivee}</p>
            <p>Place : <strong>{reservation.numero_place}</strong></p>
            <p style={styles.prixBig}>{Number(reservation.montant_total).toLocaleString('fr-FR')} Ar</p>
          </div>
          <div style={styles.searchBox}>
            <label style={styles.label}>Mode de paiement</label>
            <select style={styles.input} value={methodePaiement} onChange={(e) => setMethodePaiement(e.target.value)}>
              <option value="mvola">MVola</option>
              <option value="orange_money">Orange Money</option>
              <option value="airtel_money">Airtel Money</option>
            </select>
            <label style={styles.label}>Numero de telephone</label>
            <input style={styles.input} value={telephonePayeur} onChange={(e) => setTelephonePayeur(e.target.value)} />
            <button style={styles.button} onClick={payer} disabled={paiementEnCours}>
              {paiementEnCours ? 'Paiement en cours...' : `Payer ${Number(reservation.montant_total).toLocaleString('fr-FR')} Ar`}
            </button>
          </div>
        </>
      )}

      {vue === 'confirmation' && reservation && (
        <>
          <h2 style={styles.title}>Reservation confirmee !</h2>
          <div style={styles.ticket}>
            <p style={styles.code}>{reservation.code_reservation}</p>
            <p>Place : <strong>{reservation.numero_place}</strong></p>
            <p>Montant : <strong>{Number(reservation.montant_total).toLocaleString('fr-FR')} Ar</strong></p>
            <p>Statut : <strong style={{ color: '#1B5E20' }}>Payee et confirmee</strong></p>
            <p style={styles.small}>Presentez ce code a la gare 30 minutes avant le depart.</p>
          </div>
          <button style={styles.button} onClick={() => setVue('accueil')}>Retour a l'accueil</button>
        </>
      )}

      {vue === 'mes-reservations' && (
        <>
          <button style={styles.backBtn} onClick={() => setVue('accueil')}>Retour</button>
          <h2 style={styles.title}>Mes reservations</h2>
          {mesReservations.length === 0 && (
            <p style={styles.empty}>Vous n'avez aucune reservation.</p>
          )}
          {mesReservations.map((r) => (
            <div key={r.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.cooperative}>{r.cooperative}</span>
                <span style={styles.classe}>{r.classe}</span>
              </div>
              <h3 style={styles.route}>{r.ville_depart} → {r.ville_arrivee}</h3>
              <p style={styles.info}>{new Date(r.date_heure_depart).toLocaleString('fr-FR')}</p>
              <p style={styles.info}>Place : <strong>{r.numero_place}</strong></p>
              <div style={styles.cardFooter}>
                <span style={styles.prix}>{Number(r.montant_total).toLocaleString('fr-FR')} Ar</span>
                <span style={styles.places}>{r.statut}</span>
              </div>
              <p style={styles.small}>Code : <strong>{r.code_reservation}</strong></p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

const styles = {
  infoRow: { display: 'flex', alignItems: 'center', gap: '8px', margin: '5px 0' },
  infoIcon: { fontSize: '14px' },
  passwordWrapper: { position: 'relative', display: 'flex', alignItems: 'center' },
  passwordInput: { width: '100%', padding: '10px 45px 10px 10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '16px', boxSizing: 'border-box' },
  eyeBtn: { position: 'absolute', right: '10px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', padding: '5px' },
  dateLabel: { fontSize: '13px', color: '#1B5E20', fontStyle: 'italic', marginTop: '5px' },
  container: { maxWidth: '600px', margin: '0 auto', padding: '20px', fontFamily: 'Poppins, sans-serif', backgroundColor: '#FAFAFA', minHeight: '100vh' },
  loginBox: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', maxWidth: '400px', margin: '50px auto' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', padding: '15px 20px', backgroundColor: '#0D1B3E', borderRadius: '12px', flexWrap: 'wrap', gap: '10px' },
  topBarLeft: { display: 'flex', alignItems: 'center', gap: '15px' },
  topLogo: { height: '70px', width: 'auto' },
  topUser: { fontSize: '14px', color: 'white', fontWeight: '600' },
  topBarRight: { display: 'flex', alignItems: 'center', gap: '10px' },
  navBtn: { backgroundColor: 'transparent', color: 'white', border: '1px solid white', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  logoutBtn: { backgroundColor: '#C62828', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  header: { textAlign: 'center', marginBottom: '30px' },
  logo: { fontSize: '36px', color: '#1B5E20', margin: 0 },
  slogan: { color: '#666', marginTop: '5px' },
  searchBox: { backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '20px' },
  label: { display: 'block', marginTop: '10px', marginBottom: '5px', fontWeight: '600', color: '#333' },
  input: { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '16px', boxSizing: 'border-box' },
  button: { width: '100%', marginTop: '20px', padding: '14px', backgroundColor: '#F57C00', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' },
  results: { marginTop: '20px' },
  resultsTitle: { color: '#333', marginBottom: '15px' },
  card: { backgroundColor: 'white', padding: '20px', borderRadius: '16px', marginBottom: '15px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', transition: 'transform 0.2s' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '8px' },
  cooperative: { backgroundColor: '#1B5E20', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' },
  classe: { backgroundColor: '#F57C00', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' },
  route: { margin: '8px 0', color: '#1B5E20' },
  info: { color: '#666', fontSize: '14px', margin: '5px 0' },
  cardFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #f0f0f0' },
  prix: { fontSize: '22px', fontWeight: 'bold', color: '#F57C00', display: 'block' },
  places: { color: '#666', fontSize: '13px', display: 'block', marginTop: '2px' },
  reserveBtn: { backgroundColor: '#1B5E20', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' },
  error: { color: 'red', textAlign: 'center' },
  empty: { textAlign: 'center', color: '#999', marginTop: '30px' },
  backBtn: { background: 'none', border: 'none', color: '#1B5E20', fontSize: '16px', cursor: 'pointer', marginBottom: '10px', padding: 0 },
  title: { color: '#1B5E20', marginBottom: '15px' },
  recap: { backgroundColor: 'white', padding: '15px', borderRadius: '12px', marginBottom: '20px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  prixBig: { fontSize: '20px', fontWeight: 'bold', color: '#F57C00', marginTop: '5px' },
  busLayout: { backgroundColor: 'white', padding: '20px', borderRadius: '12px', marginBottom: '20px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  driverRow: { textAlign: 'center', marginBottom: '10px' },
  driverLabel: { fontSize: '14px', color: '#666', fontWeight: 'bold' },
  seatRow: { display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '10px' },
  seat: { width: '50px', height: '50px', border: '2px solid #ddd', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' },
  ticket: { backgroundColor: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center', marginBottom: '20px' },
  code: { fontSize: '28px', fontWeight: 'bold', color: '#1B5E20', letterSpacing: '3px', fontFamily: 'monospace', margin: '10px 0' },
  small: { fontSize: '12px', color: '#666', marginTop: '15px' },
  logoImg: { width: '200px', height: 'auto', display: 'block', margin: '0 auto 15px' },
  emptyBox: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', marginTop: '20px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  emptyIcon: { fontSize: '48px', margin: 0 },
  emptyTitle: { fontSize: '20px', fontWeight: 'bold', color: '#1B5E20', margin: '10px 0' },
  emptyText: { fontSize: '15px', color: '#333', margin: '5px 0', lineHeight: '1.5' },
  emptyHint: { fontSize: '13px', color: '#999', marginTop: '10px', fontStyle: 'italic' },
};
