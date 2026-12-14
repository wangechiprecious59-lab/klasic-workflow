const firebaseConfig = {
  apiKey: "AIzaSyAwjMGwId37Lx-6Gd_dyagKavQ6VQnPZ24",
  authDomain: "klasic-workflow.firebaseapp.com",
  projectId: "klasic-workflow",
  storageBucket: "klasic-workflow.firebasestorage.app",
  messagingSenderId: "388360695127",
  appId: "1:388360695127:web:8155ee7d5e8c8415772212",
  measurementId: "G-W4BDWTFSCL"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const shopDocRef = db.collection("klasic_shops").doc("main_shop");

let shopPin = "1234";
let adminPin = "admin123";
let currentUser = null;
let activeOrderId = null;

let departments = ["Front Desk", "Designer", "Labeling", "Admin"];
let staffDirectory = [
  { name: "Precious", dept: "Admin" },
  { name: "John", dept: "Designer" },
  { name: "Grace", dept: "Labeling" }
];
let orders = [];
let teamMessages = [];
let notifications = [];

function saveAll() {
  shopDocRef.set({
    shopPin,
    adminPin,
    departments,
    staffDirectory,
    orders,
    teamMessages,
    notifications
  }, { merge: true }).catch(err => console.error("Firebase Sync Error:", err));
}

shopDocRef.onSnapshot((doc) => {
  if (doc.exists) {
    const data = doc.data();
    shopPin = data.shopPin || "1234";
    adminPin = data.adminPin || "admin123";
    departments = data.departments || ["Front Desk", "Designer", "Labeling", "Admin"];
    staffDirectory = data.staffDirectory || [{ name: "Precious", dept: "Admin" }];
    
    if (!staffDirectory.some(s => s.name.toLowerCase() === "precious")) {
      staffDirectory.unshift({ name: "Precious", dept: "Admin" });
    }

    orders = data.orders || [];
    teamMessages = data.teamMessages || [];
    notifications = data.notifications || [];
  } else {
    saveAll();
  }

  refreshDynamicUI();
  if (currentUser) {
    renderOrders();
    renderTeamChat();
    renderNotifications();
    if (activeOrderId) {
      const activeOrder = orders.find(o => o.id === activeOrderId);
      if (activeOrder) renderOrderMessages(activeOrder);
    }
  }
});

function refreshDynamicUI() {
  const loginSelect = document.getElementById("staff-login-select");
  if (loginSelect) {
    const prevVal = loginSelect.value;
    loginSelect.innerHTML = staffDirectory
      .map(s => `<option value="${s.name}|${s.dept}">${s.name} — (${s.dept})</option>`)
      .join("");
    if (prevVal) loginSelect.value = prevVal;
  }

  const newStaffDept = document.getElementById("new-staff-dept");
  if (newStaffDept) {
    newStaffDept.innerHTML = departments
      .map(d => `<option value="${d}">${d}</option>`)
      .join("");
  }

  const filterSelect = document.getElementById("filter-status");
  if (filterSelect) {
    const prevFilter = filterSelect.value;
    let options = `<option value="ALL">All Statuses</option><option value="Pending">Pending</option>`;
    departments
      .filter(d => d !== "Front Desk" && d !== "Admin")
      .forEach(d => {
        options += `<option value="In Progress (${d})">In Progress (${d})</option>`;
      });
    options += `<option value="Done">Done</option>`;
    filterSelect.innerHTML = options;
    if (prevFilter) filterSelect.value = prevFilter;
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
  const selectedVal = document.getElementById("staff-login-select").value;
  const enteredPin = document.getElementById("staff-pin").value.trim();

  if (!selectedVal) {
    document.getElementById("login-error").innerText = "Please select your name.";
    return;
  }

  const [name, role] = selectedVal.split("|");
  const isAdminUser = (name.toLowerCase() === "precious" || role === "Admin");

  if (isAdminUser) {
    if (enteredPin !== adminPin) {
      document.getElementById("login-error").innerText = "Incorrect Admin Password for Precious.";
      return;
    }
  } else {
    if (enteredPin !== shopPin) {
      document.getElementById("login-error").innerText = "Incorrect Staff PIN.";
      return;
    }
  }

  currentUser = { name, role, isAdmin: isAdminUser };
  document.getElementById("login-error").innerText = "";
  document.getElementById("staff-pin").value = "";
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-container").classList.remove("hidden");
  document.getElementById("current-user-badge").innerText = `${name} (${role})`;

  const adminTabBtn = document.getElementById("admin-tab-btn");
  if (adminTabBtn) {
    if (currentUser.isAdmin) {
      adminTabBtn.classList.remove("hidden");
    } else {
      adminTabBtn.classList.add("hidden");
    }
  }

  refreshDynamicUI();
  renderOrders();
  renderTeamChat();
  renderNotifications();
}

function logoutStaff() {
  currentUser = null;
  document.getElementById("app-container").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
  switchTab("orders-tab", document.querySelector(".tab"));
}

function switchTab(tabId, btn) {
  if (tabId === "settings-tab" && (!currentUser || !currentUser.isAdmin)) {
    alert("Access Denied: Only Precious (Admin) can open Admin Settings.");
    return;
  }
  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".tab").forEach(el => el.classList.remove("active"));
  document.getElementById(tabId).classList.remove("hidden");
  if (btn) btn.classList.add("active");
  refreshDynamicUI();
}

function addDepartment() {
  if (!currentUser || !currentUser.isAdmin) return;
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
}

function removeDepartment(dept) {
  if (!currentUser || !currentUser.isAdmin || departments.length <= 1) return;
  departments = departments.filter(d => d !== dept);
  saveAll();
}

function addStaffMember() {
  if (!currentUser || !currentUser.isAdmin) return;
  const nameInput = document.getElementById("new-staff-name");
  const deptSelect = document.getElementById("new-staff-dept");
  const name = nameInput.value.trim();
  const dept = deptSelect.value;
  if (!name) return;

  staffDirectory.push({ name, dept });
  nameInput.value = "";
  saveAll();
}

function removeStaffMember(index) {
  if (!currentUser || !currentUser.isAdmin) return;
  if (staffDirectory[index].name.toLowerCase() === "precious") {
    alert("Precious is the primary Admin and cannot be removed.");
    return;
  }
  staffDirectory.splice(index, 1);
  saveAll();
}

function changeShopPin() {
  if (!currentUser || !currentUser.isAdmin) return;
  const newPin = document.getElementById("update-shop-pin").value.trim();
  if (newPin.length < 4) {
    alert("Please enter at least 4 characters for the Staff PIN.");
    return;
  }
  shopPin = newPin;
  document.getElementById("update-shop-pin").value = "";
  saveAll();
  alert("Staff PIN updated across all devices!");
}

function changeAdminPin() {
  if (!currentUser || !currentUser.isAdmin) return;
  const newAdminPin = document.getElementById("update-admin-pin").value.trim();
  if (newAdminPin.length < 4) {
    alert("Please enter at least 4 characters for your Admin Password.");
    return;
  }
  adminPin = newAdminPin;
  document.getElementById("update-admin-pin").value = "";
  saveAll();
  alert("Precious Admin Password updated!");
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
        ${s.name.toLowerCase() === "precious" ? "<small>Owner / Admin</small>" : `<button class="delete-btn" onclick="removeStaffMember(${idx})">Remove</button>`}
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
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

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
        text: `Order placed! Assigned -> ${assignedSummary}. Notes: ${notes || "None"}`,
        time: timeStr
      }
    ]
  };

  orders.unshift(newOrder);

  if (assignedParts.length) {
    addNotification(`New Order ${newOrder.id} (${item}) placed! Notified: ${assignedSummary}`);
  }

  saveAll();

  document.getElementById("cust-name").value = "";
  document.getElementById("order-item").value = "";
  document.getElementById("order-notes").value = "";
  switchTab("orders-tab", document.querySelector(".tab"));
}

