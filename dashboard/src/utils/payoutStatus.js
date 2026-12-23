// Libellés et couleurs des demandes de retrait, partagés par les écrans vendeur et admin.
export const PAYOUT_STATUS = {
  pending: { label: "En attente", badge: "bg-yellow-500 text-black" },
  paid: { label: "Versée", badge: "bg-green-700 text-white" },
  rejected: { label: "Refusée", badge: "bg-slate-600 text-white" },
};

// Comment la demande a été versée (ou pourquoi elle a été refusée).
export const payoutDetails = (payout) => {
  if (payout.status === "rejected") return `Motif : ${payout.rejectReason || "—"}`;
  if (payout.status !== "paid") return "—";
  return payout.method === "stripe" ? "Virement Stripe" : `Paiement manuel · réf. ${payout.reference}`;
};
