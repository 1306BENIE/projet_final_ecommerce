import React from "react";
import Overview from "../analytics/Overview";

// Accueil de l'admin : chiffres réels de la plateforme (30 derniers jours).
const AdminDashboard = () => <Overview scope="platform" />;

export default AdminDashboard;
