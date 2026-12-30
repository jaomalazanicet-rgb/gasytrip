const axios = require('axios');
require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://gasytrip-tqyy.vercel.app'
  ]
}));
app.use(express.json({ limit: '10kb' }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);
app.use('/api/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 5 }));
app.use('/api/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 3 }));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});
pool.on('error', (err) => {
  console.error('Erreur sur un client inactif du pool:', err.message);
});
pool.connect()
  .then(() => console.log('Connecte a gasytrip_db'))
  .catch(err => console.error('Erreur DB:', err.message));

console.log('JWT_SECRET present:', !!process.env.JWT_SECRET);

app.get('/', (req, res) => {
  res.json({ message: "Bienvenue sur l'API Gasy Trip" });
});

app.get('/api/trajets', async (req, res) => {
  const { depart, arrivee, date } = req.query;
  try {
    const result = await pool.query(`
      SELECT t.id AS trajet_id, c.nom AS cooperative,
        ld.nom AS ville_depart, la.nom AS ville_arrivee,
        t.date_heure_depart, t.prix, t.places_disponibles,
        v.marque || ' ' || v.modele AS vehicule, v.classe, v.capacite_totale
      FROM trajets t
      JOIN axes a ON t.axe_id = a.id
      JOIN cooperatives c ON a.cooperative_id = c.id
      JOIN localites ld ON a.localite_depart_id = ld.id
      JOIN localites la ON a.localite_arrivee_id = la.id
      JOIN vehicules v ON t.vehicule_id = v.id
      WHERE ($1::text IS NULL OR ld.nom ILIKE '%' || $1 || '%')
        AND ($2::text IS NULL OR la.nom ILIKE '%' || $2 || '%')
        AND ($3::date IS NULL OR DATE(t.date_heure_depart) = $3::date)
        AND t.places_disponibles > 0
        AND t.statut = 'programme'
      ORDER BY t.date_heure_depart
    `, [depart || null, arrivee || null, date || null]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.get('/api/trajets/:id/places-occupees', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT numero_place FROM reservations 
       WHERE trajet_id = $1 AND statut NOT IN ('annulee', 'expiree')`,
      [req.params.id]
    );
    res.json(result.rows.map(r => r.numero_place));
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/register', async (req, res) => {
  const { nom, telephone, email, password } = req.body;
  if (!nom || !telephone || !password) {
    return res.status(400).json({ error: 'Nom, telephone et mot de passe requis' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Mot de passe trop court (min 6 caracteres)' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (nom, telephone, email, password_hash) 
       VALUES ($1, $2, $3, $4) RETURNING id, nom, telephone`,
      [nom, telephone, email || null, hash]
    );
    res.status(201).json({ success: true, user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Ce numero de telephone est deja utilise' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/login', async (req, res) => {
  const { telephone, password } = req.body;
  if (!telephone || !password) {
    return res.status(400).json({ error: 'Telephone et mot de passe requis' });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE telephone = $1', [telephone]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Utilisateur introuvable' });
    }
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Mot de passe incorrect' });
    }
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      success: true,
      token,
      user: { id: user.id, nom: user.nom, telephone: user.telephone, role: user.role }
    });
  } catch (err) {
    console.error('Erreur login:', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token manquant' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token invalide ou expire' });
  }
}

app.get('/api/mes-reservations', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.id, r.code_reservation, r.numero_place, r.statut,
        r.montant_total, r.created_at,
        t.date_heure_depart, t.prix,
        ld.nom AS ville_depart, la.nom AS ville_arrivee,
        c.nom AS cooperative,
        v.marque || ' ' || v.modele AS vehicule, v.classe
      FROM reservations r
      JOIN trajets t ON r.trajet_id = t.id
      JOIN axes a ON t.axe_id = a.id
      JOIN cooperatives c ON a.cooperative_id = c.id
      JOIN localites ld ON a.localite_depart_id = ld.id
      JOIN localites la ON a.localite_arrivee_id = la.id
      JOIN vehicules v ON t.vehicule_id = v.id
      WHERE r.user_id = $1
      ORDER BY r.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    console.error('Erreur mes-reservations:', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/reservations', authenticate, async (req, res) => {
  const { trajet_id, numero_place } = req.body;
  if (!trajet_id || !numero_place) {
    return res.status(400).json({ error: 'trajet_id et numero_place requis' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const trajet = await client.query(
      `SELECT t.*, v.capacite_totale 
       FROM trajets t JOIN vehicules v ON t.vehicule_id = v.id
       WHERE t.id = $1 AND t.places_disponibles > 0 FOR UPDATE`,
      [trajet_id]
    );
    if (trajet.rows.length === 0) throw new Error('Plus de places disponibles');
    const placeOccupee = await client.query(
      `SELECT 1 FROM reservations 
       WHERE trajet_id = $1 AND numero_place = $2 
       AND statut NOT IN ('annulee', 'expiree')`,
      [trajet_id, numero_place]
    );
    if (placeOccupee.rows.length > 0) throw new Error('Cette place est deja reservee');
    const code = 'TX' + Math.random().toString(36).substring(2, 10).toUpperCase();
    const resa = await client.query(
      `INSERT INTO reservations (user_id, trajet_id, numero_place, code_reservation, montant_total)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, trajet_id, numero_place, code, trajet.rows[0].prix]
    );
    await client.query(
      `UPDATE trajets SET places_disponibles = places_disponibles - 1 WHERE id = $1`,
      [trajet_id]
    );
    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      message: 'Reservation creee. Finalisez le paiement sous 15 minutes.',
      reservation: resa.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.post('/api/paiements', authenticate, async (req, res) => {
  const { reservation_id, methode, telephone_payeur } = req.body;
  if (!reservation_id || !methode) {
    return res.status(400).json({ error: 'reservation_id et methode requis' });
  }
  const methodesValides = ['mvola', 'orange_money', 'airtel_money'];
  if (!methodesValides.includes(methode)) {
    return res.status(400).json({ error: 'Methode invalide' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resa = await client.query(
      `SELECT * FROM reservations 
       WHERE id = $1 AND user_id = $2 AND statut = 'en_attente'`,
      [reservation_id, req.user.id]
    );
    if (resa.rows.length === 0) throw new Error('Reservation introuvable ou deja payee');
    const reservation = resa.rows[0];
    const prefix = methode === 'mvola' ? 'MV' : methode === 'orange_money' ? 'OM' : 'AM';
    const reference = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const paiement = await client.query(
      `INSERT INTO paiements (reservation_id, montant, methode, reference, telephone_payeur, statut)
       VALUES ($1, $2, $3, $4, $5, 'initie') RETURNING *`,
      [reservation_id, reservation.montant_total, methode, reference, telephone_payeur || null]
    );
    await client.query(
      `UPDATE paiements SET statut = 'reussi', updated_at = NOW() WHERE id = $1`,
      [paiement.rows[0].id]
    );
    await client.query(
      `UPDATE reservations SET statut = 'confirmee' WHERE id = $1`,
      [reservation_id]
    );
    await client.query('COMMIT');
    res.json({
      success: true,
      message: 'Paiement reussi. Reservation confirmee !',
      paiement: { id: paiement.rows[0].id, reference, montant: reservation.montant_total, methode, statut: 'reussi' },
      reservation: { id: reservation_id, code: reservation.code_reservation, statut: 'confirmee' }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});
// ============================================================
// MOT DE PASSE OUBLIÉ (simulé - code affiché dans la console)
// ============================================================
const resetCodes = {}; // stockage en mémoire : { telephone: { code, expire } }

app.post('/api/forgot-password', async (req, res) => {
  const { telephone } = req.body;
  if (!telephone) return res.status(400).json({ error: 'Telephone requis' });
  try {
    const user = await pool.query('SELECT id FROM users WHERE telephone = $1', [telephone]);
    if (user.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    resetCodes[telephone] = { code, expire: Date.now() + 15 * 60 * 1000 };
    console.log('CODE RESET pour', telephone, ':', code);
    res.json({ success: true, message: 'Code envoye (voir console backend pour le test)' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/reset-password', async (req, res) => {
  const { telephone, code, nouveauPassword } = req.body;
  if (!telephone || !code || !nouveauPassword) {
    return res.status(400).json({ error: 'Champs manquants' });
  }
  if (nouveauPassword.length < 6) {
    return res.status(400).json({ error: 'Mot de passe trop court (min 6 caracteres)' });
  }
  const entry = resetCodes[telephone];
  if (!entry || entry.code !== code) {
    return res.status(400).json({ error: 'Code invalide' });
  }
  if (Date.now() > entry.expire) {
    return res.status(400).json({ error: 'Code expire' });
  }
  try {
    const hash = await bcrypt.hash(nouveauPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE telephone = $2', [hash, telephone]);
    delete resetCodes[telephone];
    res.json({ success: true, message: 'Mot de passe reinitialise' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
function requireAgent(req, res, next) {
  if (!req.user || req.user.role !== 'agent') {
    return res.status(403).json({ error: 'Acces reserve aux agents de cooperative' });
  }
  next();
}

app.get('/api/admin/reservations', authenticate, requireAgent, async (req, res) => {
  try {
    const agent = await pool.query('SELECT cooperative_id FROM users WHERE id = $1', [req.user.id]);
    const cooperativeId = agent.rows[0]?.cooperative_id;
    if (!cooperativeId) {
      return res.status(403).json({ error: 'Aucune cooperative associee a cet agent' });
    }
    const result = await pool.query(`
      SELECT 
        r.id, r.code_reservation, r.numero_place, r.statut,
        r.montant_total, r.created_at,
        u.nom AS passager_nom, u.telephone AS passager_tel,
        t.date_heure_depart,
        ld.nom AS ville_depart, la.nom AS ville_arrivee,
        v.marque || ' ' || v.modele AS vehicule, v.classe
      FROM reservations r
      JOIN users u ON r.user_id = u.id
      JOIN trajets t ON r.trajet_id = t.id
      JOIN axes a ON t.axe_id = a.id
      JOIN localites ld ON a.localite_depart_id = ld.id
      JOIN localites la ON a.localite_arrivee_id = la.id
      JOIN vehicules v ON t.vehicule_id = v.id
      WHERE a.cooperative_id = $1
      ORDER BY t.date_heure_depart ASC, r.created_at DESC
    `, [cooperativeId]);
    res.json(result.rows);
  } catch (err) {
    console.error('Erreur admin reservations:', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.get('/api/admin/statistiques', authenticate, requireAgent, async (req, res) => {
  try {
    const agent = await pool.query('SELECT cooperative_id FROM users WHERE id = $1', [req.user.id]);
    const cooperativeId = agent.rows[0]?.cooperative_id;
    if (!cooperativeId) {
      return res.status(403).json({ error: 'Aucune cooperative associee a cet agent' });
    }
    const result = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE r.statut = 'confirmee') AS reservations_confirmees,
        COUNT(*) FILTER (WHERE r.statut = 'en_attente') AS reservations_en_attente,
        COALESCE(SUM(r.montant_total) FILTER (WHERE r.statut = 'confirmee'), 0) AS chiffre_affaires
      FROM reservations r
      JOIN trajets t ON r.trajet_id = t.id
      JOIN axes a ON t.axe_id = a.id
      WHERE a.cooperative_id = $1
        AND DATE(t.date_heure_depart) = CURRENT_DATE
    `, [cooperativeId]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erreur admin stats:', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.patch('/api/admin/reservations/:id/embarquer', authenticate, requireAgent, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE reservations SET statut = 'embarquee' WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reservation introuvable' });
    }
    res.json({ success: true, reservation: result.rows[0] });
  } catch (err) {
    console.error('Erreur admin embarquer:', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
async function envoyerSMS(telephone, message) {
  try {
    const tokenRes = await axios.post(
      'https://api.orange.com/oauth/v3/token',
      'grant_type=client_credentials',
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(
            process.env.ORANGE_CLIENT_ID + ':' + process.env.ORANGE_CLIENT_SECRET
          ).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    const accessToken = tokenRes.data.access_token;

    const sender = process.env.ORANGE_SENDER || 'GASYTRIP';
    const tel = telephone.replace(/^\+/, '');

    await axios.post(
      `https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B${sender}/requests`,
      {
        outboundSMSMessageRequest: {
          address: `tel:+${tel}`,
          senderAddress: `tel:+${sender}`,
          outboundSMSTextMessage: { message }
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('SMS envoye a', telephone);
  } catch (err) {
    console.error('Erreur envoi SMS:', err.response?.data || err.message);
  }
}
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur Gasy Trip sur http://localhost:${PORT}`);
});
