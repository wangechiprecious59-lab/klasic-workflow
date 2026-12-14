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
