const storageKey = "simple-life-app-v1";

const demoState = {
  income: 3200,
  bills: [
    { id: makeId(), name: "Aluguel", amount: 1200, due: todayWithDay(5), paid: false },
    { id: makeId(), name: "Internet", amount: 99.9, due: todayWithDay(12), paid: true },
    { id: makeId(), name: "Energia", amount: 180, due: todayWithDay(18), paid: false }
  ],
  purchases: [
    { id: makeId(), name: "Notebook melhor", amount: 2800, priority: "alta", bought: false },
    { id: makeId(), name: "Curso profissional", amount: 397, priority: "media", bought: false }
  ],
  tasks: [
    { id: makeId(), name: "Separar documentos importantes", done: false },
    { id: makeId(), name: "Revisar metas da semana", done: false }
  ]
};

let state = loadState();

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit"
});

const selectors = {
  incomeInput: document.querySelector("#incomeInput"),
  openBillsTotal: document.querySelector("#openBillsTotal"),
  plannedPurchasesTotal: document.querySelector("#plannedPurchasesTotal"),
  projectedBalance: document.querySelector("#projectedBalance"),
  moneyPie: document.querySelector("#moneyPie"),
  moneyPieLabel: document.querySelector("#moneyPieLabel"),
  moneyLegend: document.querySelector("#moneyLegend"),
  billsPie: document.querySelector("#billsPie"),
  billsPieLabel: document.querySelector("#billsPieLabel"),
  billsLegend: document.querySelector("#billsLegend"),
  billsList: document.querySelector("#billsList"),
  purchasesList: document.querySelector("#purchasesList"),
  tasksList: document.querySelector("#tasksList"),
  billForm: document.querySelector("#billForm"),
  purchaseForm: document.querySelector("#purchaseForm"),
  taskForm: document.querySelector("#taskForm"),
  resetDemoButton: document.querySelector("#resetDemoButton")
};

document.querySelectorAll(".tab-button").forEach((button) => {
  button.addEventListener("click", () => setActiveTab(button.dataset.tab));
});

selectors.incomeInput.addEventListener("input", (event) => {
  state.income = toNumber(event.target.value);
  saveAndRender();
});

selectors.billForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  state.bills.push({
    id: makeId(),
    name: cleanText(data.get("name")),
    amount: toNumber(data.get("amount")),
    due: data.get("due"),
    paid: false
  });
  event.currentTarget.reset();
  saveAndRender();
});

selectors.purchaseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  state.purchases.push({
    id: makeId(),
    name: cleanText(data.get("name")),
    amount: toNumber(data.get("amount")),
    priority: data.get("priority"),
    bought: false
  });
  event.currentTarget.reset();
  saveAndRender();
});

selectors.taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  state.tasks.push({
    id: makeId(),
    name: cleanText(data.get("name")),
    done: false
  });
  event.currentTarget.reset();
  saveAndRender();
});

selectors.resetDemoButton.addEventListener("click", () => {
  state = freshDemoState();
  saveAndRender();
});

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) {
    return freshDemoState();
  }

  try {
    return { ...freshDemoState(), ...JSON.parse(saved) };
  } catch {
    return freshDemoState();
  }
}

function freshDemoState() {
  const copy = JSON.parse(JSON.stringify(demoState));
  copy.bills = copy.bills.map((bill) => ({ ...bill, id: makeId() }));
  copy.purchases = copy.purchases.map((purchase) => ({ ...purchase, id: makeId() }));
  copy.tasks = copy.tasks.map((task) => ({ ...task, id: makeId() }));
  return copy;
}

function saveAndRender() {
  localStorage.setItem(storageKey, JSON.stringify(state));
  render();
}

function render() {
  selectors.incomeInput.value = state.income || "";

  const openBills = state.bills.filter((bill) => !bill.paid);
  const plannedPurchases = state.purchases.filter((purchase) => !purchase.bought);
  const openBillsTotal = sum(openBills);
  const plannedPurchasesTotal = sum(plannedPurchases);
  const projectedBalance = toNumber(state.income) - openBillsTotal - plannedPurchasesTotal;

  selectors.openBillsTotal.textContent = money.format(openBillsTotal);
  selectors.plannedPurchasesTotal.textContent = money.format(plannedPurchasesTotal);
  selectors.projectedBalance.textContent = money.format(projectedBalance);

  renderCharts({ openBillsTotal, plannedPurchasesTotal, projectedBalance });
  renderBills();
  renderPurchases();
  renderTasks();
}

