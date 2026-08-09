  function hashValue(value) {
    return CryptoJS.SHA256(value).toString(CryptoJS.enc.Hex);
  }

  function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value; // do NOT trim — preserves intentional leading/trailing spaces in passwords
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    const loginError = document.getElementById('loginError');
    const submitBtn = document.querySelector('.submit-btn');
    
    emailError.classList.remove('show');
    passwordError.classList.remove('show');
    loginError.classList.remove('show');
    
    if (!email || !password) {
      if (!email) emailError.classList.add('show');
      if (!password) passwordError.classList.add('show');
      return;
    }

    submitBtn.classList.add('loading');

    requestAnimationFrame(() => setTimeout(() => {
      const hashedEmail = hashValue(email);
      const hashedPassword = hashValue(password);
      const accountKey = hashedEmail + '|' + hashedPassword;
      const existingAccount = localStorage.getItem('aada_account');
      const existingEmail = localStorage.getItem('aada_email');
      
      // Removed definitive "Account Created" wording to reflect the architecture dynamically
      if (!existingAccount) {
        saveAccount(email, password, hashedEmail, hashedPassword);
        loginUser(email, password, hashedEmail, hashedPassword);
        showSuccessTransition('Connection Secured', 'Initializing your secure dashboard...', 'dashboard.html');
      } else if (existingAccount === accountKey) {
        loginUser(email, password, hashedEmail, hashedPassword);
        showSuccessTransition('Welcome back', 'Connecting to your network...', 'dashboard.html');
      } else {
        pendingAccount = { email, password, hashedEmail, hashedPassword };
        document.getElementById('existingEmail').textContent = existingEmail;
        document.getElementById('switchModal').classList.add('active');
        submitBtn.classList.remove('loading');
      }
    }, 80));
  }

  function saveAccount(email, password, hashedEmail, hashedPassword) {
    const accountKey = hashedEmail + '|' + hashedPassword;
    localStorage.setItem('aada_account', accountKey);
    localStorage.setItem('aada_email', email);
    // plaintext password is intentionally NOT stored — only hashes are persisted
    localStorage.setItem('aada_hashed_email', hashedEmail);
    localStorage.setItem('aada_hashed_password', hashedPassword);
  }

  function loginUser(email, password, hashedEmail, hashedPassword) {
    // plaintext password intentionally excluded — only hashes are stored in session
    sessionStorage.setItem('current_user', JSON.stringify({ email, hashed_email: hashedEmail, hashed_password: hashedPassword }));
  }

  function clearAllAccountData() {
    // 'aada_password' included for backwards-compat cleanup of any previously stored plaintext passwords
    ['aada_account','aada_email','aada_password','aada_hashed_email','aada_hashed_password'].forEach(k => localStorage.removeItem(k));
    sessionStorage.clear();
  }

  function confirmSwitch() {
    if (!pendingAccount) return;
    clearAllAccountData();
    saveAccount(pendingAccount.email, pendingAccount.password, pendingAccount.hashedEmail, pendingAccount.hashedPassword);
    loginUser(pendingAccount.email, pendingAccount.password, pendingAccount.hashedEmail, pendingAccount.hashedPassword);
    document.getElementById('switchModal').classList.remove('active');
    pendingAccount = null;
    showSuccessTransition('Account Switched', 'Connecting to secure dashboard...', 'dashboard.html');
  }

  function cancelSwitch() {
    document.getElementById('switchModal').classList.remove('active');
    pendingAccount = null;
    const loginError = document.getElementById('loginError');
    loginError.textContent = 'Please use the saved account or clear it to create a new one';
    loginError.classList.add('show');
  }

  function triggerClearAccount() {
    const savedEmail = localStorage.getItem('aada_email');
    if (!savedEmail) { 
      showToast('No account saved to clear'); 
      return; 
    }
    document.getElementById('clearEmailTarget').textContent = savedEmail;
    document.getElementById('clearModal').classList.add('active');
  }

  function closeClearModal() {
    document.getElementById('clearModal').classList.remove('active');
  }

  function confirmClearAccount() {
    clearAllAccountData(); 
    location.reload();
  }

  function showAccountInfo() {
    const savedEmail = localStorage.getItem('aada_email');
    if (savedEmail) {
      document.getElementById('savedEmail').textContent = savedEmail;
      document.getElementById('accountInfo').classList.add('show');
      document.getElementById('infoText').style.display = 'none';
    }
  }

  window.onload = function() {
    initTheme();
    const currentUser = sessionStorage.getItem('current_user');
    if (currentUser) { window.location.href = 'dashboard.html'; return; }
    const remembered = localStorage.getItem('remembered_user');
    if (remembered && localStorage.getItem('rememberMe') === 'true') {
      try {
        // Strip any plaintext password that may exist in previously-stored remembered_user data
        const parsed = JSON.parse(remembered);
        delete parsed.password;
        sessionStorage.setItem('current_user', JSON.stringify(parsed));
        window.location.href = 'dashboard.html'; return;
      } catch(e) {}
    }
    showAccountInfo();
  };
