(() => {
  if (window.__pagePenLoaded) return;
  window.__pagePenLoaded = true;

  const state = {
    drawingEnabled: false,
    selecting: false,
    color: '#ff0000',
    thickness: 4,
    isDrawing: false,
    scrollX: 0,
    scrollY: 0,
    selectionStartX: 0,
    selectionStartY: 0,
  };

  const overlay = document.createElement('div');
  overlay.id = '__page_pen_overlay';
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483647',
    pointerEvents: 'none',
    cursor: 'default',
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  Object.assign(canvas.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  });

  const selectionBox = document.createElement('div');
  Object.assign(selectionBox.style, {
    position: 'absolute',
    border: '2px dashed #2563eb',
    background: 'rgba(37, 99, 235, 0.10)',
    display: 'none',
    pointerEvents: 'none',
  });

  const badge = document.createElement('div');
  Object.assign(badge.style, {
    position: 'fixed',
    top: '12px',
    right: '12px',
    padding: '8px 10px',
    background: 'rgba(17,17,17,0.85)',
    color: 'white',
    borderRadius: '10px',
    font: '12px Arial, sans-serif',
    display: 'none',
    pointerEvents: 'none',
  });

  overlay.appendChild(canvas);
  overlay.appendChild(selectionBox);
  overlay.appendChild(badge);
  document.documentElement.appendChild(overlay);

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function showBadge(text) {
    badge.textContent = text;
    badge.style.display = 'block';
    clearTimeout(showBadge._timer);
    showBadge._timer = setTimeout(() => {
      badge.style.display = 'none';
    }, 1800);
  }

  function setBrush(color, thickness) {
    state.color = color;
    state.thickness = thickness;
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
  }

  function setDrawingMode(enabled) {
    state.drawingEnabled = enabled;
    state.selecting = false;
    selectionBox.style.display = 'none';
    overlay.style.pointerEvents = enabled ? 'auto' : 'none';
    canvas.style.pointerEvents = enabled ? 'auto' : 'none';
    overlay.style.cursor = enabled ? 'crosshair' : 'default';
    showBadge(enabled ? 'Drawing enabled' : 'Drawing disabled');
  }

  function startSelection() {
    state.selecting = true;
    state.drawingEnabled = false;
    overlay.style.pointerEvents = 'auto';
    canvas.style.pointerEvents = 'none';
    overlay.style.cursor = 'crosshair';
    selectionBox.style.display = 'none';
    showBadge('Drag to select screenshot area');
  }

  function clearDrawing() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    showBadge('Drawing cleared');
  }

  function getPoint(evt) {
    return { x: evt.clientX, y: evt.clientY };
  }

  overlay.addEventListener('mousedown', (evt) => {
    if (state.selecting) {
      const p = getPoint(evt);
      state.selectionStartX = p.x;
      state.selectionStartY = p.y;
      selectionBox.style.left = `${p.x}px`;
      selectionBox.style.top = `${p.y}px`;
      selectionBox.style.width = '0px';
      selectionBox.style.height = '0px';
      selectionBox.style.display = 'block';
      evt.preventDefault();
      return;
    }

    if (!state.drawingEnabled) return;
    const p = getPoint(evt);
    state.isDrawing = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    evt.preventDefault();
  }, true);

  overlay.addEventListener('mousemove', (evt) => {
    const p = getPoint(evt);

    if (state.selecting && selectionBox.style.display === 'block') {
      const left = Math.min(state.selectionStartX, p.x);
      const top = Math.min(state.selectionStartY, p.y);
      const width = Math.abs(p.x - state.selectionStartX);
      const height = Math.abs(p.y - state.selectionStartY);
      selectionBox.style.left = `${left}px`;
      selectionBox.style.top = `${top}px`;
      selectionBox.style.width = `${width}px`;
      selectionBox.style.height = `${height}px`;
      evt.preventDefault();
      return;
    }

    if (!state.drawingEnabled || !state.isDrawing) return;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    evt.preventDefault();
  }, true);

  window.addEventListener('mouseup', async (evt) => {
    if (state.selecting && selectionBox.style.display === 'block') {
      const rect = selectionBox.getBoundingClientRect();
      selectionBox.style.display = 'none';
      state.selecting = false;
      overlay.style.pointerEvents = 'none';
      overlay.style.cursor = 'default';

      if (rect.width >= 5 && rect.height >= 5) {
        const dpr = window.devicePixelRatio || 1;
        await new Promise(requestAnimationFrame);
        browser.runtime.sendMessage({
          type: 'CAPTURE_AREA',
          rect: {
            left: rect.left * dpr,
            top: rect.top * dpr,
            width: rect.width * dpr,
            height: rect.height * dpr,
          },
        });
        showBadge('Saving screenshot...');
      } else {
        showBadge('Selection too small');
      }
      evt.preventDefault();
      return;
    }

    if (!state.drawingEnabled) return;
    state.isDrawing = false;
  }, true);

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  setBrush(state.color, state.thickness);

  browser.runtime.onMessage.addListener((message) => {
    switch (message.type) {
      case 'SYNC_STATE':
        setBrush(message.color, message.thickness);
        setDrawingMode(Boolean(message.drawingEnabled));
        break;
      case 'SET_BRUSH':
        setBrush(message.color, message.thickness);
        showBadge(`Brush ${message.thickness}px`);
        break;
      case 'TOGGLE_DRAW':
        setBrush(message.color, message.thickness);
        setDrawingMode(Boolean(message.enabled));
        break;
      case 'CLEAR_DRAWING':
        clearDrawing();
        break;
      case 'START_SELECTION':
        startSelection();
        break;
      default:
        break;
    }
  });
})();
