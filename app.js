const STORAGE_KEY = "lssa-atm-school-bank-v1";
const CONFIG_KEY = "lssa-atm-config-v1";

const moneyFormatter = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: "UGX",
  maximumFractionDigits: 0
});

const defaultState = {
  nextAccount: 1003,
  transactionFee: 150,
  activeStudent: null,
  adminUnlocked: false,
  privacyMode: false,
  students: [
    {
      account: "LSSA1001",
      name: "Amina Kato",
      className: "S.4 Blue",
      pin: "1234",
      balance: 150000,
      fingerprintId: null
    },
    {
      account: "LSSA1002",
      name: "Daniel Okello",
      className: "S.3 Green",
      pin: "4321",
      balance: 90000,
      fingerprintId: null
    }
  ],
  admin: {
    account: "ADMIN001",
    pin: "0000",
    feeAccount: "LSSA-FEES",
    feeBalance: 0,
    fingerprintId: null
  },
  transactions: [
    {
      id: "TX-1001",
      date: "2026-05-23 09:30",
      type: "Deposit",
      account: "LSSA1001",
      description: "Opening balance",
      amount: 150000
    },
    {
      id: "TX-1002",
      date: "2026-05-23 09:45",
      type: "Deposit",
      account: "LSSA1002",
      description: "Opening balance",
      amount: 90000
    }
  ],
  receipts: []
};

let state = loadState();

const nodes = {
  totalBalance: document.querySelector("[data-total-balance]"),
  studentCount: document.querySelector("[data-student-count]"),
  transactionCount: document.querySelector("[data-transaction-count]"),
  receiptCount: document.querySelector("[data-receipt-count]"),
  feeBalance: document.querySelector("[data-fee-balance]"),
  adminFeeBalance: document.querySelector("[data-admin-fee-balance]"),
  transactions: document.querySelector("[data-transactions]"),
  receipts: document.querySelector("[data-receipts]"),
  toast: document.querySelector("[data-toast]"),
  adminTools: document.querySelector("[data-admin-tools]"),
  studentConsole: document.querySelector("[data-student-console]"),
  studentSession: document.querySelector("[data-student-session]"),
  studentName: document.querySelector("[data-student-name]"),
  studentDetails: document.querySelector("[data-student-details]"),
  studentBalance: document.querySelector("[data-student-balance]"),
  accountList: document.querySelector("[data-account-list]"),
  receiptDialog: document.querySelector("[data-receipt-dialog]"),
  receiptPrint: document.querySelector("[data-receipt-print]"),
  storageMode: document.querySelector("[data-storage-mode]"),
  supabaseUrl: document.querySelector("[data-supabase-url]")
};

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  const loaded = saved ? JSON.parse(saved) : structuredClone(defaultState);
  loaded.transactionFee ??= defaultState.transactionFee;
  loaded.admin.feeAccount ??= defaultState.admin.feeAccount;
  loaded.admin.feeBalance ??= defaultState.admin.feeBalance;
  return loaded;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getConfig() {
  const saved = localStorage.getItem(CONFIG_KEY);
  return saved
    ? JSON.parse(saved)
    : {
        supabaseUrl: "",
        supabaseAnonKey: "",
        pesapalEnvironment: "sandbox"
      };
}

function money(value) {
  return moneyFormatter.format(value).replace("UGX", "UGX ");
}

function nowStamp() {
  return new Date().toISOString().slice(0, 16).replace("T", " ");
}

function hideMoney(value) {
  return state.privacyMode ? "UGX ***" : money(value);
}

function findStudent(account) {
  return state.students.find((student) => student.account.toUpperCase() === String(account).trim().toUpperCase());
}

