  // ── MQTT Debug Logger ──
  // Prints every connection event, subscribe, publish, and received message to the console for easy debugging.
  function mqttLog(kind,...args){
    const ts=new Date().toISOString().split('T')[1].replace('Z','');
    const styles={
      conn:'color:#0a84ff;font-weight:700;',
      sub:'color:#bf5af2;font-weight:700;',
      pub:'color:#ff9f0a;font-weight:700;',
      recv:'color:#30d158;font-weight:700;',
      err:'color:#ff453a;font-weight:700;'
    };
    const labels={conn:'[MQTT:CONN]',sub:'[MQTT:SUB]',pub:'[MQTT:PUB]',recv:'[MQTT:RECV]',err:'[MQTT:ERR]'};
    console.log(`%c${labels[kind]||'[MQTT]'} ${ts}`,styles[kind]||'',...args);
  }

  // ── MQTT ──
  function connectMQTT(){
    try{
      mqttLog('conn','Connecting to wss://y1dda1f8.ala.asia-southeast1.emqxsl.com:8084/mqtt');
      mqttClient=mqtt.connect('wss://y1dda1f8.ala.asia-southeast1.emqxsl.com:8084/mqtt',{
        username:'AADAconnect',
        password:'wMhtXcU86UtV-48'
      });
      mqttClient.on('connect',()=>{
        mqttLog('conn','Connected to broker');
        document.getElementById('mqttDot').classList.add('connected');
        document.getElementById('profileMqttDot').classList.add('connected');
        const s=document.getElementById('mqttStatusText');
        if(s) s.textContent='Connected';
        deviceListReceived=false;
        if(devices.length===0) renderDevices();
        const t=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/fetch`;
        mqttLog('sub','Subscribing:',t);
        mqttClient.subscribe(t,err=>{
          if(err) mqttLog('err','Subscribe failed:',t,err);
          else mqttLog('sub','Subscribed:',t);
          if(!err){ deviceListTimeout=setTimeout(()=>{ if(devices.length===0){ deviceListReceived=true; renderDevices(); } },5000); }
        });
        const rmvTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/rmvdevice`;
        mqttLog('sub','Subscribing:',rmvTopic);
        mqttClient.subscribe(rmvTopic,err=>{
          if(err) mqttLog('err','Subscribe failed:',rmvTopic,err);
          else mqttLog('sub','Subscribed:',rmvTopic);
        });
      });
      mqttClient.on('message',(topic,message)=>{
        const raw=message.toString();
        mqttLog('recv',topic,'→',raw===''?'(empty payload)':raw);
        handleMQTTMessage(topic,message);
      });
      const onErr=(e)=>{
        mqttLog('err','Connection error/close',e||'');
        document.getElementById('mqttDot').classList.remove('connected');
        document.getElementById('profileMqttDot').classList.remove('connected');
        const s=document.getElementById('mqttStatusText');
        if(s) s.textContent='Disconnected';
        deviceListReceived=false;
        if(devices.length===0) renderDevices();
      };
      mqttClient.on('error',onErr);
      mqttClient.on('close',onErr);
    } catch(e){ mqttLog('err','connectMQTT() threw:',e); renderDevices(); }
  }

  function handleMQTTMessage(topic,message){
    const parts=topic.split('/');
    const raw=message.toString();
    const isFetchTopic=parts[parts.length-1]==='fetch';

    if(isFetchTopic&&raw.trim()===''){
      mqttLog('recv','fetch payload empty (no devices)');
      clearTimeout(deviceListTimeout);
      deviceListReceived=true;
      devices=[];
      renderDevices();
      return;
    }

    try{
      const data=JSON.parse(raw);

      if(isFetchTopic&&(!data.device_list||!Array.isArray(data.device_list))){
        // Device sent {} or some other payload without a device_list — treat as zero devices.
        mqttLog('recv','fetch payload has no device_list (treated as zero devices):',raw);
        clearTimeout(deviceListTimeout);
        deviceListReceived=true;
        devices=[];
        renderDevices();
        return;
      }

      if(data.device_list&&Array.isArray(data.device_list)){
        clearTimeout(deviceListTimeout);
        deviceListReceived=true;
        devices=data.device_list;
        mqttLog('recv',`device_list updated: ${devices.length} device(s)`,devices.map(d=>d.device_id));
        renderDevices();
        devices.forEach(d=>{
          const statusTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${d.device_id}/status`;
          const ofTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${d.device_id}/OF`;
          mqttLog('sub','Subscribing:',statusTopic);
          mqttClient.subscribe(statusTopic);
          mqttLog('sub','Subscribing:',ofTopic);
          mqttClient.subscribe(ofTopic);
        });
        checkAllDevicesStatus();
      }
      // Read rmv_device_list_version from any topic that carries it
      // (broker may embed it in the fetch payload or deliver it on the rmvdevice topic).
      if(typeof data.rmv_device_list_version==='number'&&!isNaN(data.rmv_device_list_version)){
        if(data.rmv_device_list_version>=rmvDeviceListVersion){
          rmvDeviceListVersion=data.rmv_device_list_version;
          mqttLog('recv',`rmv_device_list_version learned: ${rmvDeviceListVersion}`);
        }
      }
    } catch(e){}

    if(parts[parts.length-1]==='OF'){
      const deviceId=parts[parts.length-2];
      const rawMessage=message.toString().trim();
      const lowerMessage=rawMessage.toLowerCase();
      if(lowerMessage==='check_status') return;
      if(deviceTimeouts[deviceId]){ clearTimeout(deviceTimeouts[deviceId]); delete deviceTimeouts[deviceId]; }
      const displayMessage=(lowerMessage==='offline')?'offline':rawMessage;
      deviceOnlineStatus[deviceId]=displayMessage;
      const isOnline=lowerMessage!=='offline';
      updateDeviceOnlineStatus(deviceId,displayMessage,isOnline);
    }

    if(parts[parts.length-1]==='status'){
      const deviceId=parts[parts.length-2];
      const s=message.toString().trim().toUpperCase();
      if(s==='ON'||s==='OFF'){
        devicePowerStatus[deviceId]=s;
        // Real confirmation arrived — cancel any pending optimistic-revert watchdog for this device.
        if(devicePowerToggleTimeouts[deviceId]){ clearTimeout(devicePowerToggleTimeouts[deviceId]); delete devicePowerToggleTimeouts[deviceId]; }
        // Update detail screen if open
        if(currentDetailDeviceId===deviceId) openDeviceDetail(deviceId);
        // Update card toggle
        document.querySelectorAll(`.device-card[data-device-id="${deviceId}"]`).forEach(card=>{
          const toggle=card.querySelector('.card-toggle input');
          if(toggle){
            const isOnline=deviceOnlineStatus[deviceId]!=='offline'&&deviceOnlineStatus[deviceId]!=='Checking...';
            toggle.checked=s==='ON';
            toggle.disabled=!isOnline;
          }
          const toggleLabel=card.querySelector('.card-toggle');
          if(toggleLabel) toggleLabel.classList.remove('pending');
          card.classList.toggle('power-on',s==='ON');
          const stateEl=card.querySelector('.d-state');
          if(stateEl){
            const baseMsg=deviceOnlineStatus[deviceId]||'offline';
            const isOnlineNow=baseMsg!=='offline'&&baseMsg!=='Checking...';
            stateEl.textContent=baseMsg+(isOnlineNow?'':(s==='ON'?' (ON)':' (OFF)'));
          }
        });
      }
    }
  }

  function checkAllDevicesStatus(){
    devices.forEach(d=>{
      deviceOnlineStatus[d.device_id]='Checking...';
      updateDeviceOnlineStatus(d.device_id,'Checking...',false);
      const ofTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${d.device_id}/OF`;
      clearTimeout(deviceTimeouts[d.device_id]);
      mqttLog('pub',ofTopic,'→ check_status');
      mqttClient.publish(ofTopic,'check_status');
      deviceTimeouts[d.device_id]=setTimeout(()=>{
        if(deviceOnlineStatus[d.device_id]==='Checking...'){
          deviceOnlineStatus[d.device_id]='offline';
          updateDeviceOnlineStatus(d.device_id,'offline',false);
        }
      },5000);
    });
  }

  function updateDeviceOnlineStatus(deviceId,message,isOnline){
    document.querySelectorAll(`.device-card[data-device-id="${deviceId}"]`).forEach(card=>{
      card.classList.toggle('online',isOnline);
      card.classList.toggle('checking',message==='Checking...');
      const dot=card.querySelector('.card-status-dot');
      if(dot){
        dot.style.background=isOnline?'var(--online)':message==='Checking...'?'var(--text-tertiary)':'var(--offline)';
        dot.style.boxShadow=isOnline?'0 0 6px var(--online)':'none';
      }
      const stateEl=card.querySelector('.d-state');
      if(stateEl){
        const isChecking=message==='Checking...';
        const knownPower=devicePowerStatus[deviceId]||null;
        const powerLabel=(isChecking||isOnline)?'':(knownPower==='ON'?' (ON)':knownPower==='OFF'?' (OFF)':'');
        stateEl.textContent=message+powerLabel;
      }
      const toggle=card.querySelector('.card-toggle input');
      if(toggle) toggle.disabled=!isOnline;
      if(!isOnline){
        const toggleLabel=card.querySelector('.card-toggle');
        if(toggleLabel) toggleLabel.classList.remove('pending');
      }
    });

    // Update detail screen if open
    if(currentDetailDeviceId===deviceId){
      const dot=document.getElementById('detailStatusDot');
      const txt=document.getElementById('detailStatusText');
      const wrapper=document.getElementById('detailIconWrapper');
      if(isOnline){
        dot.classList.add('online');
        txt.textContent=message; txt.style.color='var(--online)';
        wrapper.style.color='var(--online)'; wrapper.style.background='rgba(48,209,88,0.1)'; wrapper.style.borderColor='rgba(48,209,88,0.3)';
        document.getElementById('detailPowerBtn').style.opacity='1';
        document.getElementById('detailPowerBtn').style.pointerEvents='auto';
      } else {
        dot.classList.remove('online');
        txt.textContent=message; txt.style.color='';
        wrapper.style.color=''; wrapper.style.background=''; wrapper.style.borderColor='';
        document.getElementById('detailPowerBtn').style.opacity='0.5';
        document.getElementById('detailPowerBtn').style.pointerEvents='none';
      }
    }

    debouncedUpdateStats();
    if(currentSortBy==='status') debouncedRenderDevices();
  }

  let _st=null; function debouncedUpdateStats(){ clearTimeout(_st); _st=setTimeout(()=>{ updateStats(); if(inRoomsView){ if(currentRoomId) renderRoomDevices(currentRoomId); else renderRoomsView(); } },150); }
  let _rt=null; function debouncedRenderDevices(){ clearTimeout(_rt); _rt=setTimeout(()=>{ if(currentRoomId) renderRoomDevices(currentRoomId); else renderDevices(); },300); }

  function handleToggleClick(event,deviceId,isDisabled){
    event.stopPropagation();
    // Re-check live state instead of the value baked in at render time, since
    // a card's online/offline status can change after it was first rendered.
    const liveInput=event.currentTarget.querySelector('input[type="checkbox"]');
    const stillDisabled=liveInput?liveInput.disabled:isDisabled;
    if(stillDisabled){
      if(shouldHapticController()||shouldHapticAll()) hapticDecline();
      showOfflineToast(deviceId);
    }
  }

  function quickToggleDevice(deviceId,checkbox){
    if(!mqttClient||!mqttClient.connected){ alert('Not connected to server'); checkbox.checked=!checkbox.checked; return; }
    const isOnline=deviceOnlineStatus[deviceId]!=='offline'&&deviceOnlineStatus[deviceId]!=='Checking...';
    if(!isOnline){ checkbox.checked=!checkbox.checked; return; }
    // Cancel any pending revert watchdog from a previous click on this device.
    if(devicePowerToggleTimeouts[deviceId]){ clearTimeout(devicePowerToggleTimeouts[deviceId]); delete devicePowerToggleTimeouts[deviceId]; }
    const command=checkbox.checked?'1':'0';
    if(shouldHapticAll()||shouldHapticController()) hapticFeedback(getHapticIntensity());
    const ctrlTopic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${deviceId}/control`;
    mqttLog('pub',ctrlTopic,'→',command);
    mqttClient.publish(ctrlTopic,command);
    devicePowerStatus[deviceId]=checkbox.checked?'ON':'OFF';
    // Mark all current cards for this device as pending (pulse glow).
    // Do NOT capture the element — always query live DOM to avoid stale references after re-render.
    document.querySelectorAll(`.device-card[data-device-id="${deviceId}"] .card-toggle`).forEach(l=>l.classList.add('pending'));
    const card=checkbox.closest('.device-card');
    if(card){
      card.classList.toggle('power-on',checkbox.checked);
      const stateEl=card.querySelector('.d-state');
      if(stateEl){ stateEl.textContent=deviceOnlineStatus[deviceId]||'offline'; }
    }
    const expected=checkbox.checked?'ON':'OFF';
    devicePowerToggleTimeouts[deviceId]=setTimeout(()=>{
      delete devicePowerToggleTimeouts[deviceId];
      // Always query live DOM — card may have been re-rendered since click.
      document.querySelectorAll(`.device-card[data-device-id="${deviceId}"] .card-toggle`).forEach(l=>l.classList.remove('pending'));
      if(devicePowerStatus[deviceId]===expected){
        // No MQTT confirmation received — revert the optimistic UI state.
        const newState=expected==='ON'?'OFF':'ON';
        devicePowerStatus[deviceId]=newState;
        document.querySelectorAll(`.device-card[data-device-id="${deviceId}"]`).forEach(c=>{
          const cb=c.querySelector('.card-toggle input');
          if(cb) cb.checked=newState==='ON';
          c.classList.toggle('power-on',newState==='ON');
          const stateEl=c.querySelector('.d-state');
          if(stateEl){ stateEl.textContent=deviceOnlineStatus[deviceId]||'offline'; }
        });
      }
    },5000);
  }

  // ── Boot ──
  function init(){
    currentUser=JSON.parse(sessionStorage.getItem('current_user')||'null');
    if(!currentUser){
      const r=localStorage.getItem('remembered_user');
      if(r){ try{ currentUser=JSON.parse(r); sessionStorage.setItem('current_user',r); }catch(e){ currentUser=null; } }
    }
    if(!currentUser){ window.location.href='login.html'; return; }

    const popEmail=document.getElementById('popoverEmail');
    const popName=document.getElementById('popoverDisplayName');
    if(popEmail) popEmail.textContent=currentUser.email||'–';
    if(popName) popName.textContent=localStorage.getItem('displayName')||currentUser.email.split('@')[0]||'–';
    document.getElementById('displayNameInput').value=localStorage.getItem('displayName')||'';

    loadTheme();
    updateHero();
    loadLayout();
    loadHapticsSettings();
    setupEventListeners();
    setupPersonalizeListeners();
    connectMQTT();
    // Start network poller if there is no internet at load time
    // (e.g. returning from provisioning while still on device hotspot).
    if(!navigator.onLine) startNetworkPoller();

    currentSortBy=localStorage.getItem('sortBy')||'rank';
    updateSortLabel();
    syncSortSheet();

    document.getElementById('quickControlToggle').checked=localStorage.getItem('quickControl')==='true';
    document.getElementById('rememberMeToggle').checked=localStorage.getItem('rememberMe')==='true';
  }

