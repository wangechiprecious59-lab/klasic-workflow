let shopPin = localStorage.getItem("klasic_pin") || "1234";
let currentUser = null;
let activeOrderId = null;

let departments = JSON.parse(localStorage.getItem("klasic_depts")) || [
  "Front Desk",
  "Designer",
  "Labeling",
  "Admin"
];

let staffDirectory = JSON.parse(localStorage.getItem("klasic_staff")) || [
  { name: "John", dept: "Designer" },
  { name: "Grace", dept: "Labeling" }
];

let orders = JSON.parse(localStorage.getItem("klasic_orders")) || [
  {
    id: "ORD-101",
    customer: "David Kamau (0722000111)",
    item: "1x Grey School Trouser (Custom Length)",
    dueDate: "2026-12-15",
    assignedSummary: "Designer: @John | Labeling: @Grace",
    status: "In Progress (Designer)",
    messages: [
      { sender: "Front Desk", text: "Customer needs slim fit. @John @Grace please note.", time: "10:15 AM" }
    ]
  }
];

let teamMessages = JSON.parse(localStorage.getItem("klasic_team_chat")) || [
  { sender: "Admin", text: "Welcome to Klasic Uniwear Workflow! Tag staff using @Name.", time: "08:00 AM" }
];

let notifications = JSON.parse(localStorage.getItem("klasic_notifs")) || [];

function saveAll() {
  localStorage.setItem("klasic_pin", shopPin);
  localStorage.setItem("klasic_depts", JSON.stringify(departments));
  localStorage.setItem("klasic_staff", JSON.stringify(staffDirectory));
  localStorage.setItem("klasic_orders", JSON.stringify(orders));
  localStorage.setItem("klasic_team_chat", JSON.stringify(teamMessages));
  localStorage.setItem("klasic_notifs", JSON.stringify(notifications));
}

function refreshDynamicUI() {
  const loginRoleSelect = document.getElementById("staff-role");
  if (loginRoleSelect) {
    loginRoleSelect.innerHTML = departments
      .map(d => `<option value="${d}">Department: ${d}</option>`)
      .join("");
  }

  const newStaffDept = document.getElementById("new-staff-dept");
  if (newStaffDept) {
    newStaffDept.innerHTML = departments
      .map(d => `<option value="${d}">${d}</option>`)
      .join("");
  }

  const filterSelect = document.getElementById("filter-status");
  if (filterSelect) {
    let options = `<option value="ALL">All Statuses</option><option value="Pending">Pending</option>`;
    departments
      .filter(d => d !== "Front Desk" && d !== "Admin")
      .forEach(d => {
        options += `<option value="In Progress (${d})">In Progress (${d})</option>`;
      });
    options += `<option value="Done">Done</option>`;
    filterSelect.innerHTML = options;
  }

  const assignBox = document.getElementById("dynamic-assignments");
  if (assignBox) {
    const workflowDepts = departments.filter(d => d !== "Front Desk" && d !== "Admin");
    assignBox.innerHTML = workflowDepts.map(dept => {
      const deptStaff = staffDirectory.filter(s => s.dept === dept);
      const staffOptions = deptStaff.map(s => `<option value="@${s.name}">@${s.name}</option>`).join("");
      return `
        <div class="assign-row">
          <small>${dept} Department:</small>
          <select class="dept-assign-select" data-dept="${dept}">
            <option value="">-- Select ${dept} Staff --</option>
            ${staffOptions}
            <option value="Any ${dept} Staff">Any ${dept} Staff</option>
          </select>
        </div>
      `;
    }).join("");
  }

  renderSettingsLists();
}

window.onload = refreshDynamicUI;

function loginStaff() {
  const name = document.getElementById("staff-name").value.trim();
  const role = document.getElementById("staff-role").value;
  const pin = document.getElementById("staff-pin").value.trim();

  if (!name) {
    document.getElementById("login-error").innerText = "Please enter your name.";
    return;
  }
  if (pin !== shopPin) {
    document.getElementById("login-error").innerText = "Incorrect Shop PIN.";
    return;
  }

  currentUser = { name, role };
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-container").classList.remove("hidden");
  document.getElementById("current-user-badge").innerText = `${name} (${role})`;

  refreshDynamicUI();
  renderOrders();
  renderTeamChat();
  renderNotifications();
}

function logoutStaff() {
  currentUser = null;
  document.getElementById("app-container").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
}