function renderCharts({ openBillsTotal, plannedPurchasesTotal, projectedBalance }) {
  const balanceValue = Math.max(projectedBalance, 0);
  const shortageValue = Math.max(projectedBalance * -1, 0);
  const moneySlices = [
    { label: "Contas", value: openBillsTotal, color: "#6aa6d6" },
    { label: "Compras", value: plannedPurchasesTotal, color: "#d6a45e" },
    projectedBalance >= 0
      ? { label: "Sobra", value: balanceValue, color: "#5bbd91" }
      : { label: "Falta", value: shortageValue, color: "#db6a6a" }
  ];

  const paidBills = state.bills.filter((bill) => bill.paid).length;
  const openBills = state.bills.length - paidBills;
  const billsSlices = [
    { label: "Pagas", value: paidBills, display: formatCount(paidBills, "conta"), color: "#5bbd91" },
    { label: "Abertas", value: openBills, display: formatCount(openBills, "conta"), color: "#db6a6a" }
  ];

  paintPie({
    pie: selectors.moneyPie,
    label: selectors.moneyPieLabel,
    legend: selectors.moneyLegend,
    slices: moneySlices,
    labelText: `${Math.round((openBillsTotal / Math.max(openBillsTotal + plannedPurchasesTotal + balanceValue + shortageValue, 1)) * 100)}%`,
    ariaPrefix: "Destino do dinheiro"
  });

  paintPie({
    pie: selectors.billsPie,
    label: selectors.billsPieLabel,
    legend: selectors.billsLegend,
    slices: billsSlices,
    labelText: `${paidBills}/${state.bills.length || 0}`,
    ariaPrefix: "Status das contas"
  });
}

function paintPie({ pie, label, legend, slices, labelText, ariaPrefix }) {
  const visibleSlices = slices.filter((slice) => slice.value > 0);
  const total = visibleSlices.reduce((sumTotal, slice) => sumTotal + slice.value, 0);

  if (!total) {
    pie.style.background = "conic-gradient(var(--line) 0 100%)";
    pie.setAttribute("aria-label", `${ariaPrefix}: sem dados`);
    label.textContent = "0%";
    legend.innerHTML = "";
    legend.append(emptyState("Sem dados", "Adicione valores para montar o grafico."));
    return;
  }

  let progress = 0;
  const gradient = visibleSlices.map((slice) => {
    const start = progress;
    const size = (slice.value / total) * 100;
    progress += size;
    return `${slice.color} ${start}% ${progress}%`;
  });

  pie.style.background = `conic-gradient(${gradient.join(", ")})`;
  pie.setAttribute("aria-label", `${ariaPrefix}: ${visibleSlices.map((slice) => `${slice.label} ${slice.display || money.format(slice.value)}`).join(", ")}`);
  label.textContent = labelText;
  legend.innerHTML = "";

  visibleSlices.forEach((slice) => {
    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `<span class="legend-swatch"></span><strong></strong><span class="legend-value"></span>`;
    item.querySelector(".legend-swatch").style.background = slice.color;
    item.querySelector("strong").textContent = slice.label;
    item.querySelector(".legend-value").textContent = slice.display || money.format(slice.value);
    legend.append(item);
  });
}

function formatCount(value, singular) {
  return `${value} ${singular}${value === 1 ? "" : "s"}`;
}

function renderBills() {
  selectors.billsList.innerHTML = "";

  if (!state.bills.length) {
    selectors.billsList.append(emptyState("Nenhuma conta cadastrada", "Adicione apenas o que precisa pagar este mes."));
    return;
  }

  sortByDueDate(state.bills).forEach((bill) => {
    const isOverdue = !bill.paid && new Date(`${bill.due}T00:00:00`) < startOfToday();
    selectors.billsList.append(
      createItem({
        title: bill.name,
        meta: `${money.format(bill.amount)} · vence ${formatDate(bill.due)}`,
        dotClass: bill.paid ? "paid" : isOverdue ? "overdue" : "",
        done: bill.paid,
        doneTitle: bill.paid ? "Marcar como aberta" : "Marcar como paga",
        onToggle: () => updateById("bills", bill.id, { paid: !bill.paid }),
        onDelete: () => deleteById("bills", bill.id)
      })
    );
  });
}

