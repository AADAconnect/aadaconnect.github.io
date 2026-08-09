  // ── Remove Device Flow ──
  let removeDeviceCurrentId=null;
  let removeMultiSelected=new Set();

  function openRemoveScopeSheet(deviceId){
    removeDeviceCurrentId=deviceId;
    const names=getDeviceNames();
    const label=document.getElementById('removeCurrentDeviceLabel');
    if(label) label.textContent=names[deviceId]||deviceId;
    openSheet('removeScopeSheet');
  }

  function chooseRemoveCurrentDevice(){
    if(!removeDeviceCurrentId) return;
    closeAllSheets();
    openRemoveDeviceConfirm([removeDeviceCurrentId]);
  }

  function chooseRemoveMultipleDevices(){
    closeAllSheets();
    removeMultiSelected=new Set();
    renderRemoveMultiList();
    openSheet('removeMultiSheet');
  }

  function renderRemoveMultiList(){
    const list=document.getElementById('removeMultiList');
    const confirmBtn=document.getElementById('removeMultiConfirmBtn');
    const deviceNames=getDeviceNames();
    const count=removeMultiSelected.size;

    if(devices.length===0){
      list.innerHTML=`<div style="text-align:center;padding:40px 0;color:var(--text-secondary);font-size:0.85rem;font-weight:500;">No devices found</div>`;
      confirmBtn.style.display='none';
      return;
    }

    list.innerHTML=devices.map(d=>{
      const displayName=deviceNames[d.device_id]||d.device_id;
      const isSelected=removeMultiSelected.has(d.device_id);
      const msg=deviceOnlineStatus[d.device_id]||'offline';
      const isOnline=msg!=='offline'&&msg!=='Checking...';

      return `<div class="sheet-item" id="rmi_${d.device_id}" onclick="selectDeviceForRemoval('${d.device_id}')"
        style="${isSelected?'background:var(--danger-dim);border-color:rgba(255,69,58,0.35);':''}">
        <div class="item-icon" style="${isOnline?'background:rgba(48,209,88,0.12);border-color:rgba(48,209,88,0.3);color:var(--online);':''}">
          <i class="fa-solid fa-plug-circle-bolt"></i>
        </div>
        <div class="item-body">
          <div class="item-title" style="${isSelected?'color:var(--danger);':''}">${escapeHtml(displayName)}</div>
          <div class="item-sub">${escapeHtml(d.device_id)}</div>
        </div>
        <div style="width:20px;height:20px;border-radius:50%;border:2px solid ${isSelected?'var(--danger)':'var(--border-strong)'};background:${isSelected?'var(--danger)':'transparent'};display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all 0.15s;">
          ${isSelected?'<i class="fa-solid fa-check" style="color:#fff;font-size:0.6rem;"></i>':''}
        </div>
      </div>`;
    }).join('');

    if(count>0){
      confirmBtn.style.display='block';
      confirmBtn.textContent=`Select ${count} Device${count>1?'s':''}`;
    } else {
      confirmBtn.style.display='none';
    }
  }

  function selectDeviceForRemoval(deviceId){
    if(removeMultiSelected.has(deviceId)) removeMultiSelected.delete(deviceId);
    else removeMultiSelected.add(deviceId);
    renderRemoveMultiList();
  }

  function confirmRemoveMultipleDevices(){
    if(removeMultiSelected.size===0) return;
    const ids=[...removeMultiSelected];
    closeAllSheets();
    openRemoveDeviceConfirm(ids);
  }

  let removeDevicePendingIds=[];

  function openRemoveDeviceConfirm(deviceIds){
    removeDevicePendingIds=deviceIds;
    const names=getDeviceNames();
    const title=document.getElementById('removeDeviceConfirmTitle');
    const body=document.getElementById('removeDeviceConfirmBody');
    if(deviceIds.length===1){
      const dn=names[deviceIds[0]]||deviceIds[0];
      title.textContent='Remove Device?';
      body.textContent=`"${dn}" will be permanently removed from your account.`;
    } else {
      title.textContent='Remove Devices?';
      body.textContent=`${deviceIds.length} devices will be permanently removed from your account.`;
    }
    document.getElementById('removeDeviceConfirmOverlay').classList.add('visible');
  }

  function closeRemoveDeviceConfirm(){
    document.getElementById('removeDeviceConfirmOverlay').classList.remove('visible');
  }

  function executeRemoveDevices(){
    const ids=removeDevicePendingIds;
    if(!ids||ids.length===0){ closeRemoveDeviceConfirm(); return; }
    const ok=publishRemoveDevices(ids);
    closeRemoveDeviceConfirm();
    if(ok){
      const names=getDeviceNames();
      showToast(ids.length===1?`"${names[ids[0]]||ids[0]}" removal requested`:`${ids.length} devices removal requested`);
      removeDevicePendingIds=[];
      removeMultiSelected=new Set();
      removeDeviceCurrentId=null;
    }
  }

  function publishRemoveDevices(deviceIds){
    if(!mqttClient||!mqttClient.connected){ alert('Not connected to server'); return false; }
    if(!currentUser||!currentUser.hashed_email||!currentUser.hashed_password){ alert('Account info unavailable. Please log in again.'); return false; }
    const topic=`smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/rmvdevice`;
    const nextVersion=rmvDeviceListVersion+1;
    const payload={
      source:`dashboard_${currentUser.hashed_email}`,
      rmv_device_list_version:nextVersion,
      rmv_device_list:deviceIds.map(id=>({device_id:id}))
    };
    mqttLog('pub',topic,'→',JSON.stringify(payload));
    mqttClient.publish(topic,JSON.stringify(payload),{qos:1,retain:true},err=>{
      if(err){ mqttLog('err','Publish failed:',topic,err); showToast('Failed to send removal request'); }
      else{
        rmvDeviceListVersion=nextVersion;
        mqttLog('pub','Publish acked:',topic,'— rmv version now',rmvDeviceListVersion);
      }
    });
    return true;
  }

  document.addEventListener('DOMContentLoaded',function(){
    const removeOverlay=document.getElementById('removeDeviceConfirmOverlay');
    if(removeOverlay){
      removeOverlay.addEventListener('click',function(e){
        if(e.target===this) closeRemoveDeviceConfirm();
      });
    }
    const removeRoomOverlay=document.getElementById('removeRoomConfirmOverlay');
    if(removeRoomOverlay){
      removeRoomOverlay.addEventListener('click',function(e){
        if(e.target===this) closeRemoveRoomConfirm();
      });
    }
  });

  function escapeHtml(str){ return str.replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

  function showOfflineToast(deviceId){
    const last=devicePowerStatus[deviceId];
    const hasStatus=last==='ON'||last==='OFF';
    let t=document.getElementById('dashOfflineToast');
    if(!t){
      t=document.createElement('div');
      t.id='dashOfflineToast';
      document.body.appendChild(t);
    }
    t.innerHTML=`
      <div class="offline-toast-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <div class="offline-toast-body">
        <span class="offline-toast-title">Offline</span>
        <span class="offline-toast-sub">· Last known:</span>
      </div>
      <div class="offline-toast-badge ${last==='ON'?'badge-on':last==='OFF'?'badge-off':'badge-unknown'}">${last==='ON'?'ON':last==='OFF'?'OFF':'Unknown'}</div>
    `;
    t.className='offline-toast-wrap';
    // Animate in
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{ t.classList.add('show'); });
    });
    clearTimeout(t._hideTimer);
    t._hideTimer=setTimeout(()=>{
      t.classList.remove('show');
    },2800);
  }
  function showToast(msg){
    let t=document.getElementById('dashToast');
    if(!t){
      t=document.createElement('div');
      t.id='dashToast';
      t.style.cssText='position:fixed;bottom:calc(100px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%) translateY(20px);background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius-md);padding:12px 20px;font-size:14px;font-weight:600;color:var(--text-primary);box-shadow:var(--shadow-md);z-index:999;opacity:0;pointer-events:none;transition:all 0.3s cubic-bezier(0.25,1,0.5,1);max-width:min(86vw,360px);text-align:center;line-height:1.4;';
      document.body.appendChild(t);
    }
    t.textContent=msg;
    t.style.opacity='1';
    t.style.transform='translateX(-50%) translateY(0)';
    setTimeout(()=>{ t.style.opacity='0'; t.style.transform='translateX(-50%) translateY(20px)'; },2200);
  }
  function setupPersonalizeListeners(){
    document.querySelectorAll('.swatch').forEach(s=>{
      s.addEventListener('click',()=>applyPreset(s.dataset.preset));
    });
    document.getElementById('blob1ColorPicker').addEventListener('input',function(){
      const c1=this.value, c2=document.getElementById('blob2ColorPicker').value;
      localStorage.setItem('customBlob1',c1);
      document.getElementById('blob1Dot').style.background=c1;
      const p=document.getElementById('customSwatchPreview');
      if(p) p.style.background=`linear-gradient(135deg,${c1},${c2})`;
    });
    document.getElementById('blob2ColorPicker').addEventListener('input',function(){
      const c2=this.value, c1=document.getElementById('blob1ColorPicker').value;
      localStorage.setItem('customBlob2',c2);
      document.getElementById('blob2Dot').style.background=c2;
      const p=document.getElementById('customSwatchPreview');
      if(p) p.style.background=`linear-gradient(135deg,${c1},${c2})`;
    });
  }
  function applyPreset(preset){
    localStorage.setItem('colorPreset',preset);
    document.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('active',s.dataset.preset===preset));
    document.getElementById('customColorPanel').style.display=preset==='custom'?'block':'none';
  }

