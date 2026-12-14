// Aura — main process
// Window, floating orb, tray, launch-at-login, task storage.

const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen, globalShortcut, Notification, session } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

// Make Windows show "Aura" (not "electron.app.Aura") as the notification source.
app.setName('Aura');
if (process.platform === 'win32') app.setAppUserModelId('Aura');

let win = null;
let orbWin = null;
let focusWin = null;
let activeHotkey = null;
let tray = null;
let isQuitting = false;

const DATA_FILE = path.join(app.getPath('userData'), 'tasks.json');

// ---------- Single instance ----------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());
}

// ---------- Main window ----------
function createWindow() {
  const { workAreaSize } = screen.getPrimaryDisplay();
  // scale the default window to the screen: comfortable on laptops, roomy on big monitors
  const defW = Math.min(1100, Math.max(460, Math.round(workAreaSize.width * 0.38)));
  const defH = Math.min(1000, Math.max(720, Math.round(workAreaSize.height * 0.82)));
  // restore the user's last size if saved
  let saved = null;
  try { saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')).winBounds || null; } catch {}

  win = new BrowserWindow({
    width: saved ? saved.width : defW,
    height: saved ? saved.height : defH,
    x: saved ? saved.x : undefined,
    y: saved ? saved.y : undefined,
    minWidth: 400,
    minHeight: 560,
    frame: false,
    transparent: true,
    resizable: true,
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');

  // remember window size/position across sessions
  const saveBounds = () => {
    if (!win || win.isDestroyed() || win.isMinimized()) return;
    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      data.winBounds = win.getBounds();
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch {}
  };
  win.on('resize', saveBounds);
  win.on('move', saveBounds);

  // Closing hides to the floating orb instead of quitting
  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      hideMain();
    }
  });
}

// "Hide" without actually hiding: the window stays composited (opacity 0,
// click-through, no taskbar), so reopening never flickers.
function hideMain(toFocusWidget = false) {
  if (!win) return;
  win.setOpacity(0);
  win.setIgnoreMouseEvents(true);
  win.setSkipTaskbar(true);
  win.blur();
  if (toFocusWidget) showFocusWidget(); else showOrb();
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.setOpacity(1);
  win.setIgnoreMouseEvents(false);
  win.setSkipTaskbar(false);
  win.show();
  win.focus();
  if (orbWin && !orbWin.isDestroyed()) orbWin.hide();
  if (focusWin && !focusWin.isDestroyed()) focusWin.hide();
}

// ---------- Floating orb (Jarvis mode) ----------
function createOrbWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  orbWin = new BrowserWindow({
    width: 80,
    height: 80,
    x: workArea.x + workArea.width - 104,
    y: workArea.y + Math.round(workArea.height / 2) - 40,
    frame: false,
    transparent: true,
    thickFrame: false,            // removes the Windows frame that shows as a square
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  orbWin.loadFile('orb.html');
  orbWin.setAlwaysOnTop(true, 'screen-saver'); // stay above most windows
}

function showOrb() {
  if (!orbWin || orbWin.isDestroyed()) return;
  orbWin.webContents.send('orb:refresh');   // re-read theme + pending count
  orbWin.showInactive();
}

// ---------- Focus widget (pill showing task + countdown) ----------
function createFocusWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  focusWin = new BrowserWindow({
    width: 320,
    height: 110,
    x: workArea.x + workArea.width - 344,
    y: workArea.y + 24,
    frame: false,
    transparent: true,
    thickFrame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  focusWin.loadFile('focus-widget.html');
  focusWin.setAlwaysOnTop(true, 'screen-saver');
}

function showFocusWidget() {
  if (!focusWin || focusWin.isDestroyed()) return;
  focusWin.webContents.send('focus:refresh');
  focusWin.showInactive();
}



// ---------- Tray ----------
function createTray() {
  const icon = nativeImage
    .createFromPath(path.join(__dirname, 'icon.png'))
    .resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Aura — your tasks');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Aura', click: showWindow },
    { type: 'separator' },
    { label: 'Quit', click: () => { isQuitting = true; app.quit(); } }
  ]));
  tray.on('click', showWindow);
}

// ---------- Storage ----------
ipcMain.handle('tasks:load', () => {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { tasks: [], streak: 0, lastOpen: null };
  }
});

