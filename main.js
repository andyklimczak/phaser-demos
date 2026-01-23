const demoRoot = document.getElementById("demos");

function renderEmpty(message) {
  demoRoot.innerHTML = `
    <div class="empty">
      <h3>No demos yet</h3>
      <p>${message}</p>
    </div>
  `;
}

function renderDemos(data) {
  if (!data || !Array.isArray(data.demos) || data.demos.length === 0) {
    renderEmpty("Add a demo folder and register it in demos/registry.json.");
    return;
  }

  demoRoot.innerHTML = data.demos
    .map((demo) => {
      const tags = Array.isArray(demo.tags) ? demo.tags.join(" ") : "";
      return `
        <a class="demo-card" href="${demo.path}">
          <div class="demo-card__title">${demo.title}</div>
          <div class="demo-card__desc">${demo.description || ""}</div>
          <div class="demo-card__meta">${tags}</div>
        </a>
      `;
    })
    .join("");
}

fetch("demos/registry.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error("Registry not found");
    }
    return response.json();
  })
  .then(renderDemos)
  .catch(() => {
    renderEmpty("Could not load demos/registry.json yet.");
  });
