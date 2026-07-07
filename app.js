// App State
let state = {
  cols: 3,
  rows: 3,
  gap: 12,
  justifyItems: 'stretch',
  alignItems: 'stretch',
  selectedItemIdx: null,
  itemOverrides: {}, // Key: item index (1-indexed), Value: { colSpan, rowSpan }
  activeTab: 'css'
};

// DOM Elements
const grdCols = document.getElementById('grd-cols');
const valCols = document.getElementById('val-cols');
const grdRows = document.getElementById('grd-rows');
const valRows = document.getElementById('val-rows');
const grdGap = document.getElementById('grd-gap');
const valGap = document.getElementById('val-gap');

const selJustify = document.getElementById('sel-justify');
const selAlign = document.getElementById('sel-align');

const itemOverrideSection = document.getElementById('item-override-section');
const noItemSelectedMsg = document.getElementById('no-item-selected-msg');
const itemOverrideControls = document.getElementById('item-override-controls');
const selectedItemTitle = document.getElementById('selected-item-title');
const selColSpan = document.getElementById('sel-col-span');
const selRowSpan = document.getElementById('sel-row-span');

const gridContainer = document.getElementById('grid-container');

const codeOutput = document.getElementById('code-output');
const btnCopy = document.getElementById('btn-copy');
const tabBtns = document.querySelectorAll('.tab-btn');
const btnResetLayout = document.getElementById('btn-reset-layout');

const copyToast = document.getElementById('copy-toast');
const githubLink = document.getElementById('github-link');

// Set GitHub Link dynamically
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
  const parts = window.location.pathname.split('/');
  if (parts.length >= 2) {
    const repoName = parts[1];
    githubLink.href = `https://github.com/${window.location.hostname.split('.')[0]}/${repoName}`;
  }
}

// Initialize
initListeners();
rebuildAll();

function initListeners() {
  // Range sliders
  grdCols.addEventListener('input', (e) => {
    state.cols = parseInt(e.target.value);
    valCols.textContent = e.target.value;
    rebuildAll();
  });

  grdRows.addEventListener('input', (e) => {
    state.rows = parseInt(e.target.value);
    valRows.textContent = e.target.value;
    rebuildAll();
  });

  grdGap.addEventListener('input', (e) => {
    state.gap = parseInt(e.target.value);
    valGap.textContent = `${e.target.value}px`;
    rebuildAll();
  });

  // Alignments selectors
  selJustify.addEventListener('change', (e) => {
    state.justifyItems = e.target.value;
    rebuildAll();
  });

  selAlign.addEventListener('change', (e) => {
    state.alignItems = e.target.value;
    rebuildAll();
  });

  // Selected item spans overrides
  selColSpan.addEventListener('change', (e) => {
    updateSelectedItemOverride('colSpan', parseInt(e.target.value));
  });

  selRowSpan.addEventListener('change', (e) => {
    updateSelectedItemOverride('rowSpan', parseInt(e.target.value));
  });

  btnResetLayout.addEventListener('click', () => {
    state.itemOverrides = {};
    state.selectedItemIdx = null;
    rebuildAll();
  });

  // Code Tab toggles
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTab = btn.dataset.tab;
      compileSnippet();
    });
  });

  btnCopy.addEventListener('click', copySnippetCode);
}

function updateSelectedItemOverride(prop, val) {
  if (state.selectedItemIdx === null) return;
  
  if (!state.itemOverrides[state.selectedItemIdx]) {
    state.itemOverrides[state.selectedItemIdx] = { colSpan: 1, rowSpan: 1 };
  }
  
  state.itemOverrides[state.selectedItemIdx][prop] = val;
  rebuildAll();
}

// Complete builder
function rebuildAll() {
  renderGridContainer();
  updateOverrideControlsPanel();
  compileSnippet();
}

function renderGridContainer() {
  gridContainer.innerHTML = '';
  
  // Set container layout styles
  gridContainer.style.gridTemplateColumns = `repeat(${state.cols}, 1fr)`;
  gridContainer.style.gridTemplateRows = `repeat(${state.rows}, 1fr)`;
  gridContainer.style.gap = `${state.gap}px`;
  gridContainer.style.justifyItems = state.justifyItems;
  gridContainer.style.alignItems = state.alignItems;
  
  // Draw cells
  const totalCells = state.cols * state.rows;
  for (let i = 1; i <= totalCells; i++) {
    const item = document.createElement('div');
    item.className = `grid-preview-item ${state.selectedItemIdx === i ? 'selected' : ''}`;
    item.textContent = i;
    
    // Apply span overrides if any
    const o = state.itemOverrides[i];
    if (o) {
      if (o.colSpan > 1) {
        item.style.gridColumn = `span ${o.colSpan}`;
      }
      if (o.rowSpan > 1) {
        item.style.gridRow = `span ${o.rowSpan}`;
      }
    }
    
    item.addEventListener('click', () => {
      state.selectedItemIdx = state.selectedItemIdx === i ? null : i;
      rebuildAll();
    });
    
    gridContainer.appendChild(item);
  }
}

// Syncs coordinates overrides input selectors
function updateOverrideControlsPanel() {
  if (state.selectedItemIdx === null) {
    noItemSelectedMsg.classList.remove('hidden');
    itemOverrideControls.classList.add('hidden');
    return;
  }
  
  noItemSelectedMsg.classList.add('hidden');
  itemOverrideControls.classList.remove('hidden');
  selectedItemTitle.textContent = `Item #${state.selectedItemIdx} Spans`;
  
  const o = state.itemOverrides[state.selectedItemIdx] || { colSpan: 1, rowSpan: 1 };
  selColSpan.value = o.colSpan;
  selRowSpan.value = o.rowSpan;
}

// Code Exporter
function compileSnippet() {
  if (state.activeTab === 'css') {
    let childRules = '';
    Object.keys(state.itemOverrides).forEach(idx => {
      const o = state.itemOverrides[idx];
      if (o.colSpan > 1 || o.rowSpan > 1) {
        childRules += `\n\n.grid-item-${idx} {
  ${o.colSpan > 1 ? `grid-column: span ${o.colSpan};` : ''}
  ${o.rowSpan > 1 ? `grid-row: span ${o.rowSpan};` : ''}
}`;
      }
    });
    
    codeOutput.textContent = `.grid-container {
  display: grid;
  grid-template-columns: repeat(${state.cols}, 1fr);
  grid-template-rows: repeat(${state.rows}, 1fr);
  gap: ${state.gap}px;
  justify-items: ${state.justifyItems};
  align-items: ${state.alignItems};
}${childRules}`;
  } else {
    let cellsHtml = '';
    const totalCells = state.cols * state.rows;
    for (let i = 1; i <= totalCells; i++) {
      const o = state.itemOverrides[i];
      const hasOverride = o && (o.colSpan > 1 || o.rowSpan > 1);
      cellsHtml += `\n  <div class="grid-item${hasOverride ? ` grid-item-${i}` : ''}">${i}</div>`;
    }
    
    codeOutput.textContent = `<div class="grid-container">${cellsHtml}
</div>`;
  }
}

// Copy Code
function copySnippetCode() {
  const code = codeOutput.textContent;
  if (code && !code.startsWith('Gen')) {
    navigator.clipboard.writeText(code).then(() => {
      copyToast.classList.add('show');
      setTimeout(() => {
        copyToast.classList.remove('show');
      }, 2500);
    });
  }
}
