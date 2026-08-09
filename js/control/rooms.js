  // ── Room Sheet ──
  function openRoomSheet() {
    renderRoomOptions();
    openSheet('roomSheet');
  }

  function renderRoomOptions() {
    const rooms = getRooms();
    const currentRoom = getDeviceRoom();
    const list = document.getElementById('roomOptionsList');
    const currentInfo = document.getElementById('roomCurrentInfo');
    const removeBtn = document.getElementById('removeFromRoomBtn');

    if (currentRoom) {
      document.getElementById('roomCurrentEmoji').textContent = currentRoom.emoji || '🏠';
      document.getElementById('roomCurrentName').textContent = currentRoom.name;
      currentInfo.style.display = 'flex';
      removeBtn.style.display = 'block';
    } else {
      currentInfo.style.display = 'none';
      removeBtn.style.display = 'none';
    }

    if (rooms.length === 0) {
      list.innerHTML = '<div class="empty-rooms"><i class="fa-solid fa-door-open"></i>No rooms yet.<br>Create one below.</div>';
      return;
    }

    list.innerHTML = rooms.map(room => {
      const count = getDevicesInRoom(room.id).length;
      const isSelected = currentRoom && currentRoom.id === room.id;
      return `<div class="room-option ${isSelected ? 'selected' : ''}" onclick="assignToRoom('${room.id}')">
        <div class="room-option-icon">${room.emoji || '🏠'}</div>
        <div class="room-option-name">${escapeHtml(room.name)}</div>
        <div class="room-option-count">${count} device${count!==1?'s':''}</div>
        <i class="fa-solid fa-check room-option-check"></i>
      </div>`;
    }).join('');
  }

  function assignToRoom(roomId) {
    const dr = getDeviceRooms();
    dr[deviceId] = roomId;
    saveDeviceRooms(dr);
    updateDeviceDisplay();
    closeSheet('roomSheet');
    const room = getRooms().find(r => r.id === roomId);
    showToast(`Added to ${room ? room.name : 'room'}`);
  }

  function removeFromRoom() {
    const dr = getDeviceRooms();
    delete dr[deviceId];
    saveDeviceRooms(dr);
    updateDeviceDisplay();
    closeSheet('roomSheet');
    showToast('Removed from room');
  }

  // ── Create Room ──
  function openCreateRoomSheet() {
    createRoomFromManage = false;
    document.getElementById('newRoomName').value = '';
    selectedEmoji = '🏠';
    renderEmojiPicker();
    closeSheet('roomSheet');
    openSheet('createRoomSheet');
    setTimeout(() => document.getElementById('newRoomName').focus(), 300);
  }

  function openCreateRoomFromManage() {
    createRoomFromManage = true;
    document.getElementById('newRoomName').value = '';
    selectedEmoji = '🏠';
    renderEmojiPicker();
    closeSheet('manageRoomsSheet');
    openSheet('createRoomSheet');
    setTimeout(() => document.getElementById('newRoomName').focus(), 300);
  }

  function goBackToRoomSheet() {
    closeSheet('createRoomSheet');
    if (createRoomFromManage) {
      openSheet('manageRoomsSheet');
      renderManageRooms();
    } else {
      openSheet('roomSheet');
      renderRoomOptions();
    }
  }

  function renderEmojiPicker() {
    const picker = document.getElementById('emojiPicker');
    picker.innerHTML = ROOM_EMOJIS.map(e =>
      `<div class="emoji-btn ${e === selectedEmoji ? 'selected' : ''}" onclick="selectEmoji('${e}')">${e}</div>`
    ).join('');
  }

  function selectEmoji(e) {
    selectedEmoji = e;
    renderEmojiPicker();
  }

  function createRoom() {
    const name = document.getElementById('newRoomName').value.trim();
    if (!name) { showToast('Please enter a room name'); return; }
    const rooms = getRooms();
    if (rooms.find(r => r.name.toLowerCase() === name.toLowerCase())) {
      showToast('Room already exists'); return;
    }
    const room = { id: 'room_' + Date.now(), name, emoji: selectedEmoji };
    rooms.push(room);
    saveRooms(rooms);

    if (!createRoomFromManage) {
      const dr = getDeviceRooms();
      dr[deviceId] = room.id;
      saveDeviceRooms(dr);
    }

    updateDeviceDisplay();
    closeSheet('createRoomSheet');
    showToast(`Room "${name}" created`);
  }

  // ── Manage Rooms ──
  function openManageRooms() {
    renderManageRooms();
    openSheet('manageRoomsSheet');
  }

  function renderManageRooms() {
    const rooms = getRooms();
    const list = document.getElementById('manageRoomsList');
    if (rooms.length === 0) {
      list.innerHTML = '<div class="empty-rooms"><i class="fa-solid fa-door-open"></i>No rooms yet.</div>';
      return;
    }
    list.innerHTML = rooms.map(room => {
      const count = getDevicesInRoom(room.id).length;
      return `<div class="sheet-item" style="margin-bottom:8px;">
        <div class="item-icon">${room.emoji || '🏠'}</div>
        <div class="item-body">
          <div class="item-title">${escapeHtml(room.name)}</div>
          <div class="item-sub">${count} device${count!==1?'s':''}</div>
        </div>
        <div style="display:flex;gap:8px;">
          <div class="icon-btn" style="width:34px;height:34px;font-size:13px;" onclick="editRoomPrompt('${room.id}')"><i class="fa-solid fa-pen"></i></div>
          <div class="icon-btn" style="width:34px;height:34px;font-size:13px;color:var(--danger);" onclick="deleteRoom('${room.id}')"><i class="fa-solid fa-trash"></i></div>
        </div>
      </div>`;
    }).join('');
  }

  function editRoomPrompt(roomId) {
    const rooms = getRooms();
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;
    const name = prompt('Rename room:', room.name);
    if (!name || !name.trim()) return;
    room.name = name.trim();
    saveRooms(rooms);
    renderManageRooms();
    updateDeviceDisplay();
    showToast('Room renamed');
  }

  function deleteRoom(roomId) {
    if (!confirm('Delete this room? Devices will be unassigned.')) return;
    let rooms = getRooms();
    rooms = rooms.filter(r => r.id !== roomId);
    saveRooms(rooms);
    const dr = getDeviceRooms();
    Object.keys(dr).forEach(did => { if (dr[did] === roomId) delete dr[did]; });
    saveDeviceRooms(dr);
    renderManageRooms();
    updateDeviceDisplay();
    showToast('Room deleted');
  }

  function updateDeviceDisplay() {
    const name = getDeviceName();
    const room = getDeviceRoom();

    document.getElementById('deviceName').textContent = name;
    document.getElementById('deviceLabelTag').textContent = deviceId;

    // Room badge under device name
    const badge = document.getElementById('deviceRoomBadge');
    const badgeText = document.getElementById('deviceRoomBadgeText');
    if (room) {
      badgeText.textContent = (room.emoji ? room.emoji + ' ' : '') + room.name;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }

    // Legacy hidden span for other JS
    const roomBtnTextEl = document.getElementById('roomBtnText');
    if (roomBtnTextEl) roomBtnTextEl.textContent = room ? room.name : 'Add to Room';
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

