  // ── Add Device to Room ──
  let addDeviceToRoomSelected = new Set();

  function openAddDeviceToRoomSheet(){
    if(!currentRoomId) return;
    addDeviceToRoomSelected = new Set();
    renderAddDeviceList();
    openSheet('addDeviceToRoomSheet');
  }

  function renderAddDeviceList(){
    const list = document.getElementById('addDeviceList');
    const confirmBtn = document.getElementById('addDeviceConfirmBtn');
    const deviceNames = getDeviceNames();
    const dr = getDeviceRooms();
    const rooms = getRooms();
    const count = addDeviceToRoomSelected.size;

    if(devices.length === 0){
      list.innerHTML = `<div style="text-align:center;padding:40px 0;color:var(--text-secondary);font-size:0.85rem;font-weight:500;">No devices found</div>`;
      confirmBtn.style.display='none';
      return;
    }

    list.innerHTML = devices.map(d => {
      const displayName = deviceNames[d.device_id] || d.device_id;
      const assignedRoom = dr[d.device_id];
      const isInThisRoom = assignedRoom === currentRoomId;
      const isInOtherRoom = assignedRoom && !isInThisRoom;
      const otherRoomObj = isInOtherRoom ? rooms.find(r=>r.id===assignedRoom) : null;
      const isSelected = addDeviceToRoomSelected.has(d.device_id);
      const msg = deviceOnlineStatus[d.device_id] || 'offline';
      const isOnline = msg !== 'offline' && msg !== 'Checking...';

      let statusBadge = '';
      if(isInThisRoom) statusBadge = `<span style="font-size:0.7rem;font-weight:700;color:var(--online);background:rgba(48,209,88,0.12);border:1px solid rgba(48,209,88,0.3);border-radius:100px;padding:2px 8px;flex-shrink:0;">In this room</span>`;
      else if(isInOtherRoom && otherRoomObj) statusBadge = `<span style="font-size:0.7rem;font-weight:700;color:var(--text-secondary);background:var(--surface-secondary);border:1px solid var(--border);border-radius:100px;padding:2px 8px;flex-shrink:0;">${otherRoomObj.emoji||''} ${escapeHtml(otherRoomObj.name)}</span>`;

      return `<div class="sheet-item" id="adi_${d.device_id}" onclick="selectDeviceForRoom('${d.device_id}')"
        style="${isSelected?'background:rgba(10,132,255,0.1);border-color:rgba(10,132,255,0.35);':''}${isInThisRoom?'opacity:0.55;pointer-events:none;':''}">
        <div class="item-icon" style="${isOnline?'background:rgba(48,209,88,0.12);border-color:rgba(48,209,88,0.3);color:var(--online);':''}">
          <i class="fa-solid fa-plug-circle-bolt"></i>
        </div>
        <div class="item-body">
          <div class="item-title" style="${isSelected?'color:var(--active-blue);':''}">${escapeHtml(displayName)}</div>
          <div class="item-sub">${isOnline?msg:'offline'}</div>
        </div>
        ${statusBadge}
        <div style="width:20px;height:20px;border-radius:50%;border:2px solid ${isSelected?'var(--active-blue)':'var(--border-strong)'};background:${isSelected?'var(--active-blue)':'transparent'};display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all 0.15s;">
          ${isSelected?'<i class="fa-solid fa-check" style="color:#fff;font-size:0.6rem;"></i>':''}
        </div>
      </div>`;
    }).join('');

    if(count > 0){
      confirmBtn.style.display = 'block';
      confirmBtn.textContent = `Add ${count} Device${count > 1 ? 's' : ''}`;
    } else {
      confirmBtn.style.display = 'none';
    }
  }

  function selectDeviceForRoom(deviceId){
    if(addDeviceToRoomSelected.has(deviceId)){
      addDeviceToRoomSelected.delete(deviceId);
    } else {
      addDeviceToRoomSelected.add(deviceId);
    }
    renderAddDeviceList();
  }

  function confirmAddDeviceToRoom(){
    if(addDeviceToRoomSelected.size === 0 || !currentRoomId) return;
    const dr = getDeviceRooms();
    addDeviceToRoomSelected.forEach(id => { dr[id] = currentRoomId; });
    localStorage.setItem(DEVICE_ROOMS_KEY, JSON.stringify(dr));
    const count = addDeviceToRoomSelected.size;
    closeAllSheets();
    renderRoomDevices(currentRoomId);
    showToast(count === 1 ? '"'+(getDeviceNames()[[...addDeviceToRoomSelected][0]] || [...addDeviceToRoomSelected][0])+'" added to room' : count+' devices added to room');
    addDeviceToRoomSelected = new Set();
  }

