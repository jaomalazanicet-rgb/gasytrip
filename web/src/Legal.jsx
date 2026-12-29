import { useState } from 'react';

export default function Legal({ onBack }) {
  const [page, setPage] = useState('cgu');

  return (
    <div style={styles.container}>
      <button style={styles.backBtn} onClick={onBack}>← Retour</button>

      <div style={styles.tabs}>
        <button
          style={page === 'cgu' ? styles.tabActive : styles.tab}
          onClick={() => setPage('cgu')}
        >
          Conditions d'utilisation
        </button>
        <button
          style={page === 'confidentialite' ? styles.tabActive : styles.tab}
          onClick={() => setPage('confidentialite')}
        >
          Confidentialité
        </button>
      </div>

      {page === 'cgu' && (
        <div style={styles.content}>
          <h1 style={styles.title}>Conditions Générales d'Utilisation</h1>
          <p style={styles.date}>Dernière mise à jour : Décembre 2026</p>

          <h2 style={styles.h2}>1. Objet du service</h2>
          <p>Gasy Trip est une plateforme de réservation de taxi-brousse à Madagascar. Elle permet aux utilisateurs de rechercher des trajets, réserver des places et payer en ligne auprès des coopératives partenaires (Soatrans, Besady, Kofmad).</p>

          <h2 style={styles.h2}>2. Compte utilisateur</h2>
          <p>Pour réserver un trajet, vous devez créer un compte avec un nom, un numéro de téléphone et un mot de passe. Vous êtes responsable de la confidentialité de vos identifiants et de toutes les activités effectuées depuis votre compte.</p>

          <h2 style={styles.h2}>3. Réservations et paiements</h2>
          <p>Les réservations sont soumises à la disponibilité des places. Le paiement peut être effectué via MVola, Orange Money ou Airtel Money. Une réservation non payée dans un délai de 15 minutes peut être annulée automatiquement.</p>

          <h2 style={styles.h2}>4. Annulation et remboursement</h2>
          <p>Les conditions d'annulation et de remboursement sont définies par les coopératives partenaires. Gasy Trip agit en tant qu'intermédiaire technique et ne peut être tenu responsable des retards, annulations ou incidents liés au transport.</p>

          <h2 style={styles.h2}>5. Responsabilité</h2>
          <p>Gasy Trip met tout en œuvre pour assurer la fiabilité des informations affichées. Toutefois, nous ne garantissons pas l'exactitude des horaires, des prix ou des places disponibles, qui sont fournis par les coopératives.</p>

          <h2 style={styles.h2}>6. Modification des CGU</h2>
          <p>Nous nous réservons le droit de modifier ces conditions à tout moment. Les utilisateurs seront informés des changements importants par notification dans l'application.</p>

          <h2 style={styles.h2}>7. Droit applicable</h2>
          <p>Les présentes conditions sont régies par le droit malgache. Tout litige sera soumis aux tribunaux compétents d'Antananarivo.</p>

          <h2 style={styles.h2}>8. Contact</h2>
          <p>Pour toute question, contactez-nous :</p>
<ul style={styles.list}>
  <li>Email : <strong>gasytrip.contact@gmail.com</strong></li>
  <li>Téléphone : <strong>+261 32 44 803 88 </strong> / <strong>+261 36 13 454 24 </strong></li> 
</ul>
        </div>
      )}

      {page === 'confidentialite' && (
        <div style={styles.content}>
          <h1 style={styles.title}>Politique de Confidentialité</h1>
          <p style={styles.date}>Dernière mise à jour : Décembre 2026</p>

          <h2 style={styles.h2}>1. Données collectées</h2>
          <p>Nous collectons les informations suivantes lors de votre inscription et de vos réservations :</p>
          <ul style={styles.list}>
            <li>Nom complet</li>
            <li>Numéro de téléphone</li>
            <li>Adresse e-mail (optionnelle)</li>
            <li>Historique des réservations (trajet, place, montant, date)</li>
            <li>Moyen de paiement utilisé</li>
          </ul>

          <h2 style={styles.h2}>2. Utilisation des données</h2>
          <p>Vos données sont utilisées pour :</p>
          <ul style={styles.list}>
            <li>Traiter et confirmer vos réservations</li>
            <li>Communiquer avec vous concernant votre voyage</li>
            <li>Améliorer nos services</li>
            <li>Respecter nos obligations légales</li>
          </ul>

          <h2 style={styles.h2}>3. Partage avec les coopératives</h2>
          <p>Vos informations de réservation (nom, téléphone, trajet, place) sont transmises aux coopératives partenaires (Soatrans, Besady, Kofmad) uniquement pour confirmer votre réservation et vous identifier à la gare.</p>

          <h2 style={styles.h2}>4. Durée de conservation</h2>
          <p>Vos données sont conservées pendant la durée de votre compte, puis archivées pendant 3 ans pour des raisons légales et comptables.</p>

          <h2 style={styles.h2}>5. Vos droits</h2>
          <p>Conformément à la loi malgache n° 2014-038 sur la protection des données personnelles, vous disposez des droits suivants :</p>
          <ul style={styles.list}>
            <li>Droit d'accès à vos données</li>
            <li>Droit de rectification</li>
            <li>Droit à l'effacement (suppression de compte)</li>
            <li>Droit d'opposition au traitement</li>
          </ul>
          <p>Pour exercer ces droits, contactez-nous à <strong>gasytrip.contact@gmail.com</strong>.</p>

          <h2 style={styles.h2}>6. Sécurité</h2>
          <p>Nous protégeons vos données avec :</p>
          <ul style={styles.list}>
            <li>Hachage des mots de passe (bcrypt)</li>
            <li>Authentification par token JWT</li>
            <li>Connexion chiffrée HTTPS</li>
            <li>Limitation du nombre de tentatives de connexion</li>
          </ul>

          <h2 style={styles.h2}>7. Cookies</h2>
          <p>Nous utilisons uniquement des cookies techniques nécessaires au fonctionnement de l'application (session, authentification). Aucun cookie publicitaire n'est utilisé.</p>

          <h2 style={styles.h2}>8. Contact</h2>
          <p>Pour toute question sur la protection de vos données :</p>
<ul style={styles.list}>
  <li>Email : <strong>gasytrip.contact@gmail.com</strong></li>
  <li>Téléphone : <strong>+261 32 44 803 88 </strong> / <strong>+261 36 13 454 24 </strong></li>
</ul>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: '700px', margin: '0 auto', padding: '20px', fontFamily: 'Poppins, sans-serif', backgroundColor: '#FAFAFA', minHeight: '100vh' },
  backBtn: { background: 'none', border: 'none', color: '#1B5E20', fontSize: '16px', cursor: 'pointer', marginBottom: '20px', padding: 0 },
  tabs: { display: 'flex', gap: '10px', marginBottom: '20px' },
  tab: { flex: 1, padding: '12px', backgroundColor: '#eee', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  tabActive: { flex: 1, padding: '12px', backgroundColor: '#1B5E20', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  content: { backgroundColor: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' },
  title: { color: '#1B5E20', fontSize: '24px', marginBottom: '5px' },
  date: { color: '#999', fontSize: '12px', marginBottom: '20px' },
  h2: { color: '#1B5E20', fontSize: '16px', marginTop: '20px', marginBottom: '8px' },
  list: { paddingLeft: '20px', margin: '5px 0' },
};
