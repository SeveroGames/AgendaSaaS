import { useState } from "react";
import { Receipt, DollarSign, CheckCircle2, Clock, FileDown } from "lucide-react";
import { api } from "../services/apiClient";
import { downloadInvoicePdf } from "../services/invoicePdf";

export default function InvoicesTab({ invoices, clients, onRefresh, notify }) {
  const [form, setForm] = useState({
    clientId: "",
    concept: "",
    subtotal: "",
    taxRate: "0.15",
  });
  const [loading, setLoading] = useState(false);

  const subtotalNum = parseFloat(form.subtotal) || 0;
  const taxRateNum = parseFloat(form.taxRate) || 0;
  const taxPreview = subtotalNum * taxRateNum;
  const totalPreview = subtotalNum + taxPreview;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const client = clients.find((c) => c.clientId === form.clientId);
    if (!client) {
      notify("Selecciona un cliente válido.", "error");
      return;
    }

    setLoading(true);
    try {
      await api.createInvoice({
        clientId: client.clientId,
        clientName: client.fullName,
        concept: form.concept,
        subtotal: subtotalNum,
        taxRate: taxRateNum,
      });
      setForm({ clientId: "", concept: "", subtotal: "", taxRate: "0.15" });
      notify("Comprobante emitido correctamente.", "success");
      await onRefresh();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (sk) => {
    try {
      await api.markInvoicePaid(sk, "PAGADO");
      notify("Pago registrado y sumado a ingresos.", "success");
      await onRefresh();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDownloadPdf = (invoice) => {
    try {
      downloadInvoicePdf(invoice);
      notify("Comprobante PDF descargado.", "success");
    } catch (err) {
      notify("No se pudo generar el PDF.", "error");
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-4 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 h-fit shadow-xl">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Nuevo Comprobante</h2>
            <p className="text-xs text-slate-400">Cálculo automático de impuestos</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Cliente *</label>
            <select
              required
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">Seleccionar cliente...</option>
              {clients.map((c) => (
                <option key={c.clientId} value={c.clientId}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Concepto / Servicio *</label>
            <input
              type="text"
              required
              placeholder="Ej. Honorarios de consulta"
              value={form.concept}
              onChange={(e) => setForm({ ...form, concept: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Subtotal ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={form.subtotal}
                onChange={(e) => setForm({ ...form, subtotal: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Impuesto</label>
              <select
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="0.15">IVA 15%</option>
                <option value="0">Exento 0%</option>
              </select>
            </div>
          </div>

          {/* Vista previa financiera */}
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal:</span>
              <span>${subtotalNum.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>IVA ({(taxRateNum * 100).toFixed(0)}%):</span>
              <span>${taxPreview.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-white pt-1.5 border-t border-slate-800">
              <span>Total a cobrar:</span>
              <span className="text-emerald-400">${totalPreview.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 transition cursor-pointer"
          >
            {loading ? "Emitiendo..." : "Emitir Comprobante"}
          </button>
        </form>
      </div>

      <div className="xl:col-span-8 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 shadow-xl">
        <div className="mb-5">
          <h2 className="text-base font-bold text-white">Historial de Comprobantes</h2>
          <p className="text-xs text-slate-400">{invoices.length} documentos registrados</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-[11px] uppercase tracking-wider bg-slate-950/70 text-slate-400 border-y border-slate-800">
              <tr>
                <th className="px-4 py-3">Cliente / Detalle</th>
                <th className="px-4 py-3">Desglose</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {invoices.map((inv) => (
                <tr key={inv.invoiceId} className="hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-white">{inv.clientName}</div>
                    <div className="text-xs text-slate-400">{inv.concept}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400">
                    Sub: ${Number(inv.subtotal).toFixed(2)} + IVA: ${Number(inv.taxAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-white">
                    ${Number(inv.total).toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5">
                    {inv.status === "PAGADO" ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                        <CheckCircle2 className="w-3 h-3" /> Pagado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
                        <Clock className="w-3 h-3" /> Pendiente
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDownloadPdf(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-indigo-600/20 hover:text-indigo-300 border border-slate-700 hover:border-indigo-500/40 text-slate-300 rounded-lg text-xs font-medium transition cursor-pointer"
                        title="Descargar comprobante PDF"
                      >
                        <FileDown className="w-3.5 h-3.5" /> PDF
                      </button>

                      {inv.status === "PENDIENTE" && (
                        <button
                          onClick={() => handlePay(inv.sk)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow transition cursor-pointer"
                        >
                          <DollarSign className="w-3.5 h-3.5" /> Cobrar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <Receipt className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">Sin comprobantes emitidos</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}