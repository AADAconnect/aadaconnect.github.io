  // ── Device Control (redirect to control.html) ──
  function openDeviceControl(deviceId){
    sessionStorage.setItem('active_device',deviceId);
    sessionStorage.setItem('device_status_cache',JSON.stringify({
      status:deviceOnlineStatus[deviceId]||'unknown',
      isOnline:deviceOnlineStatus[deviceId]!=='offline'&&deviceOnlineStatus[deviceId]!=='Checking...'&&deviceOnlineStatus[deviceId]!=='unknown',
      timestamp:Date.now()
    }));
    window.location.href='control.html';
  }

  // ── Device Detail Screen ──
  function openDeviceDetail(deviceId){
    currentDetailDeviceId=deviceId;
    sessionStorage.setItem('active_device',deviceId);

    const msg=deviceOnlineStatus[deviceId]||'offline';
    const isOnline=!(msg==='offline'||msg==='Checking...');
    const powerState=devicePowerStatus[deviceId]||null;

    // Update icon wrapper
    const wrapper=document.getElementById('detailIconWrapper');
    wrapper.innerHTML='<i class="fa-solid fa-plug-circle-bolt"></i>';
    if(isOnline){ wrapper.style.color='var(--online)'; wrapper.style.background='rgba(48,209,88,0.1)'; wrapper.style.borderColor='rgba(48,209,88,0.3)'; }
    else{ wrapper.style.color=''; wrapper.style.background=''; wrapper.style.borderColor=''; }

    document.getElementById('detailName').textContent=getDeviceNames()[deviceId]||deviceId;
    document.getElementById('detailRoom').textContent='Smart Plug';

    // Status row
    const dot=document.getElementById('detailStatusDot');
    const txt=document.getElementById('detailStatusText');
    if(isOnline){ dot.classList.add('online'); txt.textContent=msg; txt.style.color='var(--online)'; }
    else{ dot.classList.remove('online'); txt.textContent=msg; txt.style.color=''; }

    // Power button state
    const btn=document.getElementById('detailPowerBtn');
    const stateTxt=document.getElementById('detailPowerStateText');
    if(powerState==='ON'){
      btn.classList.add('on');
      stateTxt.textContent='On';
      stateTxt.style.color='var(--active-light)';
    } else if(powerState==='OFF'){
      btn.classList.remove('on');
      stateTxt.textContent='Off';
      stateTxt.style.color='var(--text-secondary)';
    } else {
      btn.classList.remove('on');
      stateTxt.textContent=isOnline?'Unknown':'Offline';
      stateTxt.style.color='var(--text-secondary)';
    }

    // Disable button if offline
    btn.style.opacity=isOnline?'1':'0.5';
    btn.style.pointerEvents=isOnline?'auto':'none';

    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    document.getElementById('detailScreen').classList.remove('hidden');
    document.getElementById('detailScreen').scrollTop=0;
  }

  function closeDetail(){
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    document.getElementById('homeScreen').classList.remove('hidden');
    currentDetailDeviceId=null;
  }

  function toggleDetailPower(){
    if(!currentDetailDeviceId) return;
    const isOnline=deviceOnlineStatus[currentDetailDeviceId]!=='offline'&&deviceOnlineStatus[currentDetailDeviceId]!=='Checking...';
    if(!isOnline){
      if(shouldHapticController()||shouldHapticAll()) hapticDecline();
      showOfflineToast(currentDetailDeviceId);
      return;
    }
    if(!mqttClient||!mqttClient.connected){ alert('Not connected to server'); return; }

    if(shouldHapticController()||shouldHapticAll()) hapticFeedback(getHapticIntensity());

    const btn=document.getElementById('detailPowerBtn');
    const stateTxt=document.getElementById('detailPowerStateText');
    const currentOn=btn.classList.contains('on');
    const command=currentOn?'0':'1';
    const newState=currentOn?'OFF':'ON';

    mqttLog('pub',`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${currentDetailDeviceId}/control`,'→',command);
    mqttClient.publish(`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${currentDetailDeviceId}/control`, command);
    devicePowerStatus[currentDetailDeviceId]=newState;

    if(newState==='ON'){
      btn.classList.add('on');
      stateTxt.textContent='On';
      stateTxt.style.color='var(--active-light)';
    } else {
      btn.classList.remove('on');
      stateTxt.textContent='Off';
      stateTxt.style.color='var(--text-secondary)';
    }

    // Update card too
    document.querySelectorAll(`.device-card[data-device-id="${currentDetailDeviceId}"]`).forEach(card=>{
      const toggle=card.querySelector('.card-toggle input');
      if(toggle){ toggle.checked=newState==='ON'; }
      card.classList.toggle('power-on',newState==='ON');
    });

    // Revert if no confirmation
    setTimeout(()=>{
      if(devicePowerStatus[currentDetailDeviceId]===newState) openDeviceDetail(currentDetailDeviceId);
    },5000);
  }

  // ── Device Actions ──
  function addDevice(){
    closeAllSheets();
    const deviceId='AADA-'+Math.random().toString(36).substr(2,8).toUpperCase();
    sessionStorage.setItem('provisioning',JSON.stringify({
      email:currentUser.email, password:currentUser.password,
      hashed_email:currentUser.hashed_email, hashed_password:currentUser.hashed_password,
      device_id:deviceId
    }));
    window.location.href='wifi_setup.html';
  }

  function refreshDevices(){
    closeAllSheets();
    if(!mqttClient||!mqttClient.connected){ alert('Not connected to server'); return; }
    mqttLog('conn','Manual refresh triggered');
    devices.forEach(d=>{
      const ofTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${d.device_id}/OF`;
      const statusTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${d.device_id}/status`;
      mqttLog('sub','Subscribing:',ofTopic);
      mqttClient.subscribe(ofTopic);
      mqttLog('sub','Subscribing:',statusTopic);
      mqttClient.subscribe(statusTopic);
    });
    checkAllDevicesStatus();
    const grid=document.getElementById('deviceGrid');
    grid.style.opacity='0.4';
    setTimeout(()=>grid.style.opacity='1',350);
  }

  function logout(){
    closeAllSheets();
    document.getElementById('logoutConfirmOverlay').classList.add('visible');
  }

  function closeLogoutConfirm(){
    document.getElementById('logoutConfirmOverlay').classList.remove('visible');
  }

  function doLogout(){
    localStorage.removeItem('remembered_user');
    localStorage.removeItem('rememberMe');
    sessionStorage.clear();
    window.location.href='login.html';
  }

  document.addEventListener('DOMContentLoaded', function(){
    document.getElementById('logoutConfirmOverlay').addEventListener('click', function(e){
      if(e.target === this) closeLogoutConfirm();
    });
  });

  function toggleRememberMe(enabled){
    localStorage.setItem('rememberMe',enabled?'true':'false');
    if(enabled&&currentUser) localStorage.setItem('remembered_user',JSON.stringify(currentUser));
    else localStorage.removeItem('remembered_user');
  }

  function toggleQuickControl(enabled){
    localStorage.setItem('quickControl',enabled?'true':'false');
    renderDevices();
  }

