  // ── Rooms View ──
  const ROOMS_KEY='aada_rooms';
  const DEVICE_ROOMS_KEY='aada_device_rooms';
  const DEVICE_NAMES_KEY='aada_device_names';
  const ROOM_EMOJIS=['🏠','🛋️','🛏️','🍳','🚿','💼','🎮','📚','🌿','💡','🔌','🏋️','🎵','🌙','☀️','❄️'];
  let dashSelectedEmoji='🏠';

  // ── Room Presets ──
  const ROOM_PRESETS = [
    { label: 'Bedroom',     emoji: '🛏️', key: 'bedroom' },
    { label: 'Living Room', emoji: '🛋️', key: 'living_room' },
    { label: 'Dining Room', emoji: '🍴', key: 'dining_room' },
    { label: 'TV Room',     emoji: '📺', key: 'tv_room' },
    { label: 'Kitchen',     emoji: '🍳', key: 'kitchen' },
    { label: 'Study Room',  emoji: '📚', key: 'study_room' },
  ];

  // Room preset → background image paths (theme-aware).
  const ROOM_PRESET_IMAGES = {
    bedroom:     { light: 'assets/roomsBG_pics/bedroom_light.png',     dark: 'assets/roomsBG_pics/bedroom_dark.png'     },
    living_room: { light: 'assets/roomsBG_pics/living_room_light.png', dark: 'assets/roomsBG_pics/living_room_dark.png' },
    dining_room: { light: 'assets/roomsBG_pics/dining_room_light.png', dark: 'assets/roomsBG_pics/dining_room_dark.png' },
    tv_room:     { light: '',                       dark: ''                     },
    kitchen:     { light: 'assets/roomsBG_pics/kitchen_light.png',     dark: 'assets/roomsBG_pics/kitchen_dark.png'     },
    study_room:  { light: 'assets/roomsBG_pics/study_room_light.png',  dark: 'assets/roomsBG_pics/study_room_dark.png'  },
  };

  // Fuzzy name → preset key resolver.
  // Normalises the room name (lowercase, collapse spaces/hyphens/underscores)
  // and maps common typed variants to the correct preset key.
  const NAME_TO_PRESET_MAP = [
    { key: 'bedroom',     tokens: ['bedroom',     'bed room',    'bed'                      ] },
    { key: 'living_room', tokens: ['living room', 'livingroom',  'living',  'lounge'        ] },
    { key: 'dining_room', tokens: ['dining room', 'diningroom',  'dining'                   ] },
    { key: 'kitchen',     tokens: ['kitchen',     'kitchenette'                              ] },
    { key: 'study_room',  tokens: ['study room',  'studyroom',   'study',   'office', 'home office'] },
    { key: 'tv_room',     tokens: ['tv room',     'tvroom',      'tv',      'media room', 'mediaroom'] },
  ];
  function resolvePresetFromName(name){
    if(!name) return null;
    const n = name.toLowerCase().replace(/[-_]+/g,' ').trim();
    for(const entry of NAME_TO_PRESET_MAP){
      if(entry.tokens.some(t => n === t || n.startsWith(t+' ') || n.endsWith(' '+t))) return entry.key;
    }
    return null;
  }

  let selectedPresetKey = null;

  function getRooms(){ try{ return JSON.parse(localStorage.getItem(ROOMS_KEY)||'[]'); }catch{ return []; } }
  function saveRooms(rooms){ localStorage.setItem(ROOMS_KEY,JSON.stringify(rooms)); }
  function getDeviceRooms(){ try{ return JSON.parse(localStorage.getItem(DEVICE_ROOMS_KEY)||'{}'); }catch{ return {}; } }
  function getDeviceNames(){ try{ return JSON.parse(localStorage.getItem(DEVICE_NAMES_KEY)||'{}'); }catch{ return {}; } }
  function getDevicesInRoom(roomId){ const dr=getDeviceRooms(); return Object.entries(dr).filter(([,rid])=>rid===roomId).map(([did])=>did); }

  let inRoomsView=false;
  let currentRoomId=null;

  function showRoomsView(){
    inRoomsView=true;
    currentRoomId=null;
    // Clear any room hero background left over from an open room detail
    const _hdr=document.querySelector('#homeScreen .header');
    if(_hdr){ _hdr.style.backgroundImage=''; _hdr.style.backgroundSize=''; _hdr.style.backgroundPosition=''; _hdr.style.backgroundRepeat=''; _hdr.style.minHeight=''; }
    // toggle nav active
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    document.getElementById('navRooms').classList.add('active');
    document.getElementById('navAdd').classList.add('nav-disabled');
    const greetingEl=document.getElementById('greeting');
    if(greetingEl) greetingEl.innerHTML='Your<br><strong>Rooms</strong>';
    // hide device grid elements
    document.getElementById('searchWrap').classList.remove('visible');
    document.querySelector('.room-scroll').style.display='none';
    document.querySelector('.sort-row').style.display='none';
    document.getElementById('deviceGrid').style.display='none';
    // hide room detail
    document.getElementById('roomDetailSortRow').style.display='none';
    document.getElementById('roomDeviceGrid').style.display='none';
    // show rooms list
    document.getElementById('roomsSortRow').style.display='flex';
    document.getElementById('roomsView').classList.add('active');
    document.getElementById('profileBtnWrap').style.display='none';
    (function(){
      const img=document.getElementById('allRoomsImg');
      const hdr=document.querySelector('#homeScreen .header');
      img.style.display='';
      // Size after layout settles so we read the true rendered header height
      requestAnimationFrame(()=>{
        // Constrain to inner content area (subtract top 32px + bottom 20px padding), then add a small inset
        const h=Math.max(0, hdr.offsetHeight - 32 - 20 - 8);
        img.style.height=h+'px';
        img.style.width='auto';
        img.style.maxWidth='58%';
        // Push away from the edges by the header's right padding
        img.style.top='32px';
        img.style.right='24px';
      });
    })();
    renderRoomsView();
  }

  function showDeviceView(){
    inRoomsView=false;
    currentRoomId=null;
    // Clear room header background image
    const header=document.querySelector('#homeScreen .header');
    if(header){ header.style.backgroundImage=''; header.style.backgroundSize=''; header.style.backgroundPosition=''; header.style.backgroundRepeat=''; header.style.minHeight=''; }
    document.getElementById('profileBtnWrap').style.display='';
    const _img=document.getElementById('allRoomsImg'); _img.style.display='none'; _img.style.height=''; _img.style.width=''; _img.style.maxWidth='';
    // Restore sub-greeting
    const subEl=document.getElementById('subGreeting');
    if(subEl) subEl.textContent='AADAconnect';
    // Restore normal greeting
    updateHero();
    document.getElementById('navAdd').classList.remove('nav-disabled');
    document.querySelector('.room-scroll').style.display='';
    document.querySelector('.sort-row').style.display='';
    document.getElementById('deviceGrid').style.display='';
    document.getElementById('roomsSortRow').style.display='none';
    document.getElementById('roomDetailSortRow').style.display='none';
    document.getElementById('roomDeviceGrid').style.display='none';
    document.getElementById('roomsView').classList.remove('active');
  }

  // ── Room Header Background Image ──
  // Sets the header's background-image to a gradient+photo composite when
  // a preset room with an assigned image is opened. Clears it on exit.
  function updateRoomHero(room){
    const header=document.querySelector('#homeScreen .header');
    if(!header) return;

    const clearHero=()=>{
      header.style.backgroundImage='';
      header.style.backgroundSize='';
      header.style.backgroundPosition='';
      header.style.backgroundRepeat='';
      header.style.minHeight='';
    };

    if(!room||(!room.preset&&!room.name)){ clearHero(); return; }
    const presetKey = room.preset || resolvePresetFromName(room.name);
    const images=ROOM_PRESET_IMAGES[presetKey];
    if(!images){ clearHero(); return; }
    const theme=document.documentElement.getAttribute('data-theme')||'dark';
    const src=theme==='light'?images.light:images.dark;
    if(!src){ clearHero(); return; }

    // Set min-height to match 16:9 ratio of the container width so the full image is visible
    const containerW=header.offsetWidth||Math.min(window.innerWidth,430);
    header.style.minHeight=Math.round(containerW*(9/16))+'px';

    // Gradient layer: fades from transparent at top to bg colour at bottom
    const gradBg=theme==='light'?'rgba(242,242,247,1)':'rgba(0,0,0,1)';
    // First layer (on top) = gradient fade; second layer = room photo sized to show full 16:9 image
    header.style.backgroundImage=`linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 55%, ${gradBg} 100%), url('${src}')`;
    header.style.backgroundSize='100% 100%, 100% 100%';
    header.style.backgroundPosition='center, center';
    header.style.backgroundRepeat='no-repeat, no-repeat';
  }

  function openRoomDetail(roomId){
    currentRoomId=roomId;
    const rooms=getRooms();
    const room=rooms.find(r=>r.id===roomId);
    if(!room) return;
    // hide rooms list
    document.getElementById('roomsSortRow').style.display='none';
    document.getElementById('roomsView').classList.remove('active');
    document.getElementById('profileBtnWrap').style.display='';
    const _img=document.getElementById('allRoomsImg'); _img.style.display='none'; _img.style.height=''; _img.style.width=''; _img.style.maxWidth='';
    // sub-greeting → AADAconnect (default); main greeting → bold room name (no emoji)
    const subEl=document.getElementById('subGreeting');
    if(subEl) subEl.textContent='AADAconnect';
    const greetingEl=document.getElementById('greeting');
    if(greetingEl) greetingEl.innerHTML=`<strong>${escapeHtml(room.name)}</strong>`;
    // show room detail sort row
    document.getElementById('roomDetailSortRow').style.display='flex';
    document.getElementById('roomDeviceGrid').style.display='';
    // show hero image if this is a preset room with an image
    updateRoomHero(room);
    renderRoomDevices(roomId);
  }

  function backToRooms(){
    currentRoomId=null;
    // Clear room header background image
    const header=document.querySelector('#homeScreen .header');
    if(header){ header.style.backgroundImage=''; header.style.backgroundSize=''; header.style.backgroundPosition=''; header.style.backgroundRepeat=''; header.style.minHeight=''; }
    // Restore sub-greeting
    const subEl=document.getElementById('subGreeting');
    if(subEl) subEl.textContent='AADAconnect';
    // Restore "Your Rooms" greeting
    const greetingEl=document.getElementById('greeting');
    if(greetingEl) greetingEl.innerHTML='Your<br><strong>Rooms</strong>';
    document.getElementById('roomDetailSortRow').style.display='none';
    document.getElementById('roomDeviceGrid').style.display='none';
    document.getElementById('roomsSortRow').style.display='flex';
    document.getElementById('roomsView').classList.add('active');
    document.getElementById('profileBtnWrap').style.display='none';
    (function(){
      const img=document.getElementById('allRoomsImg');
      const hdr=document.querySelector('#homeScreen .header');
      img.style.display='';
      // Size after layout settles so we read the true rendered header height
      requestAnimationFrame(()=>{
        // Constrain to inner content area (subtract top 32px + bottom 20px padding), then add a small inset
        const h=Math.max(0, hdr.offsetHeight - 32 - 20 - 8);
        img.style.height=h+'px';
        img.style.width='auto';
        img.style.maxWidth='58%';
        // Push away from the edges by the header's right padding
        img.style.top='32px';
        img.style.right='24px';
      });
    })();
    renderRoomsView();
  }

  function renderRoomDevices(roomId){
    const grid=document.getElementById('roomDeviceGrid');
    const firstRects=captureCardRects(grid);
    const layout=localStorage.getItem('deviceLayout')||'grid';
    grid.className=`device-grid layout-${layout}`;

    const devIds=getDevicesInRoom(roomId);
    if(devIds.length===0){
      grid.innerHTML=`<div class="state-block">
        <div class="state-icon"><i class="fa-solid fa-plug-circle-plus"></i></div>
        <div class="state-title">No Devices in This Room</div>
        <div class="state-sub">Assign devices to this room from the device controller</div>
      </div>`;
      return;
    }

    let list=devices.filter(d=>devIds.includes(d.device_id));
    list=sortDevices(list);

    if(list.length===0){
      grid.innerHTML=`<div class="state-block">
        <div class="state-icon"><i class="fa-solid fa-plug-circle-plus"></i></div>
        <div class="state-title">No Devices in This Room</div>
        <div class="state-sub">Assign devices to this room from the device controller</div>
      </div>`;
      return;
    }

    const frag=document.createDocumentFragment();
    const qcEnabled=localStorage.getItem('quickControl')==='true';
    const deviceNames=getDeviceNames();

    list.forEach(device=>{
      const msg=deviceOnlineStatus[device.device_id]||'offline';
      const isOnline=!(msg==='offline'||msg==='Checking...');
      const isChecking=msg==='Checking...';
      const displayName=deviceNames[device.device_id]||device.device_id;
      const knownPower=devicePowerStatus[device.device_id]||null;
      const powerLabel=(isChecking||isOnline)?'':(knownPower==='ON'?' (ON)':knownPower==='OFF'?' (OFF)':'');

      const card=document.createElement('div');
      let cls='device-card room-device-card';
      if(isOnline) cls+=' online';
      else if(isChecking) cls+=' checking';
      card.className=cls;
      card.dataset.deviceId=device.device_id;

      if(qcEnabled){
        const knownState=devicePowerStatus[device.device_id]||null;
        const isChecked=knownState==='ON';
        const isDisabled=!isOnline;
        if(isChecked) card.classList.add('power-on');
        card.innerHTML=`
          <div class="d-header">
            <div class="d-info">
              <div class="d-name" title="${device.device_id}">${displayName}</div>
              <div class="d-status-row"><span class="card-status-dot"></span><div class="d-state">${msg}${powerLabel}</div></div>
            </div>
            <div class="d-more-btn" onclick="event.stopPropagation(); openDeviceMenu(event,'${device.device_id}')"><i class="fa-solid fa-ellipsis-vertical"></i></div>
          </div>
          <div class="d-bottom has-toggle no-icon">
            <label class="card-toggle" onclick="handleToggleClick(event,'${device.device_id}',${isDisabled})">
              <input type="checkbox" ${isChecked?'checked':''} ${isDisabled?'disabled':''}
                onchange="quickToggleDevice('${device.device_id}',this)">
              <div class="card-toggle-track"><i class="fa-solid fa-power-off"></i></div>
            </label>
          </div>
          <img src="assets/device_pics/1/controller/device101.png" alt="" class="d-model-large" draggable="false">`;
      } else {
        card.innerHTML=`
          <div class="d-header">
            <div class="d-info">
              <div class="d-name" title="${device.device_id}">${displayName}</div>
              <div class="d-status-row"><span class="card-status-dot"></span><div class="d-state">${msg}${powerLabel}</div></div>
            </div>
            <div class="d-more-btn" onclick="event.stopPropagation(); openDeviceMenu(event,'${device.device_id}')"><i class="fa-solid fa-ellipsis-vertical"></i></div>
          </div>
          <img src="assets/device_pics/1/controller/device101.png" alt="" class="d-model-large centered" draggable="false">`;
      }

      addHaptic(card,()=>openDeviceControl(device.device_id));
      addLongPress(card,(e)=>openDeviceMenu({currentTarget:card},device.device_id));
      frag.appendChild(card);
    });

    grid.innerHTML='';
    grid.appendChild(frag);
    stampBentoCount(grid);
    animateCardMotion(grid,firstRects);
  }

  function renderRoomsView(){
    const rooms=getRooms();
    const container=document.getElementById('roomsView');
    if(rooms.length===0){
      container.innerHTML=`<div class="rooms-empty">
        <div class="rooms-empty-icon"><i class="fa-solid fa-door-open"></i></div>
        <div class="state-title">No Rooms Yet</div>
        <div class="state-sub">Tap "Add Room" to create your first room and organize your devices</div>
      </div>`;
      return;
    }
    container.innerHTML=rooms.map(room=>{
      const allDevIds=getDevicesInRoom(room.id);
      // Only count devices that still exist in the live device list
      const liveDeviceIds=new Set(devices.map(d=>d.device_id));
      const devIds=allDevIds.filter(did=>liveDeviceIds.has(did));
      const count=devIds.length;
      const onlineCount=devIds.filter(did=>deviceOnlineStatus[did]&&deviceOnlineStatus[did]!=='offline'&&deviceOnlineStatus[did]!=='Checking...').length;
      return `<div class="room-card" id="rc_${room.id}">
        <div class="room-card-emoji" onclick="openRoomDetail('${room.id}')">${room.emoji||'🏠'}</div>
        <div class="room-card-info" onclick="openRoomDetail('${room.id}')">
          <div class="room-card-name">${escapeHtml(room.name)}</div>
          <div class="room-card-sub">${count} device${count!==1?'s':''} · ${onlineCount} online</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="room-delete-btn" id="rdel_${room.id}" onclick="confirmRemoveRoom(event,'${room.id}','${escapeHtml(room.name).replace(/'/g,"\\'")}')">
            <i class="fa-solid fa-trash-can"></i>
          </button>
          <i class="fa-solid fa-chevron-right" onclick="openRoomDetail('${room.id}')" style="color:var(--text-tertiary);font-size:12px;cursor:pointer;"></i>
        </div>
      </div>`;
    }).join('');
  }

  let pendingRemoveRoomId=null, pendingRemoveRoomName=null;

  function confirmRemoveRoom(e, roomId, roomName){
    e.stopPropagation();
    pendingRemoveRoomId=roomId;
    pendingRemoveRoomName=roomName;
    const body=document.getElementById('removeRoomConfirmBody');
    if(body) body.textContent=`"${roomName}" will be deleted. Its devices will not be removed.`;
    document.getElementById('removeRoomConfirmOverlay').classList.add('visible');
  }

  function closeRemoveRoomConfirm(){
    document.getElementById('removeRoomConfirmOverlay').classList.remove('visible');
    pendingRemoveRoomId=null;
    pendingRemoveRoomName=null;
  }

  function executeRemoveRoom(){
    if(!pendingRemoveRoomId){ closeRemoveRoomConfirm(); return; }
    removeRoom(pendingRemoveRoomId, pendingRemoveRoomName);
    closeRemoveRoomConfirm();
  }

  function removeRoom(roomId, roomName){
    const rooms=getRooms().filter(r=>r.id!==roomId);
    saveRooms(rooms);
    // unassign devices from this room
    const dr=getDeviceRooms();
    Object.keys(dr).forEach(did=>{ if(dr[did]===roomId) delete dr[did]; });
    localStorage.setItem(DEVICE_ROOMS_KEY, JSON.stringify(dr));
    renderRoomsView();
    showToast('"'+roomName+'" removed');
  }

  function openCreateRoomFromDashboard(){
    dashSelectedEmoji='🏠';
    selectedPresetKey=null;
    document.getElementById('newRoomNameInput').value='';
    renderDashEmojiPicker();
    renderRoomPresets();
    openSheet('createRoomSheet');
    setTimeout(()=>document.getElementById('newRoomNameInput').focus(),300);
  }

  function renderDashEmojiPicker(){
    const picker=document.getElementById('dashEmojiPicker');
    picker.innerHTML=ROOM_EMOJIS.map(e=>
      `<div onclick="selectDashEmoji('${e}')" style="width:40px;height:40px;border-radius:var(--radius-sm);
       background:${e===dashSelectedEmoji?'rgba(10,132,255,0.15)':'var(--surface-item)'};
       border:1px solid ${e===dashSelectedEmoji?'rgba(10,132,255,0.4)':'var(--border)'};
       display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;transition:all 0.15s;">${e}</div>`
    ).join('');
  }

  function selectDashEmoji(e){ dashSelectedEmoji=e; renderDashEmojiPicker(); }

  // ── Room Preset Chips ──
  function renderRoomPresets(){
    const scroll=document.getElementById('roomPresetScroll');
    if(!scroll) return;
    scroll.innerHTML=ROOM_PRESETS.map(p=>
      `<button class="room-preset-chip${selectedPresetKey===p.key?' selected':''}"
        onclick="selectRoomPreset('${p.key}','${p.label}','${p.emoji}')">
        <span>${p.emoji}</span><span>${p.label}</span>
      </button>`
    ).join('');
  }

  function selectRoomPreset(key, label, emoji){
    selectedPresetKey=key;
    document.getElementById('newRoomNameInput').value=label;
    // map emoji string to first matching emoji in ROOM_EMOJIS or fallback
    const match=ROOM_EMOJIS.find(e=>e===emoji)||emoji;
    dashSelectedEmoji=match;
    renderDashEmojiPicker();
    renderRoomPresets();
  }

  // Clear preset selection when the user manually edits the name
  function onRoomNameInput(){
    const val=document.getElementById('newRoomNameInput').value;
    const matchedPreset=ROOM_PRESETS.find(p=>p.label===val);
    if(!matchedPreset && selectedPresetKey){
      selectedPresetKey=null;
      renderRoomPresets();
    }
  }

  function createRoomFromDashboard(){
    const name=document.getElementById('newRoomNameInput').value.trim();
    if(!name){ alert('Please enter a room name'); return; }
    const rooms=getRooms();
    if(rooms.find(r=>r.name.toLowerCase()===name.toLowerCase())){ alert('Room already exists'); return; }
    const room={id:'room_'+Date.now(),name,emoji:dashSelectedEmoji,preset:selectedPresetKey||null};
    rooms.push(room);
    saveRooms(rooms);
    closeAllSheets();
    renderRoomsView();
    showToast('Room "'+name+'" created');
  }

