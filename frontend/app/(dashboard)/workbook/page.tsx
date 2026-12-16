"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api";
import { workbookI18n } from "./workbook-i18n";

const areas = ["office", "company", "vehicles"] as const;
const statuses = ["incomplete", "pending", "completed"] as const;

type Area = (typeof areas)[number];
type Status = (typeof statuses)[number];
type Item = { description: string; quantity: number; unit: string };
type Ticket = {
  _id: string;
  number: number;
  area: Area;
  status: Status;
  subject: string;
  department: string;
  vehicle: string;
  dateBS: string;
  neededBS: string;
  reason: string;
  items: Item[];
};

const border: Record<Status, string> = {
  incomplete: "border-red-500",
  pending: "border-yellow-400",
  completed: "border-green-600",
};

const card = "rounded-xl border border-slate-200 bg-white p-4 sm:p-6";
const button = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm";
const primary =
  "rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white disabled:opacity-50";
const input =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2";
const ticketNo = (n: number) => `MR-${String(n).padStart(5, "0")}`;

function useWorkbookText() {
  return useTranslation("translation", { i18n: workbookI18n });
}
function Field({
  name,
  label,
  max = 100,
  hint,
  defaultValue = "",
}: {
  name: string;
  label: string;
  max?: number;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        name={name}
        required
        maxLength={max}
        placeholder={hint}
        defaultValue={defaultValue}
        className={input}
      />
    </label>
  );
}

