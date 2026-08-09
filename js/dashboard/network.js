  // ── Network restoration after provisioning ──
  // Poll every 3s when MQTT is not connected. Uses a real fetch to confirm
  // actual internet (not just navigator.onLine). Reloads on success.
  let _netPollTimer=null;
  let _netPollActive=false;

  function startNetworkPoller(){
    if(_netPollActive) return;
    _netPollActive=true;
    mqttLog('conn','Network poller started');
    _netPollTimer=setInterval(async ()=>{
      if(mqttClient && mqttClient.connected){ stopNetworkPoller(); return; }
      try{
        await fetch('https://www.google.com/generate_204',{method:'HEAD',mode:'no-cors',cache:'no-store',signal:AbortSignal.timeout(3000)});
        mqttLog('conn','Real internet confirmed — reloading page');
        stopNetworkPoller();
        window.location.reload();
      } catch(e){
        mqttLog('conn','Network poll: no internet yet');
      }
    },3000);
  }

  function stopNetworkPoller(){
    _netPollActive=false;
    if(_netPollTimer){ clearInterval(_netPollTimer); _netPollTimer=null; }
  }

  window.onload=init;
  window.addEventListener('pageshow',e=>{ if(e.persisted) init(); });
  setInterval(()=>{ if(!inRoomsView && !currentRoomId) updateHero(); }, 60000);
