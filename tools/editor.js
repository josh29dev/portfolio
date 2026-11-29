const form = document.querySelector("#note");
const body = document.querySelector("#body");
const preview = document.querySelector("#preview");
const status = document.querySelector("#status");
const publish = document.querySelector("#publish");
const published = document.querySelector("#published");
const load = document.querySelector("#load");
const remove = document.querySelector("#remove");
const newNote = document.querySelector("#new");
let baseline = "";
const draftKey = `portfolio-note-draft:${document.body.dataset.editorUser}`;
let timer;
let revision = 0;

try {
  const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
  for (const [name, value] of Object.entries(draft)) {
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      field.value = value;
    }
  }
} catch {
  status.textContent = "Browser draft storage is unavailable.";
}

async function request(action, data) {
  const response = await fetch(`/editor/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("Your editor session has ended. Reload to sign in again. Your draft is saved locally.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}

function editorState() {
  return Object.fromEntries(new FormData(form));
}

function syncMode() {
  const { existing, mode } = editorState();
  form.elements.namedItem("slug").readOnly = Boolean(existing);
  publish.textContent = existing ? "Save changes" : "Publish to local site";
  document.querySelector("#body-label").textContent = mode === "html" ? "HTML source" : "Markdown";
  document.querySelector(".toolbar").hidden = mode === "html";
}

async function refreshNotes(selected = "") {
  const { notes } = await request("list", {});
  published.replaceChildren(new Option("Choose a note", ""));
  for (const note of notes) published.add(new Option(note.title, note.slug));
  published.value = selected;
  updateActions();
}

function updateActions() {
  load.disabled = !published.value;
  remove.disabled = !published.value;
}

function canSwitch() {
  const state = editorState();
  const hasText = [state.title, state.topic, state.summary, state.body, state.slug].some(Boolean);
  return !hasText || JSON.stringify(state) === baseline || confirm("Discard unsaved changes?");
}

function showNote(data = {}) {
  form.reset();
  for (const [name, value] of Object.entries(data)) form.elements.namedItem(name).value = value;
  baseline = JSON.stringify(editorState());
  syncMode();
  updatePreview();
}

published.addEventListener("change", updateActions);
newNote.addEventListener("click", () => {
  if (!canSwitch()) return;
  showNote();
  published.value = "";
  updateActions();
  status.textContent = "";
});
load.addEventListener("click", async () => {
  if (!canSwitch()) return;
  const slug = published.value;
  try {
    showNote({ ...await request("load", { slug }), existing: slug });
    status.textContent = "Loaded note for editing.";
    form.elements.namedItem("title").focus();
  } catch (error) {
    status.textContent = error.message;
  }
});
remove.addEventListener("click", async () => {
  const slug = published.value;
  const title = published.selectedOptions[0].textContent;
  if (!confirm(`Remove “${title}” from the local site, homepage, and RSS feed?`)) return;
  remove.disabled = true;
  try {
    await request("remove", { slug });
    if (editorState().existing === slug) showNote();
    await refreshNotes();
    status.textContent = "Note removed locally. Export and deploy to update the live site.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    updateActions();
  }
});

function updatePreview() {
  const data = Object.fromEntries(new FormData(form));
  const current = ++revision;
  clearTimeout(timer);
  try {
    localStorage.setItem(draftKey, JSON.stringify(data));
  } catch {
    status.textContent = "Browser draft storage is unavailable.";
  }
  if (![data.title, data.topic, data.summary, data.body].every(value => value.trim())) {
    preview.textContent = "Add the title, topic, summary, and note to see a preview.";
    return;
  }
  timer = setTimeout(async () => {
    try {
      const result = await request("preview", data);
      if (current === revision) preview.innerHTML = result.html;
    } catch (error) {
      if (current === revision) preview.textContent = error.message;
    }
  }, 250);
}

for (const button of form.querySelectorAll("[data-prefix]")) {
  button.addEventListener("click", () => {
    const { selectionStart: start, selectionEnd: end } = body;
    const selected = body.value.slice(start, end);
    const { prefix, suffix = "" } = button.dataset;
    body.setRangeText(prefix + selected + suffix, start, end);
    body.focus();
    body.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    updatePreview();
  });
}

form.addEventListener("input", event => {
  if (event.target.name) updatePreview();
});
form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  publish.disabled = true;
  status.textContent = "Publishing…";
  try {
    const result = await request("publish", data);
    const slug = result.route.split("/")[2];
    const current = editorState();
    const changedDuringSave = JSON.stringify(current) !== JSON.stringify(data);
    showNote({ ...current, slug, existing: slug });
    if (changedDuringSave) baseline = JSON.stringify({ ...data, slug, existing: slug });
    await refreshNotes(slug);
    status.textContent = `Saved ${result.route} locally. Export and deploy to update the live site.`;
  } catch (error) {
    status.textContent = error.message;
  } finally {
    publish.disabled = false;
  }
});
syncMode();
updatePreview();
refreshNotes(editorState().existing).catch(error => {
  status.textContent = error.message;
});