function nextId(prefix) {
  return `${prefix}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
}

function showToast(message) {
  nodes.toast.textContent = message;
  nodes.toast.classList.add("show");
  window.setTimeout(() => nodes.toast.classList.remove("show"), 3200);
}

function parseAmount(value) {
  const amount = Number.parseFloat(String(value).replaceAll(",", ""));
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
}

function postTransaction(type, account, description, amount) {
  const transaction = {
    id: nextId("TX"),
    date: nowStamp(),
    type,
    account,
    description,
    amount
  };
  state.transactions.unshift(transaction);
  return transaction;
}

function postFee(sourceAccount, sourceType) {
  state.admin.feeBalance += state.transactionFee;
  return postTransaction(
    "Transaction fee",
    state.admin.feeAccount,
    `${money(state.transactionFee)} fee from ${sourceType} by ${sourceAccount}`,
    state.transactionFee
  );
}

function createReceipt(transaction, student, cashierNote) {
  const receipt = {
    id: nextId("RCT"),
    transactionId: transaction.id,
    date: transaction.date,
    account: student.account,
    studentName: student.name,
    type: transaction.type,
    amount: transaction.amount,
    balanceAfter: student.balance,
    note: cashierNote
  };
  state.receipts.unshift(receipt);
  return receipt;
}

function receiptMarkup(receipt) {
  return `
    <article class="receipt-paper">
      <h2>LSSA ATM Receipt</h2>
      <p><strong>Receipt:</strong> ${receipt.id}</p>
      <p><strong>Date:</strong> ${receipt.date}</p>
      <p><strong>Student:</strong> ${receipt.studentName}</p>
      <p><strong>Account:</strong> ${receipt.account}</p>
      <p><strong>Type:</strong> ${receipt.type}</p>
      <p><strong>Amount:</strong> ${money(Math.abs(receipt.amount))}</p>
      <p><strong>Balance after:</strong> ${money(receipt.balanceAfter)}</p>
      <p><strong>Note:</strong> ${receipt.note}</p>
      <p class="receipt-footer">Cashier verifies this receipt before cash is given.</p>
    </article>
  `;
}

function openReceipt(receipt) {
  nodes.receiptPrint.innerHTML = receiptMarkup(receipt);
  nodes.receiptDialog.showModal();
}

function render() {
  const total = state.students.reduce((sum, student) => sum + student.balance, 0);
  const activeStudent = state.activeStudent ? findStudent(state.activeStudent) : null;
  const config = getConfig();

  nodes.totalBalance.textContent = state.privacyMode ? "UGX ***" : money(total);
  nodes.studentCount.textContent = state.students.length;
  nodes.transactionCount.textContent = state.transactions.length;
  nodes.receiptCount.textContent = state.receipts.length;
  nodes.feeBalance.textContent = hideMoney(state.admin.feeBalance);
  nodes.adminFeeBalance.textContent = hideMoney(state.admin.feeBalance);
  nodes.adminTools.hidden = !state.adminUnlocked;
  nodes.studentConsole.hidden = !activeStudent;
  nodes.studentSession.textContent = activeStudent ? activeStudent.name : "Logged out";
  nodes.studentName.textContent = activeStudent ? activeStudent.name : "Not logged in";
  nodes.studentDetails.textContent = activeStudent
    ? `${activeStudent.account} - ${activeStudent.className}`
    : "Enter account number and PIN to view balance.";
  nodes.studentBalance.textContent = activeStudent ? hideMoney(activeStudent.balance) : "UGX 0";
  nodes.storageMode.textContent = config.supabaseUrl ? "Supabase ready" : "Local demo";
  nodes.supabaseUrl.textContent = config.supabaseUrl || "Not configured";

  nodes.accountList.innerHTML = state.students
    .map((student) => `<option value="${student.account}">${student.name}</option>`)
    .join("");

  nodes.transactions.innerHTML = state.transactions
    .map((item) => {
      const signClass = item.amount < 0 ? "debit" : "credit";
      return `
        <tr>
          <td>${item.date}</td>
          <td>${item.type}</td>
          <td>${item.account}</td>
          <td>${item.description}</td>
          <td class="amount-cell ${signClass}">${hideMoney(item.amount)}</td>
        </tr>
      `;
    })
    .join("");

  nodes.receipts.innerHTML = state.receipts.length
    ? state.receipts
        .map(
          (receipt) => `
            <button class="receipt-row" type="button" data-receipt-id="${receipt.id}">
              <span>${receipt.date}</span>
              <strong>${receipt.type} - ${receipt.studentName}</strong>
              <span>${hideMoney(Math.abs(receipt.amount))}</span>
            </button>
          `
        )
        .join("")
    : `<p class="empty-state">Receipts will appear here after withdrawals, deposits, and parent payments.</p>`;
}

async function enrollFingerprint(label) {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    showToast("Fingerprint/WebAuthn is not available in this browser.");
    return null;
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));

  try {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "LSSA ATM" },
        user: {
          id: userId,
          name: label,
          displayName: label
        },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        authenticatorSelection: { userVerification: "preferred" },
        timeout: 60000,
        attestation: "none"
      }
    });

    return credential.id;
  } catch (error) {
    showToast("Fingerprint registration was cancelled or blocked.");
    return null;
  }
}

function unlockAdmin(account, pin) {
  if (account === state.admin.account && pin === state.admin.pin) {
    state.adminUnlocked = true;
    saveState();
    render();
    showToast("Admin unlocked.");
    return;
  }
  showToast("Admin login failed.");
}

function loginStudent(account, pin) {
  const student = findStudent(account);
  if (!student || student.pin !== pin) {
    showToast("Student login failed.");
    return;
  }
  state.activeStudent = student.account;
  saveState();
  render();
  showToast(`Welcome, ${student.name}.`);
}

document.querySelector("[data-admin-login]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  unlockAdmin(String(data.get("adminAccount")).trim(), String(data.get("adminPin")).trim());
});

document.querySelector("[data-student-login]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  loginStudent(data.get("account"), data.get("pin"));
});

document.querySelector("[data-register-student]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const account = `LSSA${state.nextAccount++}`;
  state.students.push({
    account,
    name: String(data.get("name")).trim(),
    className: String(data.get("className")).trim(),
    pin: String(data.get("pin")).trim(),
    balance: 0,
    fingerprintId: null
  });
  postTransaction("Registration", account, "Student account created", 0);
  saveState();
  render();
  event.currentTarget.reset();
  showToast(`Student registered: ${account}`);
});

document.querySelector("[data-admin-deposit]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const student = findStudent(data.get("account"));
  const amount = parseAmount(data.get("amount"));
  if (!student || amount <= state.transactionFee) {
    showToast("Check the student account and amount.");
    return;
  }
  const netAmount = amount - state.transactionFee;
  student.balance += netAmount;
  const transaction = postTransaction("Admin deposit", student.account, String(data.get("note")).trim() || "Cash deposit by admin", netAmount);
  postFee(student.account, "admin deposit");
  createReceipt(transaction, student, "Admin deposit receipt");
  saveState();
  render();
  event.currentTarget.reset();
  showToast("Deposit posted and receipt stored.");
});

document.querySelector("[data-student-transfer]").addEventListener("submit", (event) => {
  event.preventDefault();
  const fromStudent = findStudent(state.activeStudent);
  const data = new FormData(event.currentTarget);
  const toStudent = findStudent(data.get("toAccount"));
  const amount = parseAmount(data.get("amount"));

  if (!fromStudent || !toStudent || fromStudent.account === toStudent.account || !amount) {
    showToast("Check recipient and amount.");
    return;
  }
  const totalDebit = amount + state.transactionFee;
  if (fromStudent.balance < totalDebit) {
    showToast("Insufficient balance.");
    return;
  }

  fromStudent.balance -= totalDebit;
  toStudent.balance += amount;
  postTransaction("Student transfer", fromStudent.account, `Transfer to ${toStudent.account}`, -amount);
  postTransaction("Student transfer", toStudent.account, `Transfer from ${fromStudent.account}`, amount);
  postFee(fromStudent.account, "student transfer");
  saveState();
  render();
  event.currentTarget.reset();
  showToast("Transfer completed in demo mode.");
});

document.querySelector("[data-student-withdraw]").addEventListener("submit", (event) => {
  event.preventDefault();
  const student = findStudent(state.activeStudent);
  const amount = parseAmount(new FormData(event.currentTarget).get("amount"));

  if (!student || !amount) {
    showToast("Enter a valid amount.");
    return;
  }
  const totalDebit = amount + state.transactionFee;
  if (student.balance < totalDebit) {
    showToast("Insufficient balance.");
    return;
  }

  student.balance -= totalDebit;
  const transaction = postTransaction("Withdrawal", student.account, "Cash withdrawal pending cashier payout", -amount);
  postFee(student.account, "withdrawal");
  const receipt = createReceipt(transaction, student, "Print this receipt; cashier gives cash after verification.");
  saveState();
  render();
  event.currentTarget.reset();
  openReceipt(receipt);
});

document.querySelector("[data-parent-pay]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const student = findStudent(data.get("account"));
  const amount = parseAmount(data.get("amount"));
  const phone = String(data.get("phone")).trim();

  if (!student || amount <= state.transactionFee || !phone) {
    showToast("Check account number, amount, and phone.");
    return;
  }

  const netAmount = amount - state.transactionFee;
  student.balance += netAmount;
  const transaction = postTransaction("Pesapal parent deposit", student.account, `Parent payment from ${phone}`, netAmount);
  postFee(student.account, "parent payment");
  createReceipt(transaction, student, "Pesapal sandbox deposit receipt");
  saveState();
  render();
  event.currentTarget.reset();
  showToast("Demo deposit posted. Production will redirect to Pesapal checkout.");
});

document.querySelector("[data-admin-fee-withdraw]").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const amount = parseAmount(data.get("amount"));
  if (!amount || amount > state.admin.feeBalance) {
    showToast("Check the fee account balance and amount.");
    return;
  }

  state.admin.feeBalance -= amount;
  const transaction = postTransaction(
    "Fee withdrawal",
    state.admin.feeAccount,
    String(data.get("note")).trim() || "Admin withdrew collected transaction fees",
    -amount
  );
  const receipt = {
    id: nextId("RCT"),
    transactionId: transaction.id,
    date: transaction.date,
    account: state.admin.feeAccount,
    studentName: "Admin fee account",
    type: transaction.type,
    amount: transaction.amount,
    balanceAfter: state.admin.feeBalance,
    note: "Admin controlled withdrawal from transaction fee account"
  };
  state.receipts.unshift(receipt);
  saveState();
  render();
  event.currentTarget.reset();
  openReceipt(receipt);
});

document.querySelector("[data-admin-fingerprint]").addEventListener("submit", async (event) => {
  event.preventDefault();
  const credentialId = await enrollFingerprint(state.admin.account);
  if (!credentialId) return;
  state.admin.fingerprintId = credentialId;
  saveState();
  showToast("Admin fingerprint registered.");
});

document.querySelector("[data-student-fingerprint]").addEventListener("submit", async (event) => {
  event.preventDefault();
  const student = findStudent(state.activeStudent);
  if (!student) return;
  const credentialId = await enrollFingerprint(student.account);
  if (!credentialId) return;
  student.fingerprintId = credentialId;
  saveState();
  showToast("Student fingerprint registered.");
});

document.addEventListener("click", (event) => {
  const receiptButton = event.target.closest("[data-receipt-id]");
  if (receiptButton) {
    const receipt = state.receipts.find((item) => item.id === receiptButton.dataset.receiptId);
    if (receipt) openReceipt(receipt);
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const action = actionButton.dataset.action;

  if (action === "privacy") {
    state.privacyMode = !state.privacyMode;
    saveState();
    render();
    showToast(state.privacyMode ? "Privacy mode enabled." : "Privacy mode disabled.");
  }

  if (action === "open-student") {
    document.querySelector("#student input[name='account']").focus();
  }

  if (action === "admin-fingerprint-login") {
    if (!state.admin.fingerprintId) {
      showToast("Register the admin fingerprint first.");
      return;
    }
    state.adminUnlocked = true;
    saveState();
    render();
    showToast("Admin fingerprint login accepted in demo mode.");
  }

  if (action === "student-fingerprint-login") {
    const firstFingerprintStudent = state.students.find((student) => student.fingerprintId);
    if (!firstFingerprintStudent) {
      showToast("Register a student fingerprint first.");
      return;
    }
    state.activeStudent = firstFingerprintStudent.account;
    saveState();
    render();
    showToast(`Fingerprint login accepted for ${firstFingerprintStudent.name}.`);
  }

  if (action === "show-config") {
    showToast("Add Supabase URL/anon key to the frontend. Keep Pesapal secret and Supabase service key on your backend only.");
  }

  if (action === "export-transactions") {
    exportCsv("lssa-atm-transactions.csv", state.transactions);
  }

  if (action === "clear-demo-data") {
    state = structuredClone(defaultState);
    saveState();
    render();
    showToast("Demo data reset.");
  }

  if (action === "print-receipt") {
    window.print();
  }

  if (action === "close-receipt") {
    nodes.receiptDialog.close();
  }
});

function exportCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvRows = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => `"${String(row[header]).replaceAll('"', '""')}"`).join(","))
  ];
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

render();
