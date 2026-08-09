  // ── Haptics ──
  function hapticFeedback(d){ if('vibrate' in navigator && d>0) navigator.vibrate(d); }
  function hapticDecline(){
    // Double-pulse "decline" pattern: two short bursts with a brief gap.
    // Scales with intensity so it respects the user's preference.
    const d=getHapticIntensity();
    if('vibrate' in navigator && d>0) navigator.vibrate([Math.round(d*0.6), 70, Math.round(d*0.8)]);
  }
  function getHapticIntensity(){ return parseInt(localStorage.getItem('hapticsIntensity')||'50'); }
  function shouldHapticAll(){ return localStorage.getItem('hapticsAll')==='true'; }
  function shouldHapticController(){ const v=localStorage.getItem('hapticsController'); return v===null?true:v==='true'; }
  function addHaptic(el,cb){
    el.addEventListener('click',function(e){
      if(shouldHapticAll()) hapticFeedback(getHapticIntensity());
      if(cb) cb(e);
    });
  }

  // Suppress the parent device-card's hover/active lift effect while the user
  // is pressing the on/off toggle, since :active/:hover bubble up to the card.
  (function(){
    const liftOff=(e)=>{
      const card=e.target.closest('.device-card');
      if(card) card.classList.add('no-lift');
    };
    const liftOn=(e)=>{
      const card=e.target.closest('.device-card');
      if(card) card.classList.remove('no-lift');
    };
    document.addEventListener('pointerdown',(e)=>{ if(e.target.closest('.card-toggle')) liftOff(e); });
    document.addEventListener('pointerup',(e)=>{ if(e.target.closest('.card-toggle')) liftOn(e); });
    document.addEventListener('pointercancel',(e)=>{ if(e.target.closest('.card-toggle')) liftOn(e); });
    document.addEventListener('mouseenter',(e)=>{ if(e.target.closest&&e.target.closest('.card-toggle')) liftOff(e); },true);
    document.addEventListener('mouseleave',(e)=>{ if(e.target.closest&&e.target.closest('.card-toggle')) liftOn(e); },true);
  })();

  // Long-press (hold) support: fires `cb` after `duration` ms of continuous press,
  // and suppresses the click that would otherwise follow (so it doesn't also open the card).
  function addLongPress(el,cb,duration){
    duration=duration||450;
    let timer=null, fired=false, startX=0, startY=0;
    const MOVE_TOLERANCE=10;

    const start=(e)=>{
      // Ignore long-press if it started on an element with its own click behavior (toggle, more button)
      if(e.target.closest('.card-toggle, .d-more-btn')) return;
      fired=false;
      const pt=e.touches?e.touches[0]:e;
      startX=pt.clientX; startY=pt.clientY;
      timer=setTimeout(()=>{
        fired=true;
        if(shouldHapticAll()) hapticFeedback(getHapticIntensity());
        cb(e);
      },duration);
    };
    const move=(e)=>{
      if(!timer) return;
      const pt=e.touches?e.touches[0]:e;
      if(Math.abs(pt.clientX-startX)>MOVE_TOLERANCE||Math.abs(pt.clientY-startY)>MOVE_TOLERANCE){
        clearTimeout(timer); timer=null;
      }
    };
    const cancel=()=>{ clearTimeout(timer); timer=null; };
    const onClickCapture=(e)=>{
      if(fired){ e.stopPropagation(); e.preventDefault(); fired=false; }
    };

    el.addEventListener('mousedown',start);
    el.addEventListener('touchstart',start,{passive:true});
    el.addEventListener('mousemove',move);
    el.addEventListener('touchmove',move,{passive:true});
    el.addEventListener('mouseup',cancel);
    el.addEventListener('mouseleave',cancel);
    el.addEventListener('touchend',cancel);
    el.addEventListener('touchcancel',cancel);
    el.addEventListener('click',onClickCapture,true);
  }

