import { useState, useEffect } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import { Bus, MapPin, User, LogOut, CheckCircle, ArrowLeft, Phone, Ticket, Clock } from 'lucide-react';

const API_URL = 'http://localhost:3000';

export default function App() {
  const [user, setUser] = useState(null);
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [depart, setDepart] = useState('Antananarivo');
  const [arrivee, setArrivee] = useState('Fianarantsoa');
  const [trajets, setTrajets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [vue, setVue] = useState('accueil');
  const [trajetSelectionne, setTrajetSelectionne] = useState(null);
  const [placeSelectionnee, setPlaceSelectionnee] = useState(null);
  const [placesOccupees, setPlacesOccupees] = useState([]);
  const [reservation, setReservation] = useState(null);
  const [methodePaiement, setMethodePaiement] = useState('mvola');
  const [telephonePayeur, setTelephonePayeur] = useState('');
  const [paiementEnCours, setPaiementEnCours] = useState(false);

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
    if (!telephone || !password) { toast.error('Remplis tous les champs'); return; }
    try {
      const res = await axios.post(`${API_URL}/api/login`, { telephone, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      toast.success(`Bienvenue ${res.data.user.nom} !`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur de connexion');
    }
  };

  const deconnecter = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setVue('accueil');
    toast.success('Deconnecte');
  };

  const rechercher = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/trajets`, { params: { depart, arrivee } });
      setTrajets(res.data);
      if (res.data.length === 0) toast('Aucun trajet trouve', { icon: '🔍' });
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const confirmerReservation = async () => {
    if (!placeSelectionnee) { toast.error('Choisis une place'); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/api/reservations`,
        { trajet_id: trajetSelectionne.trajet_id, numero_place: placeSelectionnee },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReservation(res.data.reservation);
      setVue('paiement');
      toast.success('Place reservee !');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const payer = async () => {
    if (!reservation) return;
    if (!telephonePayeur) { toast.error('Entre ton numero'); return; }
    setPaiementEnCours(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/paiements`,
        { reservation_id: reservation.id, methode: methodePaiement, telephone_payeur: telephonePayeur },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVue('confirmation');
      toast.success('Paiement reussi !');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur de paiement');
    } finally {
      setPaiementEnCours(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gasy-green to-green-700 p-4">
        <Toaster position="top-center" />
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gasy-green rounded-full mb-4">
              <Bus className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gasy-green">Gasy Trip</h1>
            <p className="text-gray-500 mt-2">Voyagez malgache, voyagez facile</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Telephone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="+261 34 00 000 00"
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gasy-orange outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ton mot de passe"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gasy-orange outline-none"
              />
            </div>
            <button onClick={connecter} className="w-full bg-gasy-orange hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition shadow-lg">
              Se connecter
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gasy-cream">
      <Toaster position="top-center" />
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gasy-green rounded-full flex items-center justify-center">
              <Bus className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-gasy-green">Gasy Trip</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{user.nom}</span>
            </div>
            <button onClick={deconnecter} className="flex items-center gap-1 bg-red-50 hover:bg-red-100 text-gasy-red px-3 py-2 rounded-lg text-sm font-medium">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Deconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {vue === 'accueil' && (
          <div>
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gasy-green mb-2">Ou allez-vous ?</h1>
              <p className="text-gray-600">Reservez votre taxi-brousse en quelques clics</p>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gasy-green" /> Depart
                  </label>
                  <input value={depart} onChange={(e) => setDepart(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gasy-orange outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gasy-orange" /> Arrivee
                  </label>
                  <input value={arrivee} onChange={(e) => setArrivee(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gasy-orange outline-none" />
                </div>
              </div>
              <button onClick={rechercher} disabled={loading} className="w-full bg-gasy-orange hover:bg-orange-600 text-white font-bold py-4 rounded-xl transition shadow-lg disabled:opacity-50">
                {loading ? 'Recherche...' : 'Rechercher un trajet'}
              </button>
            </div>

            {trajets.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-800 mb-4">{trajets.length} trajet(s) disponible(s)</h2>
                <div className="space-y-3">
                  {trajets.map((t) => (
                    <div key={t.trajet_id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="bg-gasy-green text-white px-3 py-1 rounded-full text-xs font-bold">{t.cooperative}</span>
                          <span className="bg-orange-100 text-gasy-orange px-3 py-1 rounded-full text-xs font-bold">{t.classe}</span>
                        </div>
                        <span className="text-xs text-gray-500">{t.vehicule}</span>
                      </div>
                      <h3 className="text-lg font-bold text-gasy-green mb-2">{t.ville_depart} vers {t.ville_arrivee}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                        <Clock className="w-4 h-4" />
                        <span>{new Date(t.date_heure_depart).toLocaleString('fr-FR')}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-2xl font-bold text-gasy-orange">{Number(t.prix).toLocaleString('fr-FR')} Ar</p>
                          <p className="text-xs text-gray-500">{t.places_disponibles} places restantes</p>
                        </div>
                        <button onClick={() => { setTrajetSelectionne(t); setPlaceSelectionnee(null); setVue('reservation'); }} className="bg-gasy-green hover:bg-green-800 text-white font-bold px-6 py-3 rounded-xl transition shadow-md">
                          Reserver
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {vue === 'reservation' && trajetSelectionne && (
          <div>
            <button onClick={() => setVue('accueil')} className="flex items-center gap-2 text-gasy-green font-medium mb-4 hover:underline">
              <ArrowLeft className="w-4 h-4" /> Retour
            </button>
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-2xl font-bold text-gasy-green mb-4">Choisis ta place</h2>
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="bg-gasy-green text-white px-3 py-1 rounded-full font-bold">{trajetSelectionne.cooperative}</span>
                <span className="text-gray-600">{trajetSelectionne.vehicule}</span>
                <span className="text-gray-600">{trajetSelectionne.ville_depart} vers {trajetSelectionne.ville_arrivee}</span>
                <span className="font-bold text-gasy-orange">{Number(trajetSelectionne.prix).toLocaleString('fr-FR')} Ar</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 28 }, (_, i) => i + 1).map((num) => {
                  const place = `${num}`;
                  const occupee = placesOccupees.includes(place);
                  const selectionnee = placeSelectionnee === place;
                  return (
                    <button key={place} disabled={occupee} onClick={() => setPlaceSelectionnee(place)}
                      className={`aspect-square rounded-xl font-bold text-lg transition ${
                        occupee ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : selectionnee ? 'bg-gasy-orange text-white shadow-lg scale-105' : 'bg-white border-2 border-gray-200 hover:border-gasy-orange text-gray-700'
                      }`}>
                      {place}
                    </button>
                  );
                })}
              </div>
            </div>
            <button onClick={confirmerReservation} disabled={!placeSelectionnee} className="w-full bg-gasy-orange hover:bg-orange-600 text-white font-bold py-4 rounded-xl transition shadow-lg disabled:opacity-50">
              {placeSelectionnee ? `Confirmer la place ${placeSelectionnee}` : 'Choisis une place'}
            </button>
          </div>
        )}

        {vue === 'paiement' && reservation && (
          <div>
            <h2 className="text-2xl font-bold text-gasy-green mb-6">Paiement</h2>
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <div className="flex justify-between mb-3">
                <span className="text-gray-600">Place</span>
                <span className="font-bold">{reservation.numero_place}</span>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-bold text-gasy-orange">{Number(reservation.montant_total).toLocaleString('fr-FR')} Ar</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">Mode de paiement</label>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {['mvola', 'orange_money', 'airtel_money'].map((m) => (
                  <button key={m} onClick={() => setMethodePaiement(m)}
                    className={`p-4 rounded-xl border-2 font-bold transition ${methodePaiement === m ? 'border-gasy-orange bg-orange-50 text-gasy-orange' : 'border-gray-200 text-gray-600'}`}>
                    {m === 'mvola' ? 'MVola' : m === 'orange_money' ? 'Orange' : 'Airtel'}
                  </button>
                ))}
              </div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Numero de telephone</label>
              <input value={telephonePayeur} onChange={(e) => setTelephonePayeur(e.target.value)} placeholder="+261 34 00 000 00" className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gasy-orange outline-none mb-4" />
              <button onClick={payer} disabled={paiementEnCours} className="w-full bg-gasy-orange hover:bg-orange-600 text-white font-bold py-4 rounded-xl transition shadow-lg disabled:opacity-50">
                {paiementEnCours ? 'Paiement...' : `Payer ${Number(reservation.montant_total).toLocaleString('fr-FR')} Ar`}
              </button>
            </div>
          </div>
        )}

        {vue === 'confirmation' && reservation && (
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
              <CheckCircle className="w-12 h-12 text-gasy-green" />
            </div>
            <h2 className="text-3xl font-bold text-gasy-green mb-2">Reservation confirmee !</h2>
            <p className="text-gray-600 mb-6">Presente ce code a la gare</p>
            <div className="bg-gradient-to-br from-gasy-green to-green-700 rounded-2xl p-6 text-white mb-6">
              <Ticket className="w-8 h-8 mx-auto mb-2 opacity-80" />
              <p className="text-xs uppercase tracking-wider opacity-80 mb-1">Code de reservation</p>
              <p className="text-3xl font-bold tracking-widest font-mono">{reservation.code_reservation}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gasy-cream rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">Place</p>
                <p className="font-bold text-lg">{reservation.numero_place}</p>
              </div>
              <div className="bg-gasy-cream rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">Montant</p>
                <p className="font-bold text-lg text-gasy-orange">{Number(reservation.montant_total).toLocaleString('fr-FR')} Ar</p>
              </div>
            </div>
            <button onClick={() => setVue('accueil')} className="w-full bg-gasy-green hover:bg-green-800 text-white font-bold py-4 rounded-xl transition">
              Retour a l'accueil
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
