  // ── Device Card Three-Dot Menu ──
  let deviceMenuTargetId=null;

  function openDeviceMenu(evt,deviceId){
    deviceMenuTargetId=deviceId;
    const btn=evt.currentTarget;
    const pop=document.getElementById('deviceMenuPopover');
    const overlay=document.getElementById('deviceMenuOverlay');

    // Populate header with display name and raw device ID
    const _names=getDeviceNames();
    const displayName=_names[deviceId]||deviceId;
    const nameEl=document.getElementById('deviceMenuHeaderName');
    const idEl=document.getElementById('deviceMenuHeaderId');
    if(nameEl) nameEl.textContent=displayName;
    if(idEl) idEl.textContent=deviceId;

    const rect=btn.getBoundingClientRect();

    // Force reflow so offsetWidth/offsetHeight reflect the new content,
    // then position before making the popover visible.
    pop.style.top='-9999px';
    pop.style.left='-9999px';
    pop.style.visibility='hidden';
    pop.classList.add('open');

    const popW=pop.offsetWidth||220;
    const popH=pop.offsetHeight||120;

    pop.classList.remove('open');
    pop.style.visibility='';
    pop.style.top='';
    pop.style.left='';

    let top=rect.bottom+8;
    let left=rect.right-popW;
    const margin=12;
    if(left<margin) left=margin;
    if(left+popW>window.innerWidth-margin) left=window.innerWidth-margin-popW;
    if(top+popH>window.innerHeight-margin) top=rect.top-popH-8;

    pop.style.top=top+'px';
    pop.style.left=left+'px';

    overlay.classList.add('show');
    pop.classList.add('open');
  }

  function closeDeviceMenu(){
    const pop=document.getElementById('deviceMenuPopover');
    const overlay=document.getElementById('deviceMenuOverlay');
    if(pop) pop.classList.remove('open');
    if(overlay) overlay.classList.remove('show');
  }

  function onDeviceMenuRemoveClick(){
    const deviceId=deviceMenuTargetId;
    closeDeviceMenu();
    if(!deviceId) return;
    openRemoveScopeSheet(deviceId);
  }

