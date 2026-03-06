const thicknessInput = document.getElementById('thickness');
const thicknessValue = document.getElementById('thicknessValue');
const toggleDrawBtn = document.getElementById('toggleDraw');
const clearBtn = document.getElementById('clear');
const captureBtn = document.getElementById('capture');
const colorButtons = [...document.querySelectorAll('.color')];

let state = {
  drawingEnabled: false,
  color: '#ff0000',
  thickness: 4,
};

async function getActiveTab() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function sendToTab(message) {
  const tab = await getActiveTab();
  return browser.tabs.sendMessage(tab.id, message);
}

function updateUI() {
  toggleDrawBtn.textContent = state.drawingEnabled ? 'Disable drawing' : 'Enable drawing';
  thicknessInput.value = state.thickness;
  thicknessValue.textContent = state.thickness;
  colorButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === state.color);
  });
}

async function loadState() {
  const stored = await browser.storage.local.get(['penState']);
  if (stored.penState) {
    state = { ...state, ...stored.penState };
  }
  updateUI();
}

async function saveState() {
  await browser.storage.local.set({ penState: state });
}

thicknessInput.addEventListener('input', async () => {
  state.thickness = Number(thicknessInput.value);
  thicknessValue.textContent = state.thickness;
  await saveState();
  await sendToTab({ type: 'SET_BRUSH', color: state.color, thickness: state.thickness });
});

colorButtons.forEach(btn => {
  btn.addEventListener('click', async () => {
    state.color = btn.dataset.color;
    updateUI();
    await saveState();
    await sendToTab({ type: 'SET_BRUSH', color: state.color, thickness: state.thickness });
  });
});

toggleDrawBtn.addEventListener('click', async () => {
  state.drawingEnabled = !state.drawingEnabled;
  updateUI();
  await saveState();
  await sendToTab({ type: 'TOGGLE_DRAW', enabled: state.drawingEnabled, color: state.color, thickness: state.thickness });
});

clearBtn.addEventListener('click', async () => {
  await sendToTab({ type: 'CLEAR_DRAWING' });
});

captureBtn.addEventListener('click', async () => {
  await sendToTab({ type: 'START_SELECTION' });
  window.close();
});

loadState().then(async () => {
  try {
    await sendToTab({ type: 'SYNC_STATE', ...state });
  } catch (err) {
    console.error(err);
  }
});
