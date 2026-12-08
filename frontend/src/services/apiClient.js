import { getCurrentSession } from "./cognitoAuth";

const API_URL = import.meta.env.VITE_API_URL;

async function request(path, options = {}) {
  const session = await getCurrentSession();
  if (!session) {
    throw new Error("Sesión expirada. Inicia sesión nuevamente.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.idToken}`,
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Error HTTP ${response.status}`);
  }
  return data;
}

export const api = {
  // Clientes
  getClients: () => request("/clients"),
  createClient: (payload) =>
    request("/clients", { method: "POST", body: JSON.stringify(payload) }),

  // Citas
  getAppointments: (date = "") =>
    request(date ? `/appointments?date=${date}` : "/appointments"),
  createAppointment: (payload) =>
    request("/appointments", { method: "POST", body: JSON.stringify(payload) }),
  updateAppointmentStatus: (sk, status) =>
    request("/appointments/status", {
      method: "PATCH",
      body: JSON.stringify({ sk, status }),
    }),

  // Comprobantes
  getInvoices: () => request("/invoices"),
  createInvoice: (payload) =>
    request("/invoices", { method: "POST", body: JSON.stringify(payload) }),
  markInvoicePaid: (sk, status = "PAGADO") =>
    request("/invoices/pay", {
      method: "PATCH",
      body: JSON.stringify({ sk, status }),
    }),

  // Equipo (Solo ADMIN)
  inviteStaff: (payload) =>
    request("/staff/invite", { method: "POST", body: JSON.stringify(payload) }),
};