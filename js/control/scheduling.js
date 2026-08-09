  // ── Schedule ──
  let schedules = [];
  let schedSelectedAction = 'ON';
  let selectedDays = new Set();

  function openScheduleSheet() {
    renderScheduleList();
    openSheet('scheduleSheet');
  }

  function selectSchedAction(action) {
    schedSelectedAction = action;
    document.getElementById('schedActOn').classList.toggle('selected', action === 'ON');
    document.getElementById('schedActOff').classList.toggle('selected', action === 'OFF');
  }

  function toggleDay(el) {
    const d = el.dataset.day;
    if (selectedDays.has(d)) { selectedDays.delete(d); el.classList.remove('selected'); }
    else { selectedDays.add(d); el.classList.add('selected'); }
  }

  function addSchedule() {
    const time = document.getElementById('scheduleTime').value;
    if (!time) { showToast('Set a time first'); return; }
    const days = selectedDays.size > 0 ? [...selectedDays].join(', ') : 'Once';
    schedules.push({ id: Date.now(), time, action: schedSelectedAction, days, enabled: true });
    renderScheduleList();
    document.getElementById('scheduleCard').classList.add('active-feature');
    showToast('Schedule added');
  }

  function renderScheduleList() {
    const list = document.getElementById('scheduleList');
    if (schedules.length === 0) {
      list.innerHTML = '<div class="schedule-empty"><i class="fa-regular fa-calendar"></i>No schedules yet.<br>Add one below.</div>';
      document.getElementById('scheduleCard').classList.remove('active-feature');
      return;
    }
    list.innerHTML = schedules.map((sc, i) => `
      <div class="schedule-item">
        <div class="schedule-item-time">${sc.time}</div>
        <div class="schedule-item-body">
          <span class="schedule-item-action ${sc.action === 'ON' ? 'on' : 'off'}">${sc.action}</span>
          <div class="schedule-item-days">${sc.days}</div>
        </div>
        <div class="schedule-toggle ${sc.enabled ? 'enabled' : ''}" onclick="toggleSchedule(${i})"></div>
        <div class="icon-btn" style="width:32px;height:32px;font-size:12px;color:var(--danger);" onclick="deleteSchedule(${i})"><i class="fa-solid fa-trash"></i></div>
      </div>`).join('');
  }

  function toggleSchedule(i) {
    schedules[i].enabled = !schedules[i].enabled;
    const hasActive = schedules.some(s => s.enabled);
    document.getElementById('scheduleCard').classList.toggle('active-feature', hasActive);
    renderScheduleList();
  }

  function deleteSchedule(i) {
    schedules.splice(i, 1);
    renderScheduleList();
    if (schedules.length === 0) document.getElementById('scheduleCard').classList.remove('active-feature');
    showToast('Schedule removed');
  }

  // ── Automation ──
  let automations = [];
  let selectedTrigger = null;

  const TRIGGER_META = {
    sunrise:  { icon: 'fa-solid fa-sun',               label: 'Sunrise',          sub: 'Turns ON at local sunrise' },
    sunset:   { icon: 'fa-solid fa-moon',              label: 'Sunset',           sub: 'Turns ON at local sunset' },
    away:     { icon: 'fa-solid fa-location-dot',      label: 'When Away',        sub: 'Turns OFF when you leave' },
    arrive:   { icon: 'fa-solid fa-house-circle-check',label: 'When You Arrive',  sub: 'Turns ON when you arrive' },
    power:    { icon: 'fa-solid fa-plug-circle-bolt',  label: 'Power Threshold',  sub: 'Acts on wattage limit' },
  };

  function openAutomationSheet() {
    renderAutomationList();
    openSheet('automationSheet');
  }

  function selectTrigger(t) {
    selectedTrigger = selectedTrigger === t ? null : t;
    Object.keys(TRIGGER_META).forEach(k => {
      document.getElementById('trig-' + k).classList.toggle('selected', k === selectedTrigger);
    });
  }

  function addAutomation() {
    if (!selectedTrigger) { showToast('Select a trigger first'); return; }
    const meta = TRIGGER_META[selectedTrigger];
    automations.push({ id: Date.now(), trigger: selectedTrigger, ...meta, enabled: true });
    selectedTrigger = null;
    Object.keys(TRIGGER_META).forEach(k => document.getElementById('trig-' + k).classList.remove('selected'));
    renderAutomationList();
    document.getElementById('autoCard').classList.add('active-feature');
    showToast('Automation added');
  }

  function renderAutomationList() {
    const list = document.getElementById('automationList');
    if (automations.length === 0) {
      list.innerHTML = '<div class="automation-empty"><i class="fa-solid fa-bolt"></i>No automations yet.<br>Choose a trigger below.</div>';
      document.getElementById('autoCard').classList.remove('active-feature');
      return;
    }
    list.innerHTML = automations.map((a, i) => `
      <div class="automation-item">
        <div class="automation-item-icon"><i class="${a.icon}"></i></div>
        <div class="automation-item-body">
          <div class="automation-item-title">${a.label}</div>
          <div class="automation-item-sub">${a.sub}</div>
        </div>
        <div class="schedule-toggle ${a.enabled ? 'enabled' : ''}" onclick="toggleAutomation(${i})"></div>
        <div class="icon-btn" style="width:32px;height:32px;font-size:12px;color:var(--danger);margin-left:4px;" onclick="deleteAutomation(${i})"><i class="fa-solid fa-trash"></i></div>
      </div>`).join('');
  }

  function toggleAutomation(i) {
    automations[i].enabled = !automations[i].enabled;
    const hasActive = automations.some(a => a.enabled);
    document.getElementById('autoCard').classList.toggle('active-feature', hasActive);
    renderAutomationList();
  }

  function deleteAutomation(i) {
    automations.splice(i, 1);
    renderAutomationList();
    if (automations.length === 0) document.getElementById('autoCard').classList.remove('active-feature');
    showToast('Automation removed');
  }

