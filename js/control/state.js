  let mqttClient = null;
  let deviceId = null;
  let currentUser = null;
  let controlTopic = null;
  let statusTopic = null;
  let ofTopic = null;

  let currentStatus = 'OFF';
  let lastKnownStatus = null;
  let isOnline = false;
  let pendingCommand = null;
  let pendingStartTime = null;

  let deviceOnlineStatus = {};
  let deviceTimeout = null;
  let onlineCheckTimeout = null;
  let statusTimeout = null;

  // ── Room & Name Storage ──
  const ROOMS_KEY = 'aada_rooms';
  const DEVICE_ROOMS_KEY = 'aada_device_rooms';
  const DEVICE_NAMES_KEY = 'aada_device_names';

  const ROOM_EMOJIS = ['🏠','🛋️','🛏️','🍳','🚿','💼','🎮','📚','🌿','💡','🔌','🏋️','🎵','🌙','☀️','❄️'];
  let selectedEmoji = '🏠';
  let createRoomFromManage = false;

  function getRooms() {
    try { return JSON.parse(localStorage.getItem(ROOMS_KEY) || '[]'); } catch { return []; }
  }
  function saveRooms(rooms) {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
  }
  function getDeviceRooms() {
    try { return JSON.parse(localStorage.getItem(DEVICE_ROOMS_KEY) || '{}'); } catch { return {}; }
  }
  function saveDeviceRooms(dr) {
    localStorage.setItem(DEVICE_ROOMS_KEY, JSON.stringify(dr));
  }
  function getDeviceNames() {
    try { return JSON.parse(localStorage.getItem(DEVICE_NAMES_KEY) || '{}'); } catch { return {}; }
  }
  function saveDeviceNames(dn) {
    localStorage.setItem(DEVICE_NAMES_KEY, JSON.stringify(dn));
  }

  function getDeviceName() {
    const names = getDeviceNames();
    return names[deviceId] || deviceId;
  }
  function getDeviceRoom() {
    const dr = getDeviceRooms();
    const rooms = getRooms();
    const roomId = dr[deviceId];
    if (!roomId) return null;
    return rooms.find(r => r.id === roomId) || null;
  }
  function getDevicesInRoom(roomId) {
    const dr = getDeviceRooms();
    return Object.entries(dr).filter(([,rid]) => rid === roomId).map(([did]) => did);
  }

