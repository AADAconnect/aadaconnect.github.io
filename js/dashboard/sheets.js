  // ── Sheet System ──
  const SHEETS=['settingsSheet','hapticsSheet','sortSheet','layoutSheet','personalizeSheet','createRoomSheet','addDeviceToRoomSheet','removeScopeSheet','removeMultiSheet'];
  function openSheet(id){
    document.getElementById('overlay').classList.add('show');
    document.getElementById(id).classList.add('show');
    closeProfilePopover();
  }
  function closeAllSheets(){
    document.getElementById('overlay').classList.remove('show');
    SHEETS.forEach(id=>document.getElementById(id).classList.remove('show'));
    closeDeviceMenu();
  }
  function showSettingsSheet(){ closeAllSheets(); openSheet('settingsSheet'); }
  function showHapticsSheet(){ closeAllSheets(); loadHapticsSettings(); updateIntensityDisplay(); openSheet('hapticsSheet'); }
  function showSortSheet(){ syncSortSheet(); openSheet('sortSheet'); }
  function showLayoutSheet(){
    closeAllSheets();
    const saved=localStorage.getItem('deviceLayout')||'grid';
    document.querySelectorAll('.layout-opt').forEach(r=>{
      r.classList.toggle('active',r.dataset.layout===saved);
      r.querySelector('.sort-check').style.opacity=r.classList.contains('active')?'1':'0';
    });
    openSheet('layoutSheet');
  }
  function syncSortSheet(){
    document.querySelectorAll('.sort-opt').forEach(o=>{
      o.classList.toggle('active',o.dataset.sort===currentSortBy);
    });
  }
  function updateSortLabel(){
    const labels={rank:'Rank',name:'Name',status:'Status',recent:'Recent'};
    const txt=labels[currentSortBy]||'Rank';
    document.getElementById('sortLabel').textContent=txt;
    document.getElementById('roomSortLabel').textContent=txt;
  }

