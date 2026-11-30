const voiceInput = document.getElementById('voiceInput');
const addBtn = document.getElementById('addBtn');
const ledgerBody = document.getElementById('ledgerBody');
const searchInput = document.getElementById('searchInput');
const clearAllBtn = document.getElementById('clearAllBtn');

let entries = JSON.parse(localStorage.getItem('bolti_hisab_entries')) || [
  {
    id: 1,
    time: '10:15 AM',
    customer: 'Ramesh Sharma',
    note: 'Ramesh Sharma ko 350 rupaye ka atta aur dal udhaar diya',
    type: 'UDHAAR',
    amount: 350
  },
  {
    id: 2,
    time: '11:40 AM',
    customer: 'Sunita Patil',
    note: 'Sunita Patil ne 200 rupaye jama kele',
    type: 'JAMA',
    amount: 200
  }
];

// Multilingual NLP Parser for Hindi, Marathi, Bengali & English
function parseVoiceCommand(rawText) {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // 1. Extract Amount (supports digits like 250, ₹250, 1,500)
  const amountMatch = text.match(/(\d+(?:,\d+)*(?:\.\d+)?)/);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;

  // 2. Detect Transaction Type (JAMA/Paid vs UDHAAR/Credit)
  const jamaKeywords = [
    'paid', 'received', 'jama', 'wapas', 'vapasi', 'diya hai', 'diye',
    'kele', 'dile', 'dilam paid', 'settled', 'clear', 'जमा', 'दिले', 'दिए', 'জমা'
  ];
  const isJama = jamaKeywords.some((kw) => lower.includes(kw)) &&
                 !lower.includes('udhaar') &&
                 !lower.includes('udhar') &&
                 !lower.includes('baki') &&
                 !lower.includes('उधार') &&
                 !lower.includes('बाकी') &&
                 !lower.includes('বাকি');

  const type = isJama ? 'JAMA' : 'UDHAAR';

  // 3. Extract Customer Name (words before connectors like ko, ne, ke, ka, paid, for, etc.)
  let customer = 'Walk-in Customer';
  const nameMatch = text.match(
    /^([A-Za-z\u0900-\u097F\u0980-\u09FF]+(?:\s+[A-Za-z\u0900-\u097F\u0980-\u09FF]+)?)\s+(?:ko|ne|ke|ka|ki|paid|bought|took|ne|la|चा|को|ने|के|কে)\b/i
  );

  if (nameMatch && nameMatch[1]) {
    customer = nameMatch[1].trim();
  } else {
    const words = text.split(/\s+/);
    if (words.length > 0 && isNaN(words[0])) {
      customer = words.slice(0, 2).join(' ').replace(/[^A-Za-z\u0900-\u097F\u0980-\u09FF\s]/g, '');
    }
  }

  return {
    id: Date.now(),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    customer: customer || 'Customer',
    note: text,
    type,
    amount
  };
}

function saveAndRender() {
  localStorage.setItem('bolti_hisab_entries', JSON.stringify(entries));
  renderLedger(searchInput.value);
}

function renderLedger(filter = '') {
  const query = filter.toLowerCase();
  const filtered = entries.filter(
    (e) =>
      e.customer.toLowerCase().includes(query) ||
      e.note.toLowerCase().includes(query)
  );

  ledgerBody.innerHTML = '';
  let totalUdhaar = 0;
  let totalJama = 0;

  entries.forEach((e) => {
    if (e.type === 'UDHAAR') totalUdhaar += e.amount;
    else totalJama += e.amount;
  });

  filtered.forEach((entry) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${entry.time}</td>
      <td><strong>${entry.customer}</strong></td>
      <td>${entry.note}</td>
      <td><span class="${entry.type === 'UDHAAR' ? 'tag-udhaar' : 'tag-jama'}">${entry.type}</span></td>
      <td><strong>₹${entry.amount.toLocaleString('en-IN')}</strong></td>
      <td><button class="delete-btn" onclick="deleteEntry(${entry.id})" title="Delete">🗑️</button></td>
    `;
    ledgerBody.appendChild(tr);
  });

  document.getElementById('totalUdhaar').textContent = `₹${totalUdhaar.toLocaleString('en-IN')}`;
  document.getElementById('totalJama').textContent = `₹${totalJama.toLocaleString('en-IN')}`;
  document.getElementById('netBalance').textContent = `₹${Math.max(0, totalUdhaar - totalJama).toLocaleString('en-IN')}`;
}

function handleAdd() {
  const raw = voiceInput.value.trim();
  if (!raw) return;

  const parsed = parseVoiceCommand(raw);
  if (parsed.amount <= 0) {
    alert('Please include an amount (e.g., "Ramesh ko 250 rupaye udhaar diya")');
    return;
  }

  entries.unshift(parsed);
  voiceInput.value = '';
  saveAndRender();
  voiceInput.focus();
}

window.deleteEntry = function (id) {
  entries = entries.filter((e) => e.id !== id);
  saveAndRender();
};

addBtn.addEventListener('click', handleAdd);
voiceInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleAdd();
});

searchInput.addEventListener('input', (e) => renderLedger(e.target.value));

clearAllBtn.addEventListener('click', () => {
  if (confirm('Clear all ledger entries?')) {
    entries = [];
    saveAndRender();
  }
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    voiceInput.value = chip.dataset.text;
    handleAdd();
  });
});

renderLedger();