import { raceSupabase } from "./supabase-client.js";

const panel = document.querySelector("#admin-new-year-wishes");
if (panel) {
  const $ = selector => panel.querySelector(selector);
  const body = $("#admin-wishes-body");
  const status = $("#admin-wishes-status");
  const filter = $("#admin-wishes-filter");
  const search = $("#admin-wishes-search");
  const selectAll = $("#admin-wishes-select-all");
  const exportButton = $("#admin-wishes-export");
  const refreshButton = $("#admin-wishes-refresh");
  const approveSelected = $("#admin-wishes-approve-selected");
  const el = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  let authorized = false;
  let rows = [];
  let busy = false;

  const say = (message, error = false) => {
    status.textContent = message;
    status.dataset.error = String(error);
  };
  const setBusy = value => {
    busy = value;
    panel.querySelectorAll("button").forEach(button => { button.disabled = value; });
  };
  const canManage = async () => {
    const { data: userData } = await raceSupabase.auth.getUser();
    if (!userData?.user) return false;
    const { data, error } = await raceSupabase.rpc("has_event_admin_permission", {
      p_permission: "activities.review"
    });
    return !error && data === true;
  };
  const updateStats = () => {
    const pending = rows.filter(item => item.status === "pending").length;
    const approved = rows.filter(item => item.status === "approved").length;
    const rejected = rows.filter(item => item.status === "rejected").length;
    $("#admin-wishes-total").textContent = String(rows.length);
    $("#admin-wishes-pending").textContent = String(pending);
    $("#admin-wishes-approved").textContent = String(approved);
    $("#admin-wishes-rejected").textContent = String(rejected);
    approveSelected.textContent = "Odobri odabrane (" + body.querySelectorAll(".admin-wish-select:checked").length + ")";
    approveSelected.disabled = busy || !body.querySelector(".admin-wish-select:checked");
  };
  const visibleRows = () => {
    const term = search.value.trim().toLocaleLowerCase("bs");
    return rows.filter(item => {
      const matchesStatus = filter.value === "all" || item.status === filter.value;
      const matchesSearch = !term ||
        String(item.participant_code || "").toLocaleLowerCase("bs").includes(term) ||
        String(item.wish_text || "").toLocaleLowerCase("bs").includes(term);
      return matchesStatus && matchesSearch;
    });
  };
  const csvCell = value => {
    const raw = String(value ?? "");
    const safe = /^[\\s]*[=+\\-@]/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const exportCsv = () => {
    if (!rows.length) {
      say("Nema želja za CSV izvoz.", true);
      return;
    }
    const values = [
      ["Učesnik", "Datum objave", "Status", "Želja"],
      ...rows.map(item => [
        item.participant_code,
        item.created_at ? new Date(item.created_at).toLocaleString("bs-BA") : "",
        ({ pending: "Na čekanju", approved: "Odobrena", rejected: "Odbijena" })[item.status] || item.status,
        item.wish_text
      ])
    ];
    const csv = "\\uFEFF" + values.map(row => row.map(csvCell).join(",")).join("\\r\\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = el("a");
    link.href = url;
    link.download = "administracija-zid-zelja.csv";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    say("CSV je izvezen: " + rows.length + " želja.");
  };
  const audit = async (action, item, summary) => {
    await raceSupabase.rpc("admin_write_audit_log", {
      p_action: action,
      p_entity_type: "new_year_wish",
      p_entity_id: item.id,
      p_summary: summary,
      p_metadata: { participant_id: item.participant_id }
    });
  };
  async function moderate(item, next) {
    if (busy || !await canManage()) {
      say("Sesija administratora nije aktivna ili nema ovlasti.", true);
      return;
    }
    setBusy(true);
    try {
      const { data: userData } = await raceSupabase.auth.getUser();
      const { error } = await raceSupabase.from("new_year_wishes").update({
        status: next,
        reviewed_at: new Date().toISOString(),
        reviewed_by: userData.user.id
      }).eq("id", item.id);
      if (error) throw error;
      await audit("new_year_wish_" + next, item,
        next === "approved" ? "Odobrena novogodišnja želja" : "Odbijena novogodišnja želja");
      say(next === "approved" ? "Želja je objavljena." : "Želja je odbijena.");
      await load();
    } catch (error) {
      say("Promjena nije sačuvana: " + error.message, true);
    } finally {
      setBusy(false);
      updateStats();
    }
  }
  async function bulkApprove() {
    const ids = [...body.querySelectorAll(".admin-wish-select:checked")].map(input => input.value);
    const selected = rows.filter(item => ids.includes(item.id) && item.status === "pending");
    if (!selected.length || busy) return;
    if (!confirm("Odobriti " + selected.length + " odabranih želja i objaviti ih na javnom zidu?")) return;
    if (!await canManage()) {
      say("Sesija administratora nije aktivna ili nema ovlasti.", true);
      return;
    }
    setBusy(true);
    try {
      const { data: userData } = await raceSupabase.auth.getUser();
      const { error } = await raceSupabase.from("new_year_wishes").update({
        status: "approved",
        reviewed_at: new Date().toISOString(),
        reviewed_by: userData.user.id
      }).in("id", selected.map(item => item.id)).eq("status", "pending");
      if (error) throw error;
      await Promise.all(selected.map(item => audit(
        "new_year_wish_approved", item, "Odobrena novogodišnja želja putem grupne moderacije"
      )));
      say("Objavljeno je " + selected.length + " želja.");
      await load();
    } catch (error) {
      say("Grupno odobravanje nije uspjelo: " + error.message, true);
    } finally {
      setBusy(false);
      updateStats();
    }
  }
  function render() {
    body.replaceChildren();
    const visible = visibleRows();
    if (!visible.length) {
      const tr = el("tr");
      const td = el("td", "empty-cell", "Nema želja za odabrani filter ili pretragu.");
      td.colSpan = 5;
      tr.append(td);
      body.append(tr);
    }
    for (const item of visible) {
      const tr = el("tr");
      const selectCell = el("td", "admin-wish-check-cell");
      const checkbox = el("input", "admin-wish-select");
      checkbox.type = "checkbox";
      checkbox.value = item.id;
      checkbox.disabled = item.status !== "pending" || busy;
      checkbox.setAttribute("aria-label", "Odaberi želju učesnika " + item.participant_code);
      checkbox.addEventListener("change", updateStats);
      selectCell.append(checkbox);
      const identity = el("td");
      identity.append(
        el("strong", "", item.participant_code),
        el("small", "", new Date(item.created_at).toLocaleString("bs-BA"))
      );
      const statusLabel = ({ pending: "Na čekanju", approved: "Odobrena", rejected: "Odbijena" })[item.status] || item.status;
      tr.append(selectCell, identity, el("td", "wish-admin-copy", item.wish_text), el("td", "wish-admin-status wish-admin-status-" + item.status, statusLabel));
      const actions = el("td", "row-actions");
      if (item.status !== "approved") {
        const approve = el("button", "button button-primary", "Odobri");
        approve.type = "button";
        approve.addEventListener("click", () => moderate(item, "approved"));
        actions.append(approve);
      }
      if (item.status !== "rejected") {
        const reject = el("button", "button button-quiet", "Odbij");
        reject.type = "button";
        reject.addEventListener("click", () => moderate(item, "rejected"));
        actions.append(reject);
      }
      const remove = el("button", "button button-danger", "Obriši");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (busy || !confirm("Trajno obrisati ovu želju?")) return;
        if (!await canManage()) {
          say("Sesija administratora nije aktivna ili nema ovlasti.", true);
          return;
        }
        setBusy(true);
        try {
          const { error } = await raceSupabase.from("new_year_wishes").delete().eq("id", item.id);
          if (error) throw error;
          await audit("new_year_wish_deleted", item, "Obrisana novogodišnja želja");
          say("Želja je obrisana.");
          await load();
        } catch (error) {
          say("Brisanje nije uspjelo: " + error.message, true);
        } finally {
          setBusy(false);
          updateStats();
        }
      });
      actions.append(remove);
      tr.append(actions);
      body.append(tr);
    }
    selectAll.checked = visible.length > 0 &&
      visible.filter(item => item.status === "pending").every(item =>
        body.querySelector('.admin-wish-select[value="' + item.id + '"]')?.checked
      );
    selectAll.disabled = !visible.some(item => item.status === "pending") || busy;
    updateStats();
    say("Prikazano " + visible.length + " od " + rows.length + " učitanih želja.");
  }
  async function load() {
    if (!authorized) return;
    const { data, error } = await raceSupabase.from("new_year_wishes")
      .select("id,participant_id,participant_code,wish_text,status,created_at")
      .order("created_at", { ascending: false }).limit(500);
    if (error) {
      say("Želje nisu učitane: " + error.message, true);
      return;
    }
    rows = data || [];
    render();
  }
  async function check() {
    authorized = await canManage();
    panel.hidden = !authorized;
    if (authorized) await load();
  }

  filter.addEventListener("change", render);
  search.addEventListener("input", render);
  selectAll.addEventListener("change", () => {
    body.querySelectorAll(".admin-wish-select:not(:disabled)").forEach(input => {
      input.checked = selectAll.checked;
    });
    updateStats();
  });
  approveSelected.addEventListener("click", bulkApprove);
  exportButton.addEventListener("click", exportCsv);
  refreshButton.addEventListener("click", async () => {
    if (busy || !await canManage()) return say("Nema aktivne administratorske ovlasti.", true);
    setBusy(true);
    try { await load(); say("Lista želja je osvježena."); }
    catch (error) { say(error.message, true); }
    finally { setBusy(false); updateStats(); }
  });
  check().catch(error => { panel.hidden = true; say(error.message, true); });
  raceSupabase.auth.onAuthStateChange(() => setTimeout(() => {
    check().catch(() => { authorized = false; panel.hidden = true; });
  }, 0));
}
