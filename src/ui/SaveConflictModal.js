export function createSaveConflictModal({ container = document.body, onResolve } = {}) {
  const backdrop = document.createElement("div");
  backdrop.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.78);display:none;align-items:center;justify-content:center;padding:16px;z-index:99;";
  backdrop.innerHTML = `<div style="background:#141a24;color:#e6edf7;border:1px solid #2b384d;border-radius:12px;max-width:680px;width:100%;padding:16px;font-family:system-ui,sans-serif;">
    <h3 style="margin:0 0 8px;">Konflik Merge Save (Local vs Cloud)</h3>
    <pre data-role="summary" style="background:#0e131b;padding:10px;border-radius:8px;max-height:240px;overflow:auto;font-size:12px;"></pre>
    <label style="display:flex;gap:8px;align-items:center;margin:10px 0;font-size:13px;">
      <input type="checkbox" data-role="confirm" /> Konfirmasi penerapan hasil merge
    </label>
    <div style="display:flex;justify-content:flex-end;gap:8px;">
      <button type="button" data-role="cancel">Batal</button>
      <button type="button" data-role="apply" disabled>Terapkan</button>
    </div>
  </div>`;
  container.appendChild(backdrop);
  const summary = backdrop.querySelector('[data-role="summary"]');
  const confirm = backdrop.querySelector('[data-role="confirm"]');
  const cancel = backdrop.querySelector('[data-role="cancel"]');
  const apply = backdrop.querySelector('[data-role="apply"]');
  let currentEnv = null;

  const close = (action) => {
    backdrop.style.display = "none";
    const env = currentEnv;
    currentEnv = null;
    confirm.checked = false;
    apply.disabled = true;
    onResolve?.({ action, envelope: action === "apply" ? env : null });
  };
  confirm.addEventListener("change", () => { apply.disabled = !confirm.checked; });
  cancel.addEventListener("click", () => close("cancel"));
  apply.addEventListener("click", () => { if (confirm.checked) close("apply"); });

  return {
    open({ mergeResult }) {
      currentEnv = mergeResult?.mergedEnvelope || null;
      summary.textContent = JSON.stringify({ strategy: mergeResult?.strategy, conflicts: mergeResult?.conflicts || [] }, null, 2);
      backdrop.style.display = "flex";
    }
  };
}