function switchTab(tabId, btn) {
  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".tab").forEach(el => el.classList.remove("active"));
  document.getElementById(tabId).classList.remove("hidden");
  btn.classList.add("active");
  refreshDynamicUI();
}

function addDepartment() {
  const input = document.getElementById("new-dept-name");
  const dept = input.value.trim();
  if (!dept) return;
  if (departments.includes(dept)) {
    alert("That department already exists!");
    return;
  }
  departments.push(dept);
  input.value = "";
  saveAll();
  refreshDynamicUI();
  renderOrders();
}

function removeDepartment(dept) {
  if (departments.length <= 1) return;
  departments = departments.filter(d => d !== dept);
  saveAll();
  refreshDynamicUI();
  renderOrders();
}

function addStaffMember() {
  const nameInput = document.getElementById("new-staff-name");
  const deptSelect = document.getElementById("new-staff-dept");
  const name = nameInput.value.trim();
  const dept = deptSelect.value;
  if (!name) return;

  staffDirectory.push({ name, dept });
  nameInput.value = "";
  saveAll();
  refreshDynamicUI();
}

function removeStaffMember(index) {
  staffDirectory.splice(index, 1);
  saveAll();
  refreshDynamicUI();
}

function changeShopPin() {
  const newPin = document.getElementById("update-shop-pin").value.trim();
  if (newPin.length < 4) {
    alert("Please enter at least 4 digits/characters for the PIN.");
    return;
  }
  shopPin = newPin;
  document.getElementById("update-shop-pin").value = "";
  saveAll();
  alert("Shop PIN updated successfully!");
}

function renderSettingsLists() {
  const deptList = document.getElementById("dept-list");
  if (deptList) {
    deptList.innerHTML = departments.map(d => `
      <li>
        <span><strong>${d}</strong></span>
        ${["Front Desk", "Admin"].includes(d) ? "<small>Core</small>" : `<button class="delete-btn" onclick="removeDepartment('${d}')">Remove</button>`}
      </li>
    `).join("");
  }

  const staffList = document.getElementById("staff-list");
  if (staffList) {
    staffList.innerHTML = staffDirectory.map((s, idx) => `
      <li>
        <span><strong>@${s.name}</strong> — ${s.dept}</span>
        <button class="delete-btn" onclick="removeStaffMember(${idx})">Remove</button>
      </li>
    `).join("");
  }
}

function createOrder() {
  const customer = document.getElementById("cust-name").value.trim();
  const item = document.getElementById("order-item").value.trim();
  const dueDate = document.getElementById("order-due").value;
  const notes = document.getElementById("order-notes").value.trim();

  if (!customer || !item || !dueDate) {
    alert("Please fill in Customer, Item, and Due Date.");
    return;
  }

  const assignedParts = [];
  document.querySelectorAll(".dept-assign-select").forEach(sel => {
    if (sel.value) {
      assignedParts.push(`${sel.dataset.dept}: ${sel.value}`);
    }
  });

  const assignedSummary = assignedParts.length ? assignedParts.join(" | ") : "Unassigned";

  const newOrder = {
    id: "ORD-" + Math.floor(100 + Math.random() * 900),
    customer,
    item,
    dueDate,
    assignedSummary,
    status: "Pending",
    messages: [
      {
        sender: currentUser.name,
        text: `Order placed! Assigned → ${assignedSummary}. Notes: ${notes || "None"}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]
  };

  orders.unshift(newOrder);

  if (assignedParts.length) {
    addNotification(`New Order ${newOrder.id} (${item}) placed! Notified: ${assignedSummary}`);
  }

  saveAll();
  renderOrders();

  document.getElementById("cust-name").value = "";
  document.getElementById("order-item").value = "";
  document.getElementById("order-notes").value = "";
  switchTab("orders-tab", document.querySelector(".tab"));
}

function renderOrders() {
  const grid = document.getElementById("orders-grid");
  const search = document.getElementById("search-orders").value.toLowerCase();
  const statusFilter = document.getElementById("filter-status").value;

  grid.innerHTML = "";
  const workflowDepts = departments.filter(d => d !== "Front Desk" && d !== "Admin");

  orders
    .filter(o => (statusFilter === "ALL" || o.status === statusFilter))
    .filter(o => o.customer.toLowerCase().includes(search) || o.item.toLowerCase().includes(search))
    .forEach(order => {
      const statusClass = order.status === "Done" ? "status-Done" : (order.status === "Pending" ? "status-Pending" : "");
      const deptButtons = workflowDepts.map(dept =>
        `<button class="btn-stage" onclick="updateStatus('${order.id}', 'In Progress (${dept})')">→ ${dept}</button>`
      ).join("");

      const card = document.createElement("div");
      card.className = `order-card ${statusClass}`;
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between;">
          <strong>${order.id}</strong>
          <span class="status-pill">${order.status}</span>
        </div>
        <h3>${order.item}</h3>
        <p><strong>Customer:</strong> ${order.customer}</p>
        <p><strong>Due Date:</strong> ${order.dueDate}</p>
        <p><strong>Assigned:</strong> ${order.assignedSummary}</p>
        <div class="card-actions">
          ${deptButtons}
          <button class="btn-done" onclick="updateStatus('${order.id}', 'Done')">Done ✔</button>
          <button class="btn-chat" onclick="openOrderModal('${order.id}')">💬 Chat / Edit (${order.messages.length})</button>
        </div>
      `;
      grid.appendChild(card);
    });
}

function updateStatus(orderId, newStatus) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  order.status = newStatus;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  order.messages.push({
    sender: `${currentUser.name} (${currentUser.role})`,
    text: `Updated status to: ${newStatus}`,
    time
  });

  addNotification(`${order.id} (${order.item}) is now: ${newStatus} (Updated by ${currentUser.name})`);
  saveAll();
  renderOrders();
}

