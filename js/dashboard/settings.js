  // ── Theme ──
  function toggleTheme(){
    const root=document.documentElement;
    const isDark=root.getAttribute('data-theme')==='dark';
    const next=isDark?'light':'dark';
    root.classList.add('theme-transitioning');
    root.setAttribute('data-theme', next);
    localStorage.setItem('appTheme', next);
    localStorage.setItem('theme', next); // sync with control file
    updateThemeLabel();
    // Refresh room hero image for new theme if currently in room detail
    if(currentRoomId){
      const rooms=getRooms();
      const room=rooms.find(r=>r.id===currentRoomId);
      if(room) updateRoomHero(room);
    }
    closeAllSheets();
    setTimeout(()=>root.classList.remove('theme-transitioning'), 280);
  }
  function loadTheme(){
    // Read from either key (control uses 'theme', dashboard uses 'appTheme')
    const saved=localStorage.getItem('appTheme')||localStorage.getItem('theme')||'dark';
    document.documentElement.setAttribute('data-theme',saved);
    localStorage.setItem('appTheme',saved);
    localStorage.setItem('theme',saved);
    updateThemeLabel();
  }
  function updateThemeLabel(){
    const isDark=document.documentElement.getAttribute('data-theme')==='dark';
    const lbl=document.getElementById('themeModeLabel');
    if(lbl) lbl.textContent=isDark?'Light Mode':'Dark Mode';
  }

  // ── Layout ──
  // Stamp data-count on bento grids so CSS can apply count-aware layouts.
  function stampBentoCount(grid){
    if(!grid) return;
    const cards=grid.querySelectorAll('.device-card');
    const n=cards.length;
    grid.dataset.count=n<=6?String(n):'6+';
    const isBento=grid.classList.contains('layout-bento');
    const heroCount=[1,3,5].includes(n)||(n>=6);
    cards.forEach((card,i)=>{
      if(isBento && i===0 && heroCount){
        card.classList.add('bento-hero');
        // Move the device image to be the FIRST child so CSS grid
        // auto-places it in column 1, and d-header/d-bottom follow in column 2.
        const img=card.querySelector('.d-model-large');
        if(img && card.firstChild!==img) card.insertBefore(img,card.firstChild);
      } else {
        card.classList.remove('bento-hero');
        // Restore image to last position for normal cards (absolute positioning).
        const img=card.querySelector('.d-model-large');
        if(img && card.lastChild!==img) card.appendChild(img);
      }
    });
  }

  function applyLayout(layout){
    const grid=document.getElementById('deviceGrid');
    grid.className=`device-grid layout-${layout}`;
    stampBentoCount(grid);
    const roomGrid=document.getElementById('roomDeviceGrid');
    roomGrid.className=`device-grid layout-${layout}`;
    stampBentoCount(roomGrid);
    const labels={grid:'Grid — 2-column tiles',list:'List — Full-width rows',bento:'Bento — First card spans full',compact:'Compact — 3-column dense'};
    const sub=document.getElementById('layoutSubtitle');
    if(sub) sub.textContent=labels[layout]||'Choose layout';
    localStorage.setItem('deviceLayout',layout);
    document.querySelectorAll('.layout-opt').forEach(r=>{
      r.classList.toggle('active',r.dataset.layout===layout);
      r.querySelector('.sort-check').style.opacity=r.classList.contains('active')?'1':'0';
    });
    if(currentRoomId) renderRoomDevices(currentRoomId);
  }
  function loadLayout(){ applyLayout(localStorage.getItem('deviceLayout')||'grid'); }

  // ── Search ──
  function goHome(){
    if(inRoomsView){ showDeviceView(); }
    const wrap=document.getElementById('searchWrap');
    if(wrap.classList.contains('visible')){
      wrap.classList.remove('visible');
      document.getElementById('searchInput').value='';
      searchQuery='';
      renderDevices();
    }
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    document.getElementById('navHome').classList.add('active');
  }
  function toggleSearch(){
    if(inRoomsView){ showDeviceView(); }
    const wrap=document.getElementById('searchWrap');
    const visible=wrap.classList.toggle('visible');
    // toggle nav active state
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    if(visible){
      document.getElementById('navSearch').classList.add('active');
      document.getElementById('searchInput').focus();
    } else {
      document.getElementById('navHome').classList.add('active');
      document.getElementById('searchInput').value=''; searchQuery=''; renderDevices();
    }
  }

  // ── Haptics ──
  function loadHapticsSettings(){
    const hcVal=localStorage.getItem('hapticsController');
    document.getElementById('hapticsController').checked=(hcVal===null)?true:(hcVal==='true');
    document.getElementById('hapticsAll').checked=localStorage.getItem('hapticsAll')==='true';
    document.getElementById('hapticsIntensity').value=localStorage.getItem('hapticsIntensity')||'50';
  }
  function saveHapticsSettings(){
    localStorage.setItem('hapticsController',document.getElementById('hapticsController').checked);
    localStorage.setItem('hapticsAll',document.getElementById('hapticsAll').checked);
    localStorage.setItem('hapticsIntensity',document.getElementById('hapticsIntensity').value);
  }
  function updateIntensityDisplay(){
    document.getElementById('intensityValue').textContent=document.getElementById('hapticsIntensity').value+'ms';
  }

  // ── Personalize Sheet ──
  function openPersonalizeSheet(){
    closeAllSheets();
    closeProfilePopover();
    const saved=localStorage.getItem('colorPreset')||'dynamic';
    document.querySelectorAll('.swatch').forEach(s=>{
      s.classList.toggle('active',s.dataset.preset===saved);
    });
    document.getElementById('customColorPanel').style.display=saved==='custom'?'block':'none';
    openSheet('personalizeSheet');
  }