function RequestForm({
  area,
  ticket,
  onSave,
  onCancel,
}: {
  area: Area;
  ticket?: Ticket;
  onSave: (ticket: Ticket) => void;
  onCancel: () => void;
}) {
  const { t } = useWorkbookText();
  const [rows, setRows] = useState<Item[]>(
    () =>
      ticket?.items.map((item) => ({ ...item })) ?? [
        { description: "", unit: "", quantity: 0 },
      ],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;

    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();

    const body = {
      area,
      subject: text("subject"),
      department: text("department"),
      dateBS: text("dateBS"),
      neededBS: text("neededBS"),
      vehicle: text("vehicle"),
      reason: text("reason"),
      items: rows.map((_, i) => ({
        description: text(`item-${i}`),
        unit: text(`unit-${i}`),
        quantity: Number(text(`qty-${i}`)),
      })),
    };

    busy.current = true;
    setSaving(true);
    setError(false);

    try {
      const response = ticket
        ? await api.patch(`/requisitions/${area}/${ticket._id}`, body)
        : await api.post("/requisitions", body);

      onSave(response.data.data);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      <h2 className="text-lg font-semibold">
        {ticket
          ? `${t("editRequest")} · ${ticketNo(ticket.number)}`
          : t("form")}
        {" · "}
        {t(area)}
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          name="subject"
          label={t("subject")}
          defaultValue={ticket?.subject}
        />
        <Field
          name="department"
          label={t("department")}
          defaultValue={ticket?.department}
        />
        <Field
          name="dateBS"
          label={t("date")}
          max={10}
          hint="2083-08-18"
          defaultValue={ticket?.dateBS}
        />
        <Field
          name="neededBS"
          label={t("needed")}
          max={10}
          hint="2083-08-20"
          defaultValue={ticket?.neededBS}
        />

        {area === "vehicles" && (
          <Field
            name="vehicle"
            label={t("vehicle")}
            max={60}
            defaultValue={ticket?.vehicle}
          />
        )}
      </div>

      {rows.map((row, i) => (
        <fieldset
          key={i}
          className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[2fr_1fr_1fr]"
        >
          <legend className="px-1">{i + 1}</legend>
          <Field
            name={`item-${i}`}
            label={t("item")}
            max={200}
            defaultValue={row.description}
          />
          <Field
            name={`unit-${i}`}
            label={t("unit")}
            max={30}
            defaultValue={row.unit}
          />
          <label className="text-sm font-medium">
            {t("quantity")}
            <input
              className={input}
              name={`qty-${i}`}
              type="number"
              required
              min="0.001"
              step="0.001"
              max="1000000"
              defaultValue={row.quantity || ""}
            />
          </label>
        </fieldset>
      ))}

      <div className="flex flex-wrap gap-2">
        {rows.length < 20 && (
          <button
            type="button"
            className={button}
            onClick={() =>
              setRows((old) => [
                ...old,
                { description: "", unit: "", quantity: 0 },
              ])
            }
          >
            {t("addRow")}
          </button>
        )}
        {rows.length > 1 && (
          <button
            type="button"
            className={button}
            onClick={() => setRows((old) => old.slice(0, -1))}
          >
            {t("removeRow")}
          </button>
        )}
      </div>

      <label className="block text-sm font-medium">
        {t("reason")}
        <textarea
          className={input}
          name="reason"
          required
          rows={3}
          maxLength={1500}
          defaultValue={ticket?.reason ?? ""}
        />
      </label>

      {error && (
        <p role="alert" className="text-red-700">
          {t(ticket ? "editFailed" : "saveFailed")}
        </p>
      )}

      <div className="flex gap-2">
        <button className={primary} disabled={saving}>
          {t(saving ? "saving" : ticket ? "saveChanges" : "save")}
        </button>
        <button
          type="button"
          className={button}
          disabled={saving}
          onClick={onCancel}
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}

function RequestDetail({ ticket }: { ticket: Ticket }) {
  const { t } = useWorkbookText();
  return (
    <article id="workbook-print" className={`${card} space-y-4`}>
      <header className="text-center">
        <h2 className="text-xl font-bold">{t("organization")}</h2>
        <p className="font-semibold">{t("form")}</p>
      </header>
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <p>
          {t("number")}: <b>{ticketNo(ticket.number)}</b>
        </p>
        <p>
          {t("date")}: {ticket.dateBS}
        </p>
        <p>
          {t("department")}: {ticket.department}
        </p>
        <p>
          {t("needed")}: {ticket.neededBS}
        </p>
        <p>
          {t("subject")}: {ticket.subject}
        </p>
        <p>
          {t("status")}: {t(ticket.status)}
        </p>
        {ticket.vehicle && (
          <p>
            {t("vehicle")}: {ticket.vehicle}
          </p>
        )}
      </div>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            {["serial", "item", "unit", "quantity"].map((k) => (
              <th className="border border-slate-400 p-2" key={k}>
                {t(k)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.max(5, ticket.items.length) }, (_, i) => {
            const row = ticket.items[i];
            return (
              <tr key={i}>
                {[i + 1, row?.description, row?.unit, row?.quantity].map(
                  (v, j) => (
                    <td key={j} className="border border-slate-400 p-2">
                      {v}
                    </td>
                  ),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="whitespace-pre-wrap">
        {t("reason")}: {ticket.reason}
      </p>
      <div className="grid grid-cols-2 gap-6 pt-12 text-center text-xs sm:grid-cols-4">
        {["requested", "head", "store", "approval"].map((k) => (
          <div key={k} className="border-t border-slate-500 pt-2">
            {t(k)}
          </div>
        ))}
      </div>
    </article>
  );
}

function AreaPage({
  area,
  manager,
  canChangeStatus,
}: {
  area: Area;
  manager: boolean;
  canChangeStatus: boolean;
}) {
  const { t } = useWorkbookText();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, select] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [statusError, setStatusError] = useState(false);
  const selected = tickets.find((row) => row._id === selectedId);
  const [editing, setEditing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErrorId, setDeleteErrorId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    api
      .get(`/requisitions/${area}`, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setTickets(res.data.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [area, reload]);

  async function changeStatus(ticket: Ticket, status: Status) {
    setUpdating(true);
    setStatusError(false);
    try {
      const res = await api.patch(
        `/requisitions/${area}/${ticket._id}/status`,
        { status },
      );
      setTickets((old) =>
        old.map((row) => (row._id === ticket._id ? res.data.data : row)),
      );
    } catch {
      setStatusError(true);
    } finally {
      setUpdating(false);
    }
  }

  async function removeTicket(ticket: Ticket) {
    if (!manager || deleting) return;

    setDeleting(true);
    setDeleteErrorId("");

    try {
      await api.delete(`/requisitions/${area}/${ticket._id}`);
      setTickets((old) => old.filter((row) => row._id !== ticket._id));
      select("");
      setEditing(false);
      setConfirmDeleteId("");
    } catch {
      setDeleteErrorId(ticket._id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t(area)}</h2>
        {!creating && !editing && !deleting && !loading && !failed && (
          <button
            className={primary}
            onClick={() => {
              select("");
              setCreating(true);
            }}
          >
            {t("raise")}
          </button>
        )}
      </header>

      {area === "office" && manager && (
        <div className="flex gap-2">
          <Link className={button} href="/rasid">
            {t("rasid")}
          </Link>
          <Link className={button} href="/bharpai">
            {t("bharpai")}
          </Link>
        </div>
      )}

      {(creating || (editing && manager && selected)) && (
        <RequestForm
          key={editing ? selected?._id : "new"}
          area={area}
          ticket={editing ? selected : undefined}
          onCancel={() => {
            setCreating(false);
            setEditing(false);
          }}
          onSave={(saved) => {
            setTickets((old) =>
              old.some((row) => row._id === saved._id)
                ? old.map((row) => (row._id === saved._id ? saved : row))
                : [saved, ...old],
            );
            select(saved._id);
            setCreating(false);
            setEditing(false);
            setConfirmDeleteId("");
            setStatusError(false);
          }}
        />
      )}

      {selected && !editing && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {manager && (
              <>
                <button
                  type="button"
                  className={button}
                  disabled={deleting || updating}
                  onClick={() => {
                    setEditing(true);
                    setConfirmDeleteId("");
                    setDeleteErrorId("");
                  }}
                >
                  {t("edit")}
                </button>

                {confirmDeleteId !== selected._id ? (
                  <button
                    type="button"
                    disabled={updating}
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
                    onClick={() => {
                      setConfirmDeleteId(selected._id);
                      setDeleteErrorId("");
                    }}
                  >
                    {t("delete")}
                  </button>
                ) : (
                  <div className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
                    <p className="text-sm text-red-900">
                      {t("deletePrompt", { number: ticketNo(selected.number) })}
                    </p>
                    <button
                      type="button"
                      disabled={deleting || updating}
                      className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                      onClick={() => void removeTicket(selected)}
                    >
                      {t(deleting ? "deleting" : "confirmDelete")}
                    </button>
                    <button
                      type="button"
                      className={button}
                      disabled={deleting}
                      onClick={() => setConfirmDeleteId("")}
                    >
                      {t("cancel")}
                    </button>
                  </div>
                )}

                {deleteErrorId === selected._id && (
                  <p role="alert" className="w-full text-sm text-red-700">
                    {t("deleteFailed")}
                  </p>
                )}
              </>
            )}
            {canChangeStatus && (
              <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {t("status")}
                <select
                  className={button}
                  value={selected.status}
                  disabled={updating || deleting}
                  onChange={(event) =>
                    void changeStatus(selected, event.target.value as Status)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {t(status)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              className={button}
              onClick={() => window.print()}
            >
              {t("print")}
            </button>
          </div>
          {statusError && (
            <p role="alert" className="text-red-700">
              {t("statusFailed")}
            </p>
          )}
          <RequestDetail ticket={selected} />
        </>
      )}

      {!creating && !editing && !deleting && (
        <section className={`${card} space-y-3`}>
          <h3 className="font-semibold">{t("recent")}</h3>
          {loading && <p>{t("loading")}</p>}
          {failed && (
            <div role="alert">
              {t("failed")}{" "}
              <button
                className={button}
                onClick={() => setReload((n) => n + 1)}
              >
                {t("retry")}
              </button>
            </div>
          )}
          {!failed && !loading && !tickets.length && <p>{t("empty")}</p>}
          {tickets.map((ticket) => (
            <button
              key={ticket._id}
              className={`block w-full rounded-lg border-2 bg-white p-3 text-left ${border[ticket.status]}`}
              onClick={() => {
                select(ticket._id);
                setStatusError(false);
                window.scrollTo(0, 0);
              }}
            >
              <strong>{ticketNo(ticket.number)}</strong> · {ticket.subject}
              <span className="mt-1 block text-sm text-slate-600">
                {ticket.dateBS} · {t(ticket.status)}
              </span>
            </button>
          ))}
        </section>
      )}

      {selected && (
        <style jsx global>{`
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          @media print {
            body *:has(#workbook-print) {
              position: static !important;
              height: auto !important;
              overflow: visible !important;
              transform: none !important;
            }
            body
              :is(*:has(#workbook-print))
              > :not(:has(#workbook-print)):not(#workbook-print),
            body > :not(:has(#workbook-print)):not(#workbook-print) {
              display: none !important;
            }
            #workbook-print {
              border: 0;
              padding: 0;
              box-shadow: none;
            }
            #workbook-print tr {
              break-inside: avoid;
            }
          }
        `}</style>
      )}
    </div>
  );
}

export default function WorkbookPage() {
  const { t, i18n } = useWorkbookText();
  const [area, setArea] = useState<Area | null>(null);
  const [role, setRole] = useState("");

  const manager = role === "ADMIN" || role === "DIRECTOR";
  const canChangeStatus = manager || role === "STAFF";
  const [roleError, setRoleError] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("workbook-language");
    if (saved === "ne" || saved === "en") void i18n.changeLanguage(saved);
  }, [i18n]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/auth/me", { signal: controller.signal })
      .then((res) => setRole(res.data.data.role))
      .catch(() => {
        if (!controller.signal.aborted) setRoleError(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <main
      lang={i18n.language}
      className="mx-auto max-w-5xl space-y-5 p-4 text-slate-900 sm:p-8"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("workbook")}</h1>
        <select
          aria-label={i18n.language === "ne" ? "भाषा" : "Language"}
          className={button}
          value={i18n.language}
          onChange={(e) => {
            const lang = e.target.value;
            void i18n.changeLanguage(lang);
            localStorage.setItem("workbook-language", lang);
          }}
        >
          <option value="en">English</option>
          <option value="ne">नेपाली</option>
        </select>
      </header>

      {roleError && <p role="alert">{t("roleFailed")}</p>}

      {area ? (
        <>
          <button className={button} onClick={() => setArea(null)}>
            ← {t("back")}
          </button>
          <AreaPage
            key={area}
            area={area}
            manager={manager}
            canChangeStatus={canChangeStatus}
          />
        </>
      ) : (
        <>
          <p className="text-sm text-slate-600">{t("openArea")}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {areas.map((key) => (
              <button
                key={key}
                className={`${card} text-left font-semibold hover:border-emerald-700`}
                onClick={() => setArea(key)}
              >
                {t(key)} →
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