ipcMain.handle('tasks:save', (_e, data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  // refresh any visible floating widget
  if (orbWin && !orbWin.isDestroyed() && orbWin.isVisible()) orbWin.webContents.send('orb:refresh');
  if (focusWin && !focusWin.isDestroyed() && focusWin.isVisible()) focusWin.webContents.send('focus:refresh');
  return true;
});

// Window controls
ipcMain.on('window:minimize', () => win.minimize());
ipcMain.on('window:maximize', () => {
  if (win.isMaximized()) win.unmaximize(); else win.maximize();
});
ipcMain.on('window:hide', () => hideMain());            // hide → orb appears
ipcMain.on('window:hide-focus', () => hideMain(true));  // hide → focus widget
ipcMain.on('focuswidget:open', () => showWindow());

// auto-size the focus widget to its content (one or two lines of task text)
ipcMain.on('focuswidget:resize', (_e, h) => {
  if (focusWin && !focusWin.isDestroyed()) {
    const [w] = focusWin.getSize();
    focusWin.setSize(w, Math.max(110, Math.min(170, h)));
  }
});

// pause/resume relayed from either widget → handled by the main UI, then widgets refresh
ipcMain.on('focus:pause-toggle', () => { if (win) win.webContents.send('focus:pause-toggle'); });
ipcMain.on('focus:end', () => { if (win) win.webContents.send('focus:end'); });
ipcMain.on('window:summon', () => showWindow());
ipcMain.on('orb:open', () => showWindow());             // orb tapped → open app

// right-click on the floating orb → native menu with Quit
ipcMain.on('orb:context', () => {
  const menu = Menu.buildFromTemplate([
    { label: 'Open Aura', click: showWindow },
    { type: 'separator' },
    { label: 'Quit Aura', click: () => { isQuitting = true; app.quit(); } }
  ]);
  if (orbWin && !orbWin.isDestroyed()) menu.popup({ window: orbWin });
});

// quit from inside the app (Settings)
ipcMain.on('app:quit', () => { isQuitting = true; app.quit(); });

ipcMain.on('notify', (_e, { title, body }) => {
  if (Notification.isSupported()) {
    const n = new Notification({
      title: title || 'Aura',
      body: body || '',
      icon: path.join(__dirname, 'icon.png'),
      silent: false,
      appID: 'Aura'
    });
    n.on('click', () => showWindow());
    n.show();
  }
});

// let the UI show which hotkey actually registered
ipcMain.handle('hotkey:get', () => activeHotkey);

// ---- Local AI assistant: proxy chat requests to Ollama (runs on this machine) ----
// Going through the main process (Node) avoids any browser CORS restriction the
// renderer would hit talking to localhost directly. Everything stays local & private.
const http = require('http');
ipcMain.handle('ollama:chat', (_e, payload) => {
  const reqBody = {
    model: (payload && payload.model) || 'qwen2.5:3b',
    messages: (payload && payload.messages) || [],
    stream: false,
    options: { temperature: (payload && payload.temperature != null) ? payload.temperature : 0.6 }
  };
  if (payload && payload.tools && payload.tools.length) reqBody.tools = payload.tools;
  const body = JSON.stringify(reqBody);
  return new Promise((resolve) => {
    const req = http.request({
      host: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      timeout: 120000   // local CPU inference can be slow; give it room
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        if (res.statusCode !== 200) {
          resolve({ ok: false, error: `Ollama returned ${res.statusCode}. Is the model name right?` });
          return;
        }
        try {
          const j = JSON.parse(data);
          resolve({
            ok: true,
            content: (j.message && j.message.content) || '',
            message: j.message || null,
            tool_calls: (j.message && j.message.tool_calls) || null
          });
        } catch (err) {
          resolve({ ok: false, error: 'Could not parse Ollama response.' });
        }
      });
    });
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'timeout' }); });
    req.on('error', (err) => {
      // ECONNREFUSED = Ollama app isn't running
      const offline = err && (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET');
      resolve({ ok: false, error: offline ? 'offline' : (err.message || 'connection error') });
    });
    req.write(body);
    req.end();
  });
});