function openOrderModal(orderId) {
  activeOrderId = orderId;
  const order = orders.find(o => o.id === orderId);
  document.getElementById("modal-title").innerText = `${order.id} — ${order.customer}`;
  document.getElementById("edit-item").value = order.item;
  document.getElementById("edit-due").value = order.dueDate;
  document.getElementById("edit-assigned").value = order.assignedSummary;

  renderOrderMessages(order);
  document.getElementById("order-modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("order-modal").classList.add("hidden");
  activeOrderId = null;
}

function saveOrderEdits() {
  const order = orders.find(o => o.id === activeOrderId);
  if (!order) return;

  order.item = document.getElementById("edit-item").value.trim();
  order.dueDate = document.getElementById("edit-due").value;
  order.assignedSummary = document.getElementById("edit-assigned").value.trim();

  saveAll();
  renderOrders();
  alert("Order details updated!");
}

function renderOrderMessages(order) {
  const box = document.getElementById("order-chat-messages");
  box.innerHTML = "";
  order.messages.forEach(m => {
    box.innerHTML += `<div class="msg-bubble"><div class="msg-meta"><strong>${m.sender}</strong> • ${m.time}</div><div>${m.text}</div></div>`;
  });
  box.scrollTop = box.scrollHeight;
}

function sendOrderMessage() {
  const input = document.getElementById("order-chat-input");
  const text = input.value.trim();
  if (!text || !activeOrderId) return;

  const order = orders.find(o => o.id === activeOrderId);
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  order.messages.push({ sender: currentUser.name, text, time });

  if (text.includes("@")) {
    addNotification(`${currentUser.name} mentioned someone on ${order.id}: "${text}"`);
  }

  input.value = "";
  saveAll();
  renderOrderMessages(order);
  renderOrders();
}

function renderTeamChat() {
  const box = document.getElementById("team-messages");
  box.innerHTML = "";
  teamMessages.forEach(m => {
    box.innerHTML += `<div class="msg-bubble"><div class="msg-meta"><strong>${m.sender}</strong> • ${m.time}</div><div>${m.text}</div></div>`;
  });
  box.scrollTop = box.scrollHeight;
}

function sendTeamMessage() {
  const input = document.getElementById("team-chat-input");
  const text = input.value.trim();
  if (!text) return;

  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  teamMessages.push({ sender: `${currentUser.name} (${currentUser.role})`, text, time });

  if (text.includes("@")) {
    addNotification(`Team Chat mention from ${currentUser.name}: "${text}"`);
  }

  input.value = "";
  saveAll();
  renderTeamChat();
}

function addNotification(text) {
  notifications.unshift({ text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  saveAll();
  renderNotifications();
}

function renderNotifications() {
  document.getElementById("notif-count").innerText = notifications.length;
  const list = document.getElementById("notif-list");
  list.innerHTML = notifications.length
    ? notifications.map(n => `<li><strong>${n.time}:</strong> ${n.text}</li>`).join("")
    : "<li>No new alerts</li>";
}

function toggleNotifications() {
  document.getElementById("notif-panel").classList.toggle("hidden");
}

function clearNotifications() {
  notifications = [];
  saveAll();
  renderNotifications();
}
