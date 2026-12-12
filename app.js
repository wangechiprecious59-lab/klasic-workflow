const SHOP_PIN = "1234"; // Change this anytime for staff security

let currentUser = null;
let activeOrderId = null;

// Load saved data from browser storage (ready to upgrade to Firebase/Supabase later)
let orders = JSON.parse(localStorage.getItem("klasic_orders")) || [
  {
    id: "ORD-101",
    customer: "David Kamau (0722000111)",
    item: "1x Grey School Trouser (Custom Length)",
    dueDate: "2026-12-15",
    designer: "@John",
    labeler: "@Grace",
    status: "In Progress",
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
  localStorage.setItem("klasic_orders", JSON.stringify(orders));
  localStorage.setItem("klasic_team_chat", JSON.stringify(teamMessages));
  localStorage.setItem("klasic_notifs", JSON.stringify(notifications));
}

// 1. STAFF LOGIN
function loginStaff() {
  const name = document.getElementById("staff-name").value.trim();
  const role = document.getElementById("staff-role").value;
  const pin = document.getElementById("staff-pin").value.trim();

  if (!name) {
    document.getElementById("login-error").innerText = "Please enter your name.";
    return;
  }
  if (pin !== SHOP_PIN) {
    document.getElementById("login-error").innerText = "Incorrect Shop PIN.";
    return;
  }

  currentUser = { name, role };
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-container").classList.remove("hidden");
  document.getElementById("current-user-badge").innerText = `${name} (${role})`;

  renderOrders();
  renderTeamChat();
  renderNotifications();
}

function logoutStaff() {
  currentUser = null;
  document.getElementById("app-container").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
}

// 2. TAB NAVIGATION
function switchTab(tabId, btn) {
  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".tab").forEach(el => el.classList.remove("active"));
  document.getElementById(tabId).classList.remove("hidden");
  btn.classList.add("active");
}

// 3. CREATE NEW ORDER & TRIGGER @MENTIONS
function createOrder() {
  const customer = document.getElementById("cust-name").value.trim();
  const item = document.getElementById("order-item").value.trim();
  const dueDate = document.getElementById("order-due").value;
  const designer = document.getElementById("assign-designer").value.trim();
  const labeler = document.getElementById("assign-labeler").value.trim();
  const notes = document.getElementById("order-notes").value.trim();

  if (!customer || !item || !dueDate) {
    alert("Please fill in Customer, Item, and Due Date.");
    return;
  }

  const newOrder = {
    id: "ORD-" + Math.floor(100 + Math.random() * 900),
    customer,
    item,
    dueDate,
    designer: designer || "Unassigned",
    labeler: labeler || "Unassigned",
    status: "Pending",
    messages: [
      {
        sender: currentUser.name,
        text: `Order placed! Designer: ${designer} | Labeler: ${labeler}. Notes: ${notes}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]
  };

  orders.unshift(newOrder);

  // Notify Designer & Labeler immediately upon placement
  if (designer) addNotification(`New Order ${newOrder.id} (${item}) assigned to Designer ${designer}`);
  if (labeler) addNotification(`Heads up ${labeler}: Order ${newOrder.id} (${item}) placed — labeling needed once designed.`);

  saveAll();
  renderOrders();

  // Reset form & go to board
  document.getElementById("cust-name").value = "";
  document.getElementById("order-item").value = "";
  document.getElementById("order-notes").value = "";
  switchTab("orders-tab", document.querySelector(".tab"));
}

// 4. RENDER ORDERS BOARD
function renderOrders() {
  const grid = document.getElementById("orders-grid");
  const search = document.getElementById("search-orders").value.toLowerCase();
  const statusFilter = document.getElementById("filter-status").value;

  grid.innerHTML = "";

  orders
    .filter(o => (statusFilter === "ALL" || o.status === statusFilter))
    .filter(o => o.customer.toLowerCase().includes(search) || o.item.toLowerCase().includes(search))
    .forEach(order => {
      const statusClass = "status-" + order.status.replace(/\s+/g, "-");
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
        <p><strong>Designer:</strong> ${order.designer} | <strong>Labeling:</strong> ${order.labeler}</p>
        <div class="card-actions">
          <button class="btn-progress" onclick="updateStatus('${order.id}', 'In Progress')">In Progress</button>
          <button class="btn-label" onclick="updateStatus('${order.id}', 'Ready for Labeling')">Design Done → Label</button>
          <button class="btn-done" onclick="updateStatus('${order.id}', 'Done')">Labeling Done ✔</button>
          <button class="btn-chat" onclick="openOrderModal('${order.id}')">💬 Chat / Edit (${order.messages.length})</button>
        </div>
      `;
      grid.appendChild(card);
    });
}

// 5. UPDATE STATUS & NOTIFY NEXT PERSON IN LINE
function updateStatus(orderId, newStatus) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  order.status = newStatus;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  order.messages.push({
    sender: `${currentUser.name} (${currentUser.role})`,
    text: `Marked status as: ${newStatus}`,
    time
  });

  if (newStatus === "Ready for Labeling") {
    addNotification(`${order.labeler}: Design is complete for ${order.id} (${order.item}). Ready for labeling!`);
  } else if (newStatus === "Done") {
    addNotification(`Front Desk: ${order.id} (${order.item}) for ${order.customer} is 100% DONE!`);
  }

  saveAll();
  renderOrders();
}

// 6. ORDER MODAL (EDITING & INDIVIDUAL ITEM CHAT)
function openOrderModal(orderId) {
  activeOrderId = orderId;
  const order = orders.find(o => o.id === orderId);
  document.getElementById("modal-title").innerText = `${order.id} — ${order.customer}`;
  document.getElementById("edit-item").value = order.item;
  document.getElementById("edit-due").value = order.dueDate;
  document.getElementById("edit-designer").value = order.designer;
  document.getElementById("edit-labeler").value = order.labeler;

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
  order.designer = document.getElementById("edit-designer").value.trim();
  order.labeler = document.getElementById("edit-labeler").value.trim();

  saveAll();
  renderOrders();
  alert("Order details updated!");
}

function renderOrderMessages(order) {
  const box = document.getElementById("order-chat-messages");
  box.innerHTML = "";
  order.messages.forEach(m => {
    box.innerHTML += `
      <div class="msg-bubble">
        <div class="msg-meta"><strong>${m.sender}</strong> • ${m.time}</div>
        <div>${m.text}</div>
      </div>
    `;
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

// 7. TEAM CHAT
function renderTeamChat() {
  const box = document.getElementById("team-messages");
  box.innerHTML = "";
  teamMessages.forEach(m => {
    box.innerHTML += `
      <div class="msg-bubble">
        <div class="msg-meta"><strong>${m.sender}</strong> • ${m.time}</div>
        <div>${m.text}</div>
      </div>
    `;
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

// 8. NOTIFICATIONS
function addNotification(text) {
  notifications.unshift({ text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  saveAll();
  renderNotifications();
}

function renderNotifications() {
  document.getElementById("notif-count").innerText = notifications.length;
  const list = document.getElementById("notif-list");