// ---- Local voice: transcribe recorded audio with Faster-Whisper-XXL (fully offline) ----
// Renderer records a 16 kHz mono WAV and sends it as base64 with the path to the user's
// faster-whisper-xxl.exe and a model size name (base/small/medium…). The model is
// auto-downloaded by the program on first use. We run it on a temp file and read the text.
ipcMain.handle('whisper:transcribe', (_e, payload) => {
  const { wavBase64, binPath } = payload || {};
  const model = (payload && (payload.model || payload.modelPath)) || 'base';
  if (!binPath) return Promise.resolve({ ok: false, error: 'noconfig' });
  if (!fs.existsSync(binPath)) return Promise.resolve({ ok: false, error: 'nobin' });
  if (!wavBase64) return Promise.resolve({ ok: false, error: 'noaudio' });

  const stamp = Date.now() + '-' + Math.floor(Math.random() * 1e6);
  const outDir = os.tmpdir();
  const wavPath = path.join(outDir, `aura-voice-${stamp}.wav`);
  const outTxt = path.join(outDir, `aura-voice-${stamp}.txt`);
  const cleanup = () => { [wavPath, outTxt].forEach(f => { try { fs.unlinkSync(f); } catch (_) {} }); };

  return new Promise((resolve) => {
    try { fs.writeFileSync(wavPath, Buffer.from(wavBase64, 'base64')); }
    catch (e) { resolve({ ok: false, error: 'writefail' }); return; }

    // Faster-Whisper-XXL (Purfview) CLI; writes "<wav basename>.txt" into --output_dir.
    const args = [wavPath, '-m', model, '-l', 'en', '--output_format', 'txt', '--output_dir', outDir];
    execFile(binPath, args, { timeout: 180000, maxBuffer: 1024 * 1024 * 32, cwd: path.dirname(binPath) }, (err, stdout, stderr) => {
      let text = '';
      try { if (fs.existsSync(outTxt)) text = fs.readFileSync(outTxt, 'utf8'); } catch (_) {}
      cleanup();
      text = text.replace(/\s+/g, ' ').trim();
      if (!text) {
        const detail = ((stderr || '') + ' ' + ((err && err.message) || '')).slice(0, 300);
        resolve({ ok: false, error: 'whisperfail', detail });
        return;
      }
      resolve({ ok: true, text });
    });
  });
});

ipcMain.on('orb:move', (_e, { x, y }) => {              // hold & drag repositioning
  if (orbWin && !orbWin.isDestroyed()) orbWin.setPosition(Math.round(x), Math.round(y));
});


// ---------- App lifecycle ----------
app.whenReady().then(() => {
  // allow the renderer to use the microphone (for local Whisper voice input)
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(true);   // this is the user's own app; grant mic/media requests
  });

  createWindow();
  createOrbWindow();
  createFocusWindow();
  createTray();

  // Global quick-add: summons Aura from anywhere, ready to type.
  // If another app owns a combo, fall back to the next one.
  const quickAdd = () => {
    console.log('[Aura] hotkey fired at', new Date().toLocaleTimeString());
    showWindow();
    if (win) win.webContents.send('quickadd:focus');
  };
  try {
    if (globalShortcut.register('Control+Shift+A', quickAdd)) activeHotkey = 'Control+Shift+A';
  } catch {}
  console.log('[Aura] quick-add hotkey:', activeHotkey || 'NONE — Control+Shift+A taken by another app');

  // Global voice hotkey: Ctrl+Shift+V summons Aura and starts listening.
  const voiceHotkey = () => {
    showWindow();
    if (win) win.webContents.send('voice:start');
  };
  try { globalShortcut.register('Control+Shift+V', voiceHotkey); } catch {}

  // Respect the saved "start with Windows" preference (default: on)
  let autoStart = true;
  try { autoStart = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')).autoStart !== false; } catch {}
  app.setLoginItemSettings({ openAtLogin: autoStart });
});

ipcMain.on('autostart:set', (_e, on) => {
  app.setLoginItemSettings({ openAtLogin: !!on });
});

app.on('will-quit', () => globalShortcut.unregisterAll());

app.on('before-quit', () => {
  isQuitting = true;
  if (orbWin && !orbWin.isDestroyed()) orbWin.destroy();
  if (focusWin && !focusWin.isDestroyed()) focusWin.destroy();
});
app.on('window-all-closed', (e) => e.preventDefault());
