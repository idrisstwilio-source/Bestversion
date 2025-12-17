import { Button } from "@/components/ui/button";
import MainLayout from "@/components/layout/MainLayout";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { getApiUrl } from "@/lib/api";

type Draft = {
  id: string;
  prenom: string;
  nom: string;
  password: string;
  dob: string;
  cin?: string;
  phone?: string;
  address?: string;
  cellule_nom?: string;
  role_cellule_nom?: string;
  patrouille_nom?: string;
  role_patrouille_nom?: string;
  est_patrouille_sup?: boolean;
};

function generateRandomNumber() {
  return Math.floor(Math.random() * 9999) + 1;
}

function generateId(prefix?: string) {
  const prefixes = ["Z", "A", "B", "C", "D", "E", "F", "G", "H", "X"];
  let chosen = "";
  if (prefix && typeof prefix === "string" && /^[A-Z]$/i.test(prefix)) {
    chosen = prefix.toUpperCase();
  } else {
    chosen = prefixes[Math.floor(Math.random() * prefixes.length)];
  }
  return `${chosen}${String(generateRandomNumber()).padStart(4, "0")}`;
}

export default function Register() {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(() => {
    let id = generateId();
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const cat = params.get("category");
        if (cat && /^[A-Z]$/i.test(cat)) {
          id = generateId(cat.toUpperCase().slice(0, 1));
        }
      }
    } catch (e) {}
    return {
      id,
      prenom: "",
      nom: "",
      password: "",
      dob: "",
      cin: "",
      cellule_nom: "",
      role_cellule_nom: "",
      patrouille_nom: "",
      role_patrouille_nom: "",
      est_patrouille_sup: false,
    };
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const update = (patch: Partial<Draft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const maxStep = 4; // four steps: generale, personnelle, shm, tuteur

  function isValidDobRange(dob?: string, minYear?: number, maxYear?: number) {
    if (!dob) return false;
    const parts = dob.split("-");
    if (parts.length !== 3) return false;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day))
      return false;
    const now = new Date();
    const currentYear = now.getFullYear();
    const minY = typeof minYear === "number" ? minYear : 1900;
    const maxY = typeof maxYear === "number" ? maxYear : currentYear;
    if (year < minY || year > maxY) {
      console.debug("DOB out of range", { year, min: minY, max: maxY });
      return false;
    }
    const d = new Date(year, month - 1, day);
    return (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    );
  }

  function next() {
    // visible validation: show messages in UI
    setError(null);
    if (step === 1) {
      const missing = [] as string[];
      if (!draft.prenom) missing.push("Prénom");
      if (!draft.nom) missing.push("Nom");
      if (!draft.password) missing.push("Mot de passe");
      if (missing.length) {
        setError(`Champ(s) obligatoires manquant(s) : ${missing.join(", ")}`);
        return;
      }
    }
    if (step === 2) {
      const now = new Date();
      const currentYear = now.getFullYear();
      // Require birth year > 1940 and < current year
      const minYear = 1941;
      const maxYear = currentYear - 1;
      if (!isValidDobRange(draft.dob, minYear, maxYear)) {
        setError(`${t("dob_invalid")} (${minYear} - ${maxYear})`);
        return;
      }
    }
    setError(null);
    setStep((s) => Math.min(maxStep, s + 1));
  }

  function prev() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  async function finish() {
    // visible validation for required fields (all required except patrouille_sup)
    setError(null);
    const missingBasics = [] as string[];
    if (!draft.id) missingBasics.push("ID");
    if (!draft.prenom) missingBasics.push("Prénom");
    if (!draft.nom) missingBasics.push("Nom");
    if (!draft.password) missingBasics.push("Mot de passe");
    if (!draft.cin && !((draft as any).tutor && (draft as any).tutor.cin))
      missingBasics.push("CIN");
    if (missingBasics.length) {
      setError(`Informations incomplètes: ${missingBasics.join(", ")}`);
      return;
    }
    const now = new Date();
    const currentYear = now.getFullYear();
    const minYear = 1941;
    const maxYear = currentYear - 1;
    if (!isValidDobRange(draft.dob, minYear, maxYear)) {
      setError(`${t("dob_invalid")} (${minYear} - ${maxYear})`);
      return;
    }
    const missingContact = [] as string[];
    if (!draft.phone) missingContact.push("Téléphone");
    if (!draft.address) missingContact.push("Adresse");
    if (missingContact.length) {
      setError(`Veuillez renseigner : ${missingContact.join(", ")}`);
      return;
    }

    try {
      const payload: Record<string, any> = {
        id: draft.id,
        prenom: draft.prenom,
        nom: draft.nom,
        password: draft.password,
        dob: draft.dob || null,
        cin: (draft as any).cin || null,
        phone: draft.phone || null,
        address: draft.address || null,
        cellule_nom: draft.cellule_nom || null,
        role_cellule_nom: draft.role_cellule_nom || null,
        patrouille_nom: draft.patrouille_nom || null,
        role_patrouille_nom: draft.role_patrouille_nom || null,
        est_patrouille_sup: draft.est_patrouille_sup || false,
      };

      // include tutor information if provided
      if ((draft as any).tutor && typeof (draft as any).tutor === "object") {
        payload.tutor = (draft as any).tutor;
      }

      setLoading(true);
      let resp: Response | null = null;
      try {
        const url = getApiUrl("/api/register");
        console.log("Registering user at:", url);
        resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (err: any) {
        console.error("Network error while calling /api/register", err);
        setError(
          "Erreur réseau : impossible de joindre le serveur. Vérifiez votre connexion ou réessayez plus tard.",
        );
        setLoading(false);
        return;
      }

      // safe response reader: handle cases where body may already be read
      async function readResp(r: Response) {
        try {
          const txt = await r.text();
          let parsed: any = null;
          try {
            parsed = JSON.parse(txt);
          } catch (e) {
            parsed = null;
          }
          return { txt, parsed };
        } catch (err: any) {
          // try clone (may work if original stream was read elsewhere)
          try {
            const txt = await r.clone().text();
            let parsed: any = null;
            try {
              parsed = JSON.parse(txt);
            } catch (e) {
              parsed = null;
            }
            return { txt, parsed };
          } catch (inner) {
            return { txt: null, parsed: null };
          }
        }
      }

      const { txt, parsed } = await readResp(resp);

      if (!resp.ok) {
        const msg =
          (parsed && (parsed.detail || parsed.error)) ||
          txt ||
          `HTTP ${resp.status}`;
        console.error("Register failed:", msg);
        setError(`Erreur serveur: ${msg}`);
        setLoading(false);
        return;
      }

      // Redirect to ephemeral success page showing the generated id
      window.location.href = `/compte-cree?id=${encodeURIComponent(draft.id)}`;
    } catch (err: any) {
      setError(err?.message || "Erreur réseau");
    }
  }

  return (
    <MainLayout>
      <section className="mx-auto max-w-xl">
        <div className="rounded-2xl bg-white/70 shadow-sm ring-1 ring-black/5 p-6 md:p-8">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
                {t("create_account")}
              </h1>
              <p className="text-slate-600 mt-1">
                {t("step_of", { step, total: maxStep })}
              </p>
            </div>
          </div>

          {error && <div className="mb-4 text-sm text-red-600">{error}</div>}

          {step === 1 && (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium text-slate-700">
                  {t("first_name_bilingual")}
                </label>
                <input
                  value={draft.prenom}
                  onChange={(e) => update({ prenom: e.target.value })}
                  className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium text-slate-700">
                  {t("last_name_bilingual")}
                </label>
                <input
                  value={draft.nom}
                  onChange={(e) => update({ nom: e.target.value })}
                  className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                />
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium text-slate-700">
                  {t("password_label")}
                </label>
                <input
                  value={draft.password}
                  type="password"
                  onChange={(e) => update({ password: e.target.value })}
                  className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 className="font-semibold text-lg mb-3">
                {t("personal_data_title")}
              </h3>
              <div className="grid gap-3">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    placeholder={t("day_placeholder")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        dob: `${draft.dob.split("-")[0] || ""}-${draft.dob.split("-")[1] || ""}-${String(e.target.value).padStart(2, "0")}`,
                      })
                    }
                  />
                  <select
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        dob: `${draft.dob.split("-")[0] || ""}-${String(e.target.value).padStart(2, "0")}-${draft.dob.split("-")[2] || ""}`,
                      })
                    }
                  >
                    <option value="">{t("month_label")}</option>
                    <option value="01">{t("january")}</option>
                    <option value="02">{t("february")}</option>
                    <option value="03">{t("march")}</option>
                    <option value="04">{t("april")}</option>
                    <option value="05">{t("may")}</option>
                    <option value="06">{t("june")}</option>
                    <option value="07">{t("july")}</option>
                    <option value="08">{t("august")}</option>
                    <option value="09">{t("september")}</option>
                    <option value="10">{t("october")}</option>
                    <option value="11">{t("november")}</option>
                    <option value="12">{t("december")}</option>
                  </select>
                  <input
                    type="number"
                    placeholder={t("year_placeholder")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        dob: `${String(e.target.value)}-${draft.dob.split("-")[1] || ""}-${draft.dob.split("-")[2] || ""}`,
                      })
                    }
                  />
                </div>
                <input
                  placeholder={t("phone_label")}
                  inputMode="tel"
                  type="tel"
                  className="h-11 rounded-md border border-slate-200 bg-white px-3"
                  onChange={(e) => update({ phone: e.target.value })}
                />
                <input
                  placeholder={t("address_label")}
                  className="h-11 rounded-md border border-slate-200 bg-white px-3"
                  onChange={(e) => update({ address: e.target.value })}
                />
                <input
                  placeholder={t("cin")}
                  className="h-11 rounded-md border border-slate-200 bg-white px-3"
                  onChange={(e) => update({ cin: e.target.value })}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 className="font-semibold text-lg mb-3">
                {t("shm_data_step")}
              </h3>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("cellule_label")}
                  </label>
                  <input
                    placeholder={t("cellule_label")}
                    value={draft.cellule_nom || ""}
                    onChange={(e) => update({ cellule_nom: e.target.value })}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("role_cellule_label")}
                  </label>
                  <input
                    placeholder={t("role_cellule_label")}
                    value={draft.role_cellule_nom || ""}
                    onChange={(e) =>
                      update({ role_cellule_nom: e.target.value })
                    }
                    className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("patrouille_label")}
                  </label>
                  <input
                    placeholder={t("patrouille_label")}
                    value={draft.patrouille_nom || ""}
                    onChange={(e) => update({ patrouille_nom: e.target.value })}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("role_patrouille_label")}
                  </label>
                  <input
                    placeholder={t("role_patrouille_label")}
                    value={draft.role_patrouille_nom || ""}
                    onChange={(e) =>
                      update({ role_patrouille_nom: e.target.value })
                    }
                    className="h-11 rounded-md border border-slate-200 bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="patrouille_sup"
                    type="checkbox"
                    checked={draft.est_patrouille_sup || false}
                    onChange={(e) =>
                      update({ est_patrouille_sup: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-200"
                  />
                  <label
                    htmlFor="patrouille_sup"
                    className="text-sm font-medium text-slate-700"
                  >
                    {t("patrouille_sup_label")}
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h3 className="font-semibold text-lg mb-3">
                {t("tutor_data_title")}
              </h3>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("tutor_first_name_bilingual")}
                  </label>
                  <input
                    placeholder={t("tutor_first_name")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        tutor: {
                          ...(draft as any).tutor,
                          prenom: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {t("tutor_last_name_bilingual")}
                  </label>
                  <input
                    placeholder={t("tutor_last_name")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        tutor: { ...(draft as any).tutor, nom: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder={t("tutor_cin")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        tutor: { ...(draft as any).tutor, cin: e.target.value },
                      })
                    }
                  />
                  <input
                    placeholder={t("phone_tutor_label")}
                    className="h-11 rounded-md border border-slate-200 bg-white px-3"
                    onChange={(e) =>
                      update({
                        tutor: {
                          ...(draft as any).tutor,
                          phone: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <select
                  className="h-11 rounded-md border border-slate-200 bg-white px-3"
                  onChange={(e) =>
                    update({
                      tutor: { ...(draft as any).tutor, type: e.target.value },
                    })
                  }
                >
                  <option value="">{t("tutor_type_label")}</option>
                  <option value="parent">{t("tutor_type_parent")}</option>
                  <option value="tuteur">{t("tutor_type_guardian")}</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-4">
            <a
              href="/se-connecter"
              className="text-slate-600 hover:text-slate-900"
            >
              {t("already_have_account")}
            </a>
            <div className="flex items-center gap-3">
              {step > 1 && (
                <Button variant="outline" onClick={prev} disabled={loading}>
                  {t("previous_button")}
                </Button>
              )}
              {step < maxStep && (
                <Button
                  onClick={next}
                  className="bg-violet-600 hover:bg-violet-700"
                  disabled={loading}
                >
                  {t("next_button")}
                </Button>
              )}
              {step === maxStep && (
                <Button
                  onClick={finish}
                  className="bg-violet-600 hover:bg-violet-700"
                  disabled={loading}
                >
                  {loading ? t("registering") : t("create_account_button")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
