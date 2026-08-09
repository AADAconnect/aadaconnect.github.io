  // ── Stats ──
  function updateStats(){
    const total=devices.length;
    const online=devices.filter(d=>{
      const s=deviceOnlineStatus[d.device_id];
      return s&&s!=='offline'&&s!=='Checking...';
    }).length;
    document.getElementById('chipTotal').textContent=total;
    document.getElementById('chipOnline').textContent=online;
    document.getElementById('chipOffline').textContent=total-online;
  }

  // ── Sort & Filter ──
  function sortDevices(list){
    const s=[...list];
    switch(currentSortBy){
      case 'name': s.sort((a,b)=>a.device_id.localeCompare(b.device_id)); break;
      case 'status':
        const on=s.filter(d=>deviceOnlineStatus[d.device_id]!=='offline'&&deviceOnlineStatus[d.device_id]!=='Checking...');
        const off=s.filter(d=>deviceOnlineStatus[d.device_id]==='offline'||deviceOnlineStatus[d.device_id]==='Checking...');
        return [...on,...off];
      case 'recent': s.reverse(); break;
      default: s.sort((a,b)=>a.device_rank-b.device_rank);
    }
    return s;
  }
  function filterDevices(list){
    let f=list;
    if(searchQuery){
      const names=getDeviceNames();
      f=f.filter(d=>{
        const displayName=(names[d.device_id]||d.device_id).toLowerCase();
        return d.device_id.toLowerCase().includes(searchQuery)||displayName.includes(searchQuery);
      });
    }
    if(currentFilter==='online') f=f.filter(d=>deviceOnlineStatus[d.device_id]!=='offline'&&deviceOnlineStatus[d.device_id]!=='Checking...');
    else if(currentFilter==='offline') f=f.filter(d=>deviceOnlineStatus[d.device_id]==='offline'||deviceOnlineStatus[d.device_id]==='Checking...');
    return f;
  }

  // ── Card Motion: staggered entrance + FLIP reorder ──
  // captureCardRects() snapshots each visible card's on-screen position (keyed by
  // device id) right before the grid is rebuilt. animateCardMotion() compares that
  // snapshot against the freshly-rendered DOM: cards not seen before play a gentle
  // staggered fade/slide-in; cards that already existed but landed in a new slot
  // (e.g. after a sort/filter/layout change) are smoothly slid from their old spot
  // to their new one using the FLIP technique (transform-only, GPU accelerated).
  function captureCardRects(grid){
    const map=new Map();
    if(!grid) return map;
    grid.querySelectorAll('.device-card[data-device-id]').forEach(el=>{
      map.set(el.dataset.deviceId, el.getBoundingClientRect());
    });
    return map;
  }

  function animateCardMotion(grid, firstRects){
    if(!grid) return;
    const reduceMotion=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards=grid.querySelectorAll('.device-card[data-device-id]');
    if(reduceMotion || !cards.length) return;

    let enterIndex=0;
    const toFlip=[];

    cards.forEach(card=>{
      const id=card.dataset.deviceId;
      const first=firstRects.get(id);

      if(!first){
        // brand new card in this render pass — staggered reveal
        card.style.setProperty('--enter-delay',`${Math.min(enterIndex*32,260)}ms`);
        card.classList.add('card-enter');
        enterIndex++;
        card.addEventListener('animationend',function done(e){
          if(e.target!==card) return;
          card.classList.remove('card-enter');
          card.style.removeProperty('--enter-delay');
          card.removeEventListener('animationend',done);
        });
        return;
      }

      const last=card.getBoundingClientRect();
      const dx=first.left-last.left;
      const dy=first.top-last.top;
      if(Math.abs(dx)>0.5 || Math.abs(dy)>0.5){
        toFlip.push({card,dx,dy});
      }
    });

    if(!toFlip.length) return;

    // INVERT — jump each moved card back to where it used to be, with no transition
    toFlip.forEach(item=>{
      item.token=++flipTokenSeq;
      item.card._flipToken=item.token;
      item.card.classList.add('card-flipping');
      item.card.style.transition='none';
      item.card.style.transform=`translate(${item.dx}px, ${item.dy}px)`;
    });

    // force layout so the inverted position is committed before we animate away from it
    void grid.offsetHeight;

    // PLAY — animate every moved card back to its natural (final) position
    requestAnimationFrame(()=>{
      toFlip.forEach(({card})=>{
        card.style.transition=`transform var(--card-flip-duration) var(--card-ease)`;
        card.style.transform='';
      });
      toFlip.forEach(({card,token})=>{
        const cleanup=()=>{
          // if a newer flip has since claimed this card, let that one finish instead
          if(card._flipToken!==token) return;
          card.style.transition='';
          card.classList.remove('card-flipping');
        };
        const onEnd=(e)=>{
          if(e.propertyName!=='transform'||e.target!==card) return;
          card.removeEventListener('transitionend',onEnd);
          cleanup();
        };
        card.addEventListener('transitionend',onEnd);
        // safety net in case transitionend never fires (backgrounded tab, etc.)
        setTimeout(cleanup,600);
      });
    });
  }

  // ── Render Devices ──
  function renderDevices(){
    if(renderTimeout) clearTimeout(renderTimeout);
    renderTimeout=setTimeout(()=>{
      const grid=document.getElementById('deviceGrid');
      const firstRects=captureCardRects(grid);
      const layout=localStorage.getItem('deviceLayout')||'grid';
      grid.className=`device-grid layout-${layout}`;
      updateStats();

      if(devices.length===0){
        const isConnected=mqttClient&&mqttClient.connected;
        if(!isConnected||!deviceListReceived){
          grid.innerHTML=`
            <div class="state-block" style="padding:32px 20px;">
              <div class="spinner"></div>
              <div class="state-title" style="margin-top:18px;">Connecting…</div>
              <div class="state-sub">Reaching your smart home</div>
            </div>`;
        } else {
          grid.innerHTML=`
            <div class="state-block" style="padding:16px 20px 32px;gap:0;">
              <div style="user-select:none;line-height:0;" oncontextmenu="return false;">
                <img src="assets/dashboard_alert.png" alt="" draggable="false" style="width:240px;height:240px;object-fit:contain;display:block;pointer-events:none;-webkit-user-drag:none;margin-bottom:-55px;">
              </div>
              <div class="state-title" style="margin-top:6px;">No Devices Found</div>
              <div class="state-sub" style="margin-top:4px;">Tap the + button to add your first smart device</div>
            </div>`;
        }
        return;
      }

      let list=filterDevices(devices);
      list=sortDevices(list);

      if(list.length===0){
        grid.innerHTML=`
          <div class="state-block">
            <div class="state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
            <div class="state-title">No Matches</div>
            <div class="state-sub">Try adjusting your search or filter</div>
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
        let cls='device-card';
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
      updateStats();
      animateCardMotion(grid,firstRects);
    },80);
  }

