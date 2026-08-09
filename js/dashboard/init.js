  // ── Init ──

  // ── Hero Greeting ──
  function updateHero(){
    const h=new Date().getHours();
    const name=(localStorage.getItem('displayName')||(currentUser?currentUser.email.split('@')[0]:'')).trim();
    let prefix;
    if(h>=5&&h<11) prefix='Morning,';
    else if(h>=11&&h<17) prefix='Good day,';
    else if(h>=17&&h<21) prefix='Evening,';
    else prefix='Night,';
    document.getElementById('greeting').innerHTML=`${prefix}<br><strong>${name||'there'}</strong>`;
  }

  // ── Profile Popover ──
  const PROFILE_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`;
  const CLOSE_ICON   = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

  function setProfileBtnIcon(isOpen){
    const btn=document.getElementById('profileBtn');
    const dot=document.getElementById('profileMqttDot');
    // Remove old icon (first child node that is an SVG)
    const existing=btn.querySelector('svg');
    if(existing) existing.remove();
    btn.insertAdjacentHTML('afterbegin', isOpen ? CLOSE_ICON : PROFILE_ICON);
    if(dot) dot.style.display = isOpen ? 'none' : '';
  }

  function toggleProfilePopover(){
    const pop=document.getElementById('profilePopover');
    const isOpen=pop.classList.contains('open');
    closeAllSheets();
    if(!isOpen){
      pop.classList.add('open');
      document.getElementById('profileOverlay').classList.add('show');
      document.querySelector('.profile-btn-wrap').classList.add('popover-open');
      document.querySelector('.bottom-nav').classList.add('above-overlay');
      setProfileBtnIcon(true);
    } else {
      closeProfilePopover();
    }
  }
  function closeProfilePopover(){
    document.getElementById('profilePopover').classList.remove('open');
    document.getElementById('profileOverlay').classList.remove('show');
    document.querySelector('.profile-btn-wrap').classList.remove('popover-open');
    document.querySelector('.bottom-nav').classList.remove('above-overlay');
    setProfileBtnIcon(false);
  }

  // ── Event Listeners ──
  function setupEventListeners(){
    const overlay=document.getElementById('overlay');
    overlay.addEventListener('click', closeAllSheets);

    document.getElementById('profileOverlay').addEventListener('click', closeProfilePopover);

    // Display name save in popover
    document.getElementById('saveDisplayName').addEventListener('click',function(){
      const val=document.getElementById('displayNameInput').value.trim();
      if(val){
        localStorage.setItem('displayName',val);
        // Only update greeting if on home device view
        if(!inRoomsView && !currentRoomId) updateHero();
        const popName=document.getElementById('popoverDisplayName');
        if(popName) popName.textContent=val;
      }
      this.textContent='✓'; this.classList.add('saved');
      setTimeout(()=>{ this.textContent='Save'; this.classList.remove('saved'); },1800);
    });
    document.getElementById('displayNameInput').addEventListener('keydown',function(e){
      if(e.key==='Enter'){ e.preventDefault(); document.getElementById('saveDisplayName').click(); }
    });

    addHaptic(document.getElementById('sortBtn'), showSortSheet);
    addHaptic(document.getElementById('roomSortBtn'), ()=>{ syncSortSheet(); openSheet('sortSheet'); });
    addHaptic(document.getElementById('refreshItem'), refreshDevices);
    addHaptic(document.getElementById('themeToggleItem'), toggleTheme);
    addHaptic(document.getElementById('layoutItem'), showLayoutSheet);
    addHaptic(document.getElementById('hapticsItem'), showHapticsSheet);
    addHaptic(document.getElementById('logoutItem'), logout);

    document.getElementById('hapticsBack').addEventListener('click', ()=>{ closeAllSheets(); showSettingsSheet(); });
    document.getElementById('sortBack').addEventListener('click', closeAllSheets);
    document.getElementById('layoutBack').addEventListener('click', ()=>{ closeAllSheets(); showSettingsSheet(); });
    document.getElementById('settingsBack').addEventListener('click', closeAllSheets);
    document.getElementById('personalizeBack').addEventListener('click', closeAllSheets);

    document.querySelectorAll('.layout-opt').forEach(r=>{
      addHaptic(r,()=>{ applyLayout(r.dataset.layout); setTimeout(closeAllSheets,280); });
    });

    document.querySelectorAll('.sort-opt').forEach(o=>{
      addHaptic(o,()=>{
        document.querySelectorAll('.sort-opt').forEach(x=>x.classList.remove('active'));
        o.classList.add('active');
        currentSortBy=o.dataset.sort;
        localStorage.setItem('sortBy',currentSortBy);
        updateSortLabel();
        if(currentRoomId) renderRoomDevices(currentRoomId);
        else renderDevices();
        setTimeout(closeAllSheets,280);
      });
    });

    document.getElementById('hapticsIntensity').addEventListener('input',function(){
      updateIntensityDisplay();
      saveHapticsSettings();
      hapticFeedback(parseInt(this.value));
    });
    document.getElementById('hapticsController').addEventListener('change',saveHapticsSettings);
    document.getElementById('hapticsAll').addEventListener('change',saveHapticsSettings);

    const si=document.getElementById('searchInput');
    si.addEventListener('input',e=>{
      searchQuery=e.target.value.toLowerCase();
      document.getElementById('clearSearch').classList.toggle('show',searchQuery.length>0);
      renderDevices();
    });
    document.getElementById('clearSearch').addEventListener('click',()=>{
      si.value=''; searchQuery='';
      document.getElementById('clearSearch').classList.remove('show');
      renderDevices();
    });

    document.querySelectorAll('.room-chip').forEach(c=>{
      c.addEventListener('click',()=>{
        document.querySelectorAll('.room-chip').forEach(x=>x.classList.remove('active'));
        c.classList.add('active');
        currentFilter=c.dataset.filter;
        renderDevices();
      });
    });

    makeHoldTooltip('qcInfoBtn','qcTooltip');
    makeHoldTooltip('rmInfoBtn','rmTooltip');

    // Sync theme from control.html (cross-tab storage event)
    window.addEventListener('storage',(e)=>{
      if(e.key==='theme'||e.key==='appTheme'){
        const t=e.newValue||'dark';
        const root=document.documentElement;
        root.classList.add('theme-transitioning');
        root.setAttribute('data-theme',t);
        localStorage.setItem('appTheme',t);
        localStorage.setItem('theme',t);
        updateThemeLabel();
        // Refresh room hero image for new theme if currently in room detail
        if(currentRoomId){
          const rooms=getRooms();
          const room=rooms.find(r=>r.id===currentRoomId);
          if(room) updateRoomHero(room);
        }
        setTimeout(()=>root.classList.remove('theme-transitioning'), 280);
      }
    });
  }

  function makeHoldTooltip(btnId,tipId){
    let t=null;
    const btn=document.getElementById(btnId);
    const tip=document.getElementById(tipId);
    if(!btn||!tip) return;
    const show=()=>tip.style.display='block';
    const hide=()=>{ clearTimeout(t); tip.style.display='none'; };
    btn.addEventListener('mousedown',e=>{ e.stopPropagation(); t=setTimeout(show,300); });
    btn.addEventListener('touchstart',e=>{ e.stopPropagation(); t=setTimeout(show,300); },{passive:true});
    btn.addEventListener('mouseup',hide);
    btn.addEventListener('mouseleave',hide);
    btn.addEventListener('touchend',hide);
    btn.addEventListener('touchcancel',hide);
    btn.addEventListener('click',e=>e.stopPropagation());
  }