function renderPurchases() {
  selectors.purchasesList.innerHTML = "";

  if (!state.purchases.length) {
    selectors.purchasesList.append(emptyState("Nenhuma compra planejada", "Guarde aqui so o que voce quer comprar depois."));
    return;
  }

  state.purchases.forEach((purchase) => {
    selectors.purchasesList.append(
      createItem({
        title: purchase.name,
        meta: `${money.format(purchase.amount)} · prioridade ${purchase.priority}`,
        dotClass: purchase.bought ? "bought" : priorityClass(purchase.priority),
        done: purchase.bought,
        doneTitle: purchase.bought ? "Voltar para planejada" : "Marcar como comprada",
        onToggle: () => updateById("purchases", purchase.id, { bought: !purchase.bought }),
        onDelete: () => deleteById("purchases", purchase.id)
      })
    );
  });
}

function renderTasks() {
  selectors.tasksList.innerHTML = "";

  if (!state.tasks.length) {
    selectors.tasksList.append(emptyState("Nenhuma prioridade pessoal", "Use para lembrar do essencial, sem transformar em agenda."));
    return;
  }

  state.tasks.forEach((task) => {
    selectors.tasksList.append(
      createItem({
        title: task.name,
        meta: task.done ? "concluida" : "pendente",
        dotClass: task.done ? "done" : "",
        done: task.done,
        doneTitle: task.done ? "Marcar como pendente" : "Marcar como concluida",
        onToggle: () => updateById("tasks", task.id, { done: !task.done }),
        onDelete: () => deleteById("tasks", task.id)
      })
    );
  });
}

function createItem({ title, meta, dotClass, done, doneTitle, onToggle, onDelete }) {
  const item = document.createElement("div");
  item.className = "list-item";

  const main = document.createElement("div");
  main.className = "item-main";

  const dot = document.createElement("span");
  dot.className = `status-dot ${dotClass}`.trim();

  const copy = document.createElement("div");
  copy.className = "item-copy";
  copy.innerHTML = `<strong></strong><span></span>`;
  copy.querySelector("strong").textContent = title;
  copy.querySelector("span").textContent = meta;

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const toggle = document.createElement("button");
  toggle.className = `icon-button ${done ? "is-on" : ""}`.trim();
  toggle.type = "button";
  toggle.title = doneTitle;
  toggle.setAttribute("aria-label", doneTitle);
  toggle.textContent = "✓";
  toggle.addEventListener("click", onToggle);

  const remove = document.createElement("button");
  remove.className = "icon-button delete";
  remove.type = "button";
  remove.title = "Excluir";
  remove.setAttribute("aria-label", "Excluir");
  remove.textContent = "×";
  remove.addEventListener("click", onDelete);

  main.append(dot, copy);
  actions.append(toggle, remove);
  item.append(main, actions);
  return item;
}

function emptyState(title, text) {
  const template = document.querySelector("#emptyTemplate").content.cloneNode(true);
  template.querySelector("strong").textContent = title;
  template.querySelector("span").textContent = text;
  return template;
}

function setActiveTab(tab) {
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tab);
  });
}

function updateById(collection, id, patch) {
  state[collection] = state[collection].map((item) => (item.id === id ? { ...item, ...patch } : item));
  saveAndRender();
}

function deleteById(collection, id) {
  state[collection] = state[collection].filter((item) => item.id !== id);
  saveAndRender();
}

function sum(items) {
  return items.reduce((total, item) => total + toNumber(item.amount), 0);
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function cleanText(value) {
  return String(value || "").trim();
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function sortByDueDate(bills) {
  return [...bills].sort((a, b) => String(a.due).localeCompare(String(b.due)));
}

function priorityClass(priority) {
  return {
    alta: "high",
    media: "medium",
    baixa: "low"
  }[priority] || "medium";
}

function formatDate(date) {
  return dateFormat.format(new Date(`${date}T00:00:00`));
}

function startOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

function todayWithDay(day) {
  const date = new Date();
  date.setDate(day);
  return date.toISOString().slice(0, 10);
}

render();