function renderOrders() {
  const grid = document.getElementById("orders-grid");
  const search = document.getElementById("search-orders").value.toLowerCase();
  const statusFilter = document.getElementById("filter-status").value;
  const mineOnly = document.getElementById("filter-mine") && document.getElementById("filter-mine").checked;

  grid.innerHTML = "";
  const workflowDepts = departments.filter(d => d !== "Front Desk" && d !== "Admin");

  orders
    .filter(o => (statusFilter === "ALL" || o.status === statusFilter))
    .filter(o => !mineOnly || (currentUser && o.assignedSummary.toLowerCase().includes("@" + currentUser.name.toLowerCase())))
    .filter(o => o.customer.toLowerCase().includes(search) || o.item.toLowerCase().includes(search))
    .forEach(order => {
      const statusClass = order.status === "Done" ? "status-Done" : (order.status === "Pending" ? "status-Pending" : "");
      const deptButtons = workflowDepts.map(dept =>
        `<button class="btn-stage" onclick="updateStatus('${order.id}', 'In Progress (${dept})')">-> ${dept}</button>`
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
          <button class="btn-done" onclick="updateStatus('${order.id}', 'Done')">Done</button>
          <button class="btn-chat" onclick="openOrderModal('${order.id}')">Chat / Edit (${order.messages.length})</button>
        </div>
      `;
      grid.appendChild(card);
    });
}

function updateStatus(orderId, newStatus) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  order.status = newStatus;
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  order.messages.push({
    sender: `${currentUser.name} (${currentUser.role})`,
    text: `Updated status to: ${newStatus}`,
    time: timeStr
  });

  addNotification(`${order.id} (${order.item}) is now: ${newStatus} (Updated by ${currentUser.name})`);
  saveAll();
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
  alert("Order details updated across all devices!");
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
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  order.messages.push({ sender: currentUser.name, text, time: timeStr });

  if (text.includes("@")) {
    addNotification(`${currentUser.name} mentioned someone on ${order.id}: "${text}"`);
  }

  input.value = "";
  saveAll();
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

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  teamMessages.push({ sender: `${currentUser.name} (${currentUser.role})`, text, time: timeStr });

  if (text.includes("@")) {
    addNotification(`Team Chat mention from ${currentUser.name}: "${text}"`);
  }

  input.value = "";
  saveAll();
}

function addNotification(text) {
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  notifications.unshift({ text, time: timeStr });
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
}
