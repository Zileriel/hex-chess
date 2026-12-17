const dlg = document.getElementById("dlg");

export function openDialog(markup, onAction) {
  dlg.innerHTML = markup;
  dlg.onchange = null;
  dlg.onclick = (e) => {
    if (e.target === dlg) return dlg.close();
    const b = e.target.closest("[data-a]");
    if (b && onAction) onAction(b.dataset.a, b);
  };
  if (!dlg.open) dlg.showModal();
  return dlg;
}

export function closeDialog() {
  if (dlg.open) dlg.close();
}
