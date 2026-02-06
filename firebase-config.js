// =====================================================
// CONFIGURAÇÃO DO FIREBASE - Chama o PX!
// =====================================================

const firebaseConfig = {
    apiKey: "AIzaSyBwUFZ90yHRFUd2R6IyAs8t7y0ZGN_DkWc",
    authDomain: "chama-o-px.firebaseapp.com",
    projectId: "chama-o-px",
    storageBucket: "chama-o-px.firebasestorage.app",
    messagingSenderId: "124814715703",
    appId: "1:124814715703:web:aeac643103c94b8d5688b2",
    measurementId: "G-2QVYRVMNVF"
};

// Inicialização do Firebase (usando versão compat para scripts CDN)
firebase.initializeApp(firebaseConfig);

// Referência ao Firestore
const db = firebase.firestore();

console.log('Firebase conectado com sucesso ao projeto: ' + firebaseConfig.projectId);
