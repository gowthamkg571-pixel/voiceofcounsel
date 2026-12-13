(() => {
  "use strict";

  const STORE_KEY = "carely-demo-v1";
  const navItems = [
    { id: "overview", label: "Overview", icon: "⌂" },
    { id: "assistant", label: "AI health assistant", icon: "✳", badge: "AI" },
    { id: "ambulance", label: "Ambulance", icon: "✚" },
    { id: "hospitals", label: "Hospitals", icon: "▦" },
    { id: "beds", label: "Bed availability", icon: "▤" },
    { id: "medicines", label: "Medicine finder", icon: "◉" },
    { id: "reminders", label: "Medicine reminders", icon: "◷" },
    { id: "records", label: "Health records", icon: "▧" },
    { id: "homecare", label: "Home healthcare", icon: "⌂" },
    { id: "family", label: "Family profiles", icon: "♧" }
  ];
  const hospitals = [
    { name: "Lilavati Hospital", type: "Multi-speciality", area: "Bandra West", distance: "2.4 km", rating: "4.8", beds: 12, facilities: ["Emergency", "ICU", "Cardiology"], phone: "+91 22 2675 1000" },
    { name: "Kokilaben Dhirubhai Ambani Hospital", type: "Multi-speciality", area: "Andheri West", distance: "5.1 km", rating: "4.7", beds: 8, facilities: ["Emergency", "ICU", "Neurology"], phone: "+91 22 4269 6969" },
    { name: "Hinduja Hospital", type: "Multi-speciality", area: "Mahim", distance: "6.3 km", rating: "4.6", beds: 5, facilities: ["Emergency", "Oncology", "ICU"], phone: "+91 22 2445 1515" },
    { name: "Nanavati Max Super Speciality", type: "Super speciality", area: "Vile Parle West", distance: "7.0 km", rating: "4.5", beds: 9, facilities: ["Emergency", "Orthopaedics", "ICU"], phone: "+91 22 2626 7500" }
  ];
  const medicines = [
    { name: "Paracetamol 500 mg", brand: "Commonly available · 10 tablets", category: "Pain relief", price: "₹24", icon: "◒" },
    { name: "Cetirizine 10 mg", brand: "Commonly available · 10 tablets", category: "Allergy relief", price: "₹18", icon: "◉" },
    { name: "ORS sachets", brand: "Oral rehydration salts · 1 sachet", category: "Hydration", price: "₹22", icon: "♧" },
    { name: "Vitamin C 500 mg", brand: "Dietary supplement · 10 tablets", category: "Supplements", price: "₹65", icon: "✳" },
    { name: "Antacid tablets", brand: "Chewable · 10 tablets", category: "Digestive health", price: "₹35", icon: "◌" },
    { name: "Adhesive bandages", brand: "First aid · Pack of 10", category: "First aid", price: "₹30", icon: "＋" }
  ];
  const initialState = {
    user: null,
    page: "overview",
    search: "",
    hospitalFilter: "All",
    reminders: [
      { id: "r1", name: "Vitamin D3", dose: "1 tablet · After breakfast", times: ["09:00"] },
      { id: "r2", name: "Omega 3", dose: "1 capsule · With lunch", times: ["13:00"] }
    ],
    records: [
      { id: "doc1", name: "Annual health checkup", type: "Lab report", date: "12 Feb 2025", icon: "▤" },
      { id: "doc2", name: "Prescription · Dr. Sharma", type: "Prescription", date: "04 Jan 2025", icon: "▧" }
    ],
    family: [
      { id: "f1", name: "Aarav Mehta", relation: "You", age: "32 years", blood: "O+" },
      { id: "f2", name: "Priya Mehta", relation: "Partner", age: "30 years", blood: "A+" },
      { id: "f3", name: "Ishaan Mehta", relation: "Child", age: "5 years", blood: "Not added" }
    ],
    appointments: [
      { title: "Dr. Ananya Shah", specialty: "General physician · Video consultation", day: "18", month: "Jun", time: "10:30 AM" },
      { title: "Annual health checkup", specialty: "Lilavati Hospital · Preventive care", day: "24", month: "Jun", time: "09:00 AM" }
    ],
    tracking: false,
    chat: []
  };
  let state = loadState();
  let authMode = "signin";
  let toastTimer;

  function loadState() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (!saved) return structuredClone(initialState);
      const parsed = JSON.parse(saved);
      return { ...structuredClone(initialState), ...parsed, user: parsed.user || null };
    } catch (error) {
      console.warn("Carely demo data could not be loaded.", error);
      return structuredClone(initialState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("Carely demo data could not be saved.", error);
      toast("Your browser couldn't save this change. Check available storage and try again.");
      return false;
    }
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const initials = (name = "A") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  const activePage = () => navItems.find((item) => item.id === state.page) || navItems[0];

  function toast(message) {
    const region = $("#toast-region");
    if (!region) return;
    region.innerHTML = `<div class="toast">${escapeHTML(message)}</div>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { region.innerHTML = ""; }, 4200);
  }

  function showAuth() {
    $("#auth-screen").hidden = false;
    $("#app-shell").hidden = true;
    $("#mobile-tabs").hidden = true;
    document.body.style.overflow = "";
    updateAuthMode();
  }

  function showApp() {
    $("#auth-screen").hidden = true;
    $("#app-shell").hidden = false;
    $("#mobile-tabs").hidden = false;
    updateProfile();
    renderNavigation();
    renderPage();
    scheduleReminderChecks();
  }

  function updateAuthMode() {
    const registering = authMode === "register";
    $("#auth-title").textContent = registering ? "Start your care journey." : "Welcome to a healthier you.";
    $("#auth-copy").textContent = registering ? "Create your private health space in seconds." : "Sign in to your personal health space.";
    $("#name-label").hidden = !registering;
    $("#auth-name").hidden = !registering;
    $("#auth-name").required = registering;
    $("#auth-name").value = "";
    $("#auth-name").autocomplete = registering ? "name" : "off";
    $("#auth-password").autocomplete = registering ? "new-password" : "current-password";
    $("#auth-submit").innerHTML = registering ? "Create my account <span>→</span>" : "Sign in <span>→</span>";
    $("#auth-switch-copy").textContent = registering ? "Already have an account?" : "New to Carely?";
    $("#auth-switch").textContent = registering ? "Sign in" : "Create an account";
    $("#auth-error").textContent = "";
  }

  function updateProfile() {
    const name = state.user?.name || "Aarav Mehta";
    $("#sidebar-name").textContent = name;
    $("#sidebar-avatar").textContent = initials(name);
    $("#top-avatar").textContent = initials(name);
  }

  function renderNavigation() {
    const navHTML = navItems.map((item) => `
      <button class="nav-item ${state.page === item.id ? "active" : ""}" type="button" data-page="${item.id}" aria-current="${state.page === item.id ? "page" : "false"}">
        <span class="nav-icon" aria-hidden="true">${item.icon}</span><span class="nav-label">${item.label}</span>${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ""}
      </button>`).join("");
    $("#side-nav").innerHTML = navHTML;
    const mobileIDs = ["overview", "hospitals", "assistant", "reminders", "family"];
    $("#mobile-tabs").innerHTML = mobileIDs.map((id) => {
      const item = navItems.find((entry) => entry.id === id);
      const label = id === "overview" ? "Home" : id === "assistant" ? "Care AI" : id === "reminders" ? "Reminders" : item.label;
      return `<button type="button" class="mobile-tab ${state.page === id ? "active" : ""}" data-page="${id}"><span aria-hidden="true">${item.icon}</span>${label}</button>`;
    }).join("");
  }

  function greeting() {
    const hour = new Date().getHours();
    return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  }

  function dateLabel() {
    return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date());
  }

  function pageHeader(title, subtitle, action = "") {
    return `<header class="page-header"><div><div class="eyebrow"><span class="eyebrow-dot"></span> CARELY HEALTHSPACE</div><h1>${title}</h1><p>${subtitle}</p></div>${action}</header>`;
  }

  function renderOverview() {
    const name = escapeHTML((state.user?.name || "Aarav").split(/\s+/)[0]);
    const nextAppointment = state.appointments[0];
    const reminder = state.reminders[0];
    return `
      <div class="welcome-line"><div><div class="eyebrow"><span class="eyebrow-dot"></span> YOUR PERSONAL HEALTHSPACE</div><h1>${greeting()}, ${name} <span aria-hidden="true">✦</span></h1><p>A little care goes a long way. What can we help with today?</p></div><div class="date-pill">◷ &nbsp;${dateLabel()}</div></div>
      <section class="hero-card"><div class="hero-copy"><div class="hero-kicker"><span>✳</span> YOUR CARE, CONNECTED</div><h2>Feel better about your health.</h2><p>Thoughtful tools and helpful guidance, all in one place for you and your family.</p><button class="button button-primary" type="button" data-page="assistant">Talk to Care AI <span>→</span></button></div><div class="hero-art" aria-hidden="true"><div class="hero-orbit"></div><div class="hero-cross">+</div></div></section>
      <div class="section-heading"><div><h2>How can we help?</h2><p>Care is just a tap away</p></div><button class="link-button" type="button" data-page="hospitals">Explore all care →</button></div>
      <section class="quick-grid">
        ${quickCard("✚", "Book an ambulance", "Emergency support · 108", "ambulance")}
        ${quickCard("▦", "Find a hospital", "Care close to home", "hospitals")}
        ${quickCard("◉", "Find medicines", "Pharmacies & essentials", "medicines")}
        ${quickCard("✳", "Ask Care AI", "Health info, thoughtfully", "assistant")}
      </section>
      <section class="overview-grid">
        <article class="panel"><div class="panel-heading"><h3>Coming up for your health</h3><button class="link-button" type="button" data-page="records">View all →</button></div>
          ${nextAppointment ? `<div class="appointment-row"><div class="appointment-date"><strong>${escapeHTML(nextAppointment.day)}</strong><small>${escapeHTML(nextAppointment.month)}</small></div><div class="appointment-info"><strong>${escapeHTML(nextAppointment.title)}</strong><small>${escapeHTML(nextAppointment.specialty)} · ${escapeHTML(nextAppointment.time)}</small></div><span class="status-chip">Upcoming</span></div>` : `<div class="empty-state">No appointments yet. Add one in your health records.</div>`}
          ${state.appointments[1] ? `<div class="appointment-row"><div class="appointment-date"><strong>${escapeHTML(state.appointments[1].day)}</strong><small>${escapeHTML(state.appointments[1].month)}</small></div><div class="appointment-info"><strong>${escapeHTML(state.appointments[1].title)}</strong><small>${escapeHTML(state.appointments[1].specialty)} · ${escapeHTML(state.appointments[1].time)}</small></div><span class="status-chip">Upcoming</span></div>` : ""}
        </article>
        <article class="panel"><div class="panel-heading"><h3>Today's reminders</h3><button class="link-button" type="button" data-page="reminders">Manage →</button></div>
          ${reminder ? `<div class="reminder-row"><div class="reminder-icon">◷</div><div class="reminder-info"><strong>${escapeHTML(reminder.name)}</strong><small>${escapeHTML(reminder.dose)}</small></div><span class="reminder-time">${escapeHTML(reminder.times[0] || "Today")}</span></div>` : `<div class="empty-state">No medicine reminders set.</div>`}
          <div class="reminder-row"><div class="reminder-icon" style="color:#e39a51;background:#fff5e8">＋</div><div class="reminder-info"><strong>Stay hydrated</strong><small>A gentle nudge to drink water</small></div><span class="reminder-time">All day</span></div>
        </article>
      </section>
      <div class="safety-strip"><span class="safety-icon">♡</span><span class="safety-copy"><strong>Need urgent help?</strong> For emergencies in India, call 112. Ambulance number 108 is available in many states.</span><a href="tel:112" aria-label="Call emergency number 112">Call 112 ↗</a></div>`;
  }

  function quickCard(icon, title, subtitle, page) {
    return `<button type="button" class="quick-card" data-page="${page}"><span class="quick-icon" aria-hidden="true">${icon}</span><span class="quick-copy"><strong>${title}</strong><small>${subtitle}</small></span></button>`;
  }

  function renderSearch(placeholder) {
    return `<label class="search-box"><span aria-hidden="true">⌕</span><input id="page-search" type="search" value="${escapeHTML(state.search)}" placeholder="${placeholder}" aria-label="${placeholder}"><span aria-hidden="true">↵</span></label>`;
  }

  function renderHospitals() {
    const filterNames = ["All", "Emergency", "ICU", "Cardiology", "Neurology"];
    const filtered = hospitals.filter((hospital) => {
      const query = state.search.toLowerCase();
      const matchesQuery = !query || [hospital.name, hospital.type, hospital.area, ...hospital.facilities].join(" ").toLowerCase().includes(query);
      const matchesFilter = state.hospitalFilter === "All" || hospital.facilities.includes(state.hospitalFilter);
      return matchesQuery && matchesFilter;
    });
    const cards = filtered.map((hospital, index) => `
      <article class="facility-card"><div class="facility-top"><span class="facility-mark">▦</span><div class="facility-title"><h3>${escapeHTML(hospital.name)}</h3><p>${escapeHTML(hospital.type)} · ${escapeHTML(hospital.area)}</p></div><span class="tag">★ ${hospital.rating}</span></div>
      <div class="facility-body">${hospital.facilities.map(escapeHTML).join(" · ")}<br>${hospital.distance} away · Call ${escapeHTML(hospital.phone)}</div>
      <div class="facility-stats"><span class="tiny-stat available">${hospital.beds} beds shown available*</span><span class="tiny-stat">24/7 emergency*</span></div>
      <div class="facility-actions"><button class="button button-soft button-small" type="button" data-action="hospital-info" data-index="${indexOfHospital(hospital)}">Hospital details</button><button class="button button-blue button-small" type="button" data-action="bed-request" data-index="${indexOfHospital(hospital)}">Request a bed</button></div></article>`).join("");
    return `${pageHeader("Hospitals near you", "Explore nearby hospitals and care options.", renderSearch("Search by hospital, area or specialty"))}
      <div class="notice">Demo listings only. Hospital details and bed availability are sample data and are not live-confirmed. Call the hospital directly to verify.</div>
      <div class="filter-row">${filterNames.map((name) => `<button type="button" class="filter-chip ${state.hospitalFilter === name ? "active" : ""}" data-filter="${name}">${name}</button>`).join("")}</div>
      <div class="result-meta">${filtered.length} hospitals in your area · Sample locations around Mumbai</div>
      <section class="facility-grid">${cards || `<div class="empty-state">No hospitals match that search. Try another name, area or facility.</div>`}</section>`;
  }

  function indexOfHospital(hospital) { return hospitals.indexOf(hospital); }

  function renderBeds() {
    const filtered = hospitals.filter((hospital) => !state.search || `${hospital.name} ${hospital.area} ${hospital.facilities.join(" ")}`.toLowerCase().includes(state.search.toLowerCase()));
    return `${pageHeader("Find a hospital bed", "Compare sample availability and send a non-binding admission request.", renderSearch("Search hospitals or locations"))}
      <div class="notice">Availability is simulated for this prototype and changes are not connected to hospitals. An admission request here does not reserve a bed.</div>
      <div class="filter-row"><span class="filter-chip active">All bed types</span><span class="filter-chip">General</span><span class="filter-chip">ICU</span><span class="filter-chip">Maternity</span><span class="filter-chip">Emergency</span></div>
      <div class="bed-list">${filtered.map((hospital) => `<article class="bed-row"><span class="facility-mark">▦</span><div class="bed-hospital"><strong>${escapeHTML(hospital.name)}</strong><small>${escapeHTML(hospital.area)} · ${hospital.distance} · ★ ${hospital.rating}</small></div><div class="bed-metric"><strong>${hospital.beds}</strong><small>General*</small></div><div class="bed-metric"><strong>${Math.max(1, Math.floor(hospital.beds / 3))}</strong><small>ICU*</small></div><button type="button" class="button button-blue button-small" data-action="bed-request" data-index="${indexOfHospital(hospital)}">Request admission</button></article>`).join("") || `<div class="empty-state">No hospitals found for that search.</div>`}</div>`;
  }

  function renderMedicines() {
    const filtered = medicines.filter((medicine) => !state.search || `${medicine.name} ${medicine.brand} ${medicine.category}`.toLowerCase().includes(state.search.toLowerCase()));
    return `${pageHeader("Find your medicines", "Search everyday essentials and discover nearby pharmacies.", renderSearch("Search a medicine or health essential"))}
      <div class="notice">Medicine names and prices are illustrative only. Always follow a licensed clinician's advice and check the package and pharmacy before purchase.</div>
      <div class="section-heading"><div><h2>Popular near you</h2><p>Sample catalogue · Mumbai</p></div><button class="link-button" type="button" data-action="pharmacy-map">Pharmacies near me →</button></div>
      <section class="medicine-grid">${filtered.map((medicine, index) => `<article class="medicine-card"><div class="medicine-top"><span class="medicine-art">${medicine.icon}</span><span class="tag">${escapeHTML(medicine.category)}</span></div><h3>${escapeHTML(medicine.name)}</h3><p>${escapeHTML(medicine.brand)}</p><div class="medicine-price"><strong>${escapeHTML(medicine.price)}</strong><small>indicative price</small></div><button type="button" class="button button-soft button-small" data-action="medicine-order" data-index="${indexOfMedicine(medicine)}">Find nearby pharmacy</button></article>`).join("") || `<div class="empty-state">No medicines match your search. Try another name.</div>`}</section>`;
  }

  function indexOfMedicine(medicine) { return medicines.indexOf(medicine); }

  function renderAssistant() {
    const messages = state.chat.length ? state.chat.map((message) => `<div class="chat-message ${message.role === "user" ? "user" : ""}">${escapeHTML(message.text)}</div>`).join("") : `<div class="chat-message"><strong>Hi, I'm Care AI.</strong><br>I can share general health information and help you think through next steps. Tell me what's on your mind — I can't diagnose or replace a healthcare professional.</div>`;
    return `${pageHeader("A little guidance, right here", "Share a health question to get general information and care-navigation tips.")}
      <div class="ai-layout"><section class="ai-card"><div class="ai-card-head"><span class="ai-spark">✳</span><span><h3>Care AI assistant</h3><p>General information · Not a diagnosis</p></span><span class="tag" style="margin-left:auto">● ONLINE DEMO</span></div>
        <div class="chat-area" id="chat-area">${messages}</div>
        <form class="chat-compose" id="chat-form"><textarea name="question" placeholder="Describe what you'd like general information about..." aria-label="Your health question" required maxlength="800"></textarea><button class="button button-blue" aria-label="Send message" type="submit">↑</button></form>
        <p class="care-note">Care AI shares general educational information, not a diagnosis or personalized treatment. Avoid sharing names, contact details or other sensitive information.</p></section>
        <aside class="side-panel"><section class="info-card"><h3>Not sure where to start?</h3><p>Try asking about symptoms, general wellness or when it may help to speak with a clinician.</p><button class="suggestion" type="button" data-prompt="What are some general reasons people experience a headache?">“What can cause a headache?”</button><button class="suggestion" type="button" data-prompt="When should someone talk to a doctor about a persistent cough?">“When should I talk to a doctor?”</button><button class="suggestion" type="button" data-prompt="Share some general tips for staying hydrated in warm weather.">“Tips for staying hydrated”</button></section>
        <section class="emergency-card"><h3>Is this an emergency?</h3><p>If someone is in immediate danger, seek emergency help now. This assistant is not monitored and cannot dispatch services.</p><a class="emergency-call" href="tel:112"><span>Call India's emergency number</span><strong>112 ↗</strong></a><p style="margin:10px 0 0">Ambulance 108 is also available in many states.</p></section></aside></div>`;
  }

  function renderAmbulance() {
    return `${pageHeader("Ambulance support", "See a simulated journey and emergency contact information.")}
      <div class="notice">This map and vehicle location are simulated. No ambulance has been contacted, dispatched or confirmed through Carely.</div>
      <div class="ambulance-layout"><section class="map-panel" aria-label="Illustrative map of Mumbai"><div class="map-river"></div><div class="map-road"></div><div class="map-road second"></div><div class="map-legend"><strong>● SIMULATED</strong> &nbsp; Illustrative Mumbai map</div><div class="map-pin you" title="Your approximate demo location"><span>●</span></div>${state.tracking ? `<div class="map-pin ambulance" title="Simulated ambulance"><span>✚</span></div>` : ""}<div class="map-distance">${state.tracking ? "Simulated · 2.4 km away" : "No active trip"}</div></section>
      <section class="dispatch-card"><h3>${state.tracking ? "Demo trip in progress" : "Need emergency help?"}</h3><p>${state.tracking ? "This animated example is for demonstration only. No driver or emergency team has been notified." : "For a real emergency, call your local emergency service directly. Carely cannot dispatch an ambulance."}</p>
        ${state.tracking ? `<div class="dispatch-status"><i></i><span><strong>Simulated vehicle en route</strong><small>Illustrative ETA · approximately 8 min</small></span></div><div class="step-list"><div class="step done"><span class="step-dot">✓</span><span>Request demonstration started</span></div><div class="step done"><span class="step-dot">2</span><span>Vehicle location simulated</span></div><div class="step"><span class="step-dot">3</span><span>Arrival is not confirmed</span></div></div><button type="button" class="button button-ghost button-wide" data-action="stop-tracking">End demo</button>` : `<button type="button" class="button button-blue button-wide" data-action="start-tracking">Preview simulated tracking</button><p style="margin:9px 0 0;text-align:center;font-size:8px">Does not contact emergency services</p>`}
        <div style="height:1px;margin:15px 0;background:#edf1f4"></div><div class="panel-heading"><h3>Emergency contacts in India</h3></div><a class="emergency-call" href="tel:112"><span>National emergency number</span><strong>112 ↗</strong></a><a class="emergency-call" href="tel:108" style="margin-top:7px;color:#577b77;background:#eaf7f4"><span>Ambulance · available in many states</span><strong>108 ↗</strong></a><p style="margin:9px 0 0">Call availability and response depend on your location and local services.</p></section></div>`;
  }

  function renderReminders() {
    return `${pageHeader("Medicine reminders", "A gentle nudge to help you stay on track.", `<button class="button button-blue" type="button" data-action="add-reminder">＋ Add reminder</button>`)}
      <div class="notice">Reminders are saved in this browser only. Browser notifications are optional and work only while this demo is open. They are not a substitute for medical advice.</div>
      <section class="panel"><div class="panel-heading"><h3>Your reminders</h3><span class="tag">${state.reminders.length} active</span></div><div class="reminder-list">${state.reminders.map((item) => `<article class="reminder-full"><span class="reminder-icon">◷</span><div class="reminder-info"><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.dose)}</small><div class="reminder-times">${item.times.map((time) => `<span>${escapeHTML(time)}</span>`).join("")}</div></div><button class="remove-button" type="button" data-action="remove-reminder" data-id="${escapeHTML(item.id)}" aria-label="Remove ${escapeHTML(item.name)} reminder">×</button></article>`).join("") || `<div class="empty-state">No reminders yet. Add a medicine and schedule a reminder.</div>`}</div></section>`;
  }

  function renderRecords() {
    return `${pageHeader("Your health records", "Keep a simple list of reports and appointments in your browser.", `<button class="button button-blue" type="button" data-action="add-record">＋ Add a record</button>`)}
      <div class="notice">Demo privacy: record details are stored in this browser's local storage on this device only. This is not encrypted medical storage. Don't add sensitive documents to a shared device.</div>
      <div class="overview-grid"><section class="panel"><div class="panel-heading"><h3>Documents</h3><span class="tag">${state.records.length} records</span></div><div class="record-list">${state.records.map((record) => `<article class="record-row"><span class="record-icon">${escapeHTML(record.icon || "▧")}</span><span class="record-copy"><strong>${escapeHTML(record.name)}</strong><small>${escapeHTML(record.type)} · ${escapeHTML(record.date)}</small></span><button class="link-button" type="button" data-action="record-info" data-id="${escapeHTML(record.id)}">Details</button></article>`).join("") || `<div class="empty-state">No records saved yet. Add a record to get started.</div>`}</div></section>
      <section class="panel"><div class="panel-heading"><h3>Appointments</h3><button class="link-button" type="button" data-action="add-appointment">＋ Add</button></div>${state.appointments.map((appointment) => `<div class="appointment-row"><div class="appointment-date"><strong>${escapeHTML(appointment.day)}</strong><small>${escapeHTML(appointment.month)}</small></div><div class="appointment-info"><strong>${escapeHTML(appointment.title)}</strong><small>${escapeHTML(appointment.specialty)} · ${escapeHTML(appointment.time)}</small></div></div>`).join("") || `<div class="empty-state">No appointments added yet.</div>`}</section></div>`;
  }

  function renderHomecare() {
    const items = [
      ["＋", "Small cuts & scrapes", "Wash your hands. Rinse the wound gently with clean water, apply light pressure for bleeding and cover with a clean dressing. Seek medical care for deep, dirty or persistent wounds."],
      ["◉", "Minor burns", "Cool the area under clean, cool running water for about 20 minutes. Don't use ice, butter or creams. Seek urgent medical attention for large, deep or facial burns."],
      ["♧", "Feeling unwell at home", "Rest, drink fluids if you can and monitor how you feel. Contact a healthcare professional if symptoms worsen, persist or concern you."],
      ["♡", "When to get urgent help", "Call emergency services for trouble breathing, severe chest pain, loss of consciousness, uncontrolled bleeding or any immediate threat to life. Do not wait for an online response."]
    ];
    return `${pageHeader("Care starts at home", "Simple, general guidance for everyday wellbeing.")}
      <div class="notice">This is basic educational information, not medical advice or a substitute for professional care. In an emergency, call 112 in India.</div>
      <div class="service-grid">${items.map(([icon, title, text], index) => `<article class="service-card"><span class="service-icon">${icon}</span><h3>${title}</h3><p>${text}</p>${index === 3 ? `<a class="link-button" href="tel:112">Call 112 ↗</a>` : `<button type="button" class="link-button" data-action="care-help" data-index="${index}">When to consult a doctor →</button>`}</article>`).join("")}</div>
      <section class="panel" style="margin-top:14px"><div class="panel-heading"><h3>Consider speaking with a clinician</h3></div><p style="margin:0;color:#8294a2;font-size:10px;line-height:1.8">If you are worried, symptoms are severe, symptoms persist or you are unsure what to do, contact a qualified healthcare professional. Trust your instincts and seek urgent care if you feel unsafe.</p><button class="button button-soft button-small" style="margin-top:12px" type="button" data-page="hospitals">Find nearby hospitals</button></section>`;
  }

  function renderFamily() {
    const colors = ["linear-gradient(145deg,#69c5b7,#348be2)", "linear-gradient(145deg,#edab7c,#dc7190)", "linear-gradient(145deg,#8c92e9,#55a9c7)", "linear-gradient(145deg,#e4b65f,#e98762)"];
    return `${pageHeader("Family health profiles", "Keep your family's health essentials together on this device.", `<button class="button button-blue" type="button" data-action="add-family">＋ Add family member</button>`)}
      <div class="notice">For demonstration only. Family information is stored locally in this browser and is not encrypted or shared with care providers. Get appropriate consent before adding another person's information.</div>
      <section class="profile-grid">${state.family.map((member, index) => `<article class="family-card"><div class="family-head"><span class="avatar" style="background:${colors[index % colors.length]}">${escapeHTML(initials(member.name))}</span><span><strong>${escapeHTML(member.name)}</strong><small>${escapeHTML(member.relation)}</small></span></div><div class="family-meta"><span>${escapeHTML(member.age)}</span><span>Blood ${escapeHTML(member.blood || "Not added")}</span></div></article>`).join("")}</section>
      <div class="profile-privacy"><strong>Privacy first.</strong> This prototype keeps profiles in browser storage on this device. Use fictional details only. Real health information needs a secure, consent-based service with access controls and encryption.</div>`;
  }

  function renderPage() {
    const page = state.page;
    const renderer = {
      overview: renderOverview, assistant: renderAssistant, ambulance: renderAmbulance,
      hospitals: renderHospitals, beds: renderBeds, medicines: renderMedicines,
      reminders: renderReminders, records: renderRecords, homecare: renderHomecare,
      family: renderFamily
    }[page] || renderOverview;
    $("#page-content").innerHTML = renderer();
    $("#page-content").focus({ preventScroll: true });
    if (page === "assistant") {
      const chat = $("#chat-area");
      chat.scrollTop = chat.scrollHeight;
    }
  }

  function navigate(page) {
    if (!navItems.some((item) => item.id === page)) return;
    state.page = page;
    state.search = "";
    state.hospitalFilter = "All";
    renderNavigation();
    renderPage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openDialog(content) {
    $("#dialog-content").innerHTML = content;
    const dialog = $("#app-dialog");
    if (!dialog.open) dialog.showModal();
  }

  function closeDialog() {
    const dialog = $("#app-dialog");
    if (dialog.open) dialog.close();
  }

  function formDialog(title, subtitle, fields, submitLabel, formType) {
    openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> CARELY DEMO</div><h2 id="dialog-title">${title}</h2><p>${subtitle}</p><form class="stack-form" data-form="${formType}">${fields}<div class="inline-error" role="alert"></div><button class="button button-blue button-wide" type="submit">${submitLabel}</button></form></div>`);
  }

  function addReminderDialog() {
    formDialog("Add a medicine reminder", "Set a helpful prompt. Follow the directions provided by your healthcare professional.", `
      <label class="field-label" for="reminder-name">Medicine name</label><input class="input" id="reminder-name" name="name" maxlength="80" placeholder="e.g. Vitamin D3" required>
      <label class="field-label" for="reminder-dose">Dosage instructions</label><input class="input" id="reminder-dose" name="dose" maxlength="100" placeholder="e.g. 1 tablet · After breakfast" required>
      <label class="field-label" for="reminder-time">Reminder time</label><input class="input" id="reminder-time" name="time" type="time" required>`, "Save reminder", "reminder");
  }

  function addRecordDialog() {
    formDialog("Add a health record", "This demo saves record details only. No file contents are uploaded.", `
      <label class="field-label" for="record-name">Record title</label><input class="input" id="record-name" name="name" maxlength="80" placeholder="e.g. Blood test results" required>
      <label class="field-label" for="record-type">Record type</label><select class="select" id="record-type" name="type" required><option value="">Choose a type</option><option>Lab report</option><option>Prescription</option><option>Vaccination</option><option>Medical history</option><option>Other</option></select>
      <label class="field-label" for="record-file">Optional file name</label><input class="input" id="record-file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" aria-describedby="file-note"><span class="muted" id="file-note">File stays on your device and won't be uploaded or saved in this demo.</span>`, "Save record details", "record");
  }

  function addFamilyDialog() {
    formDialog("Add a family profile", "Only add information with the person's consent. Avoid sensitive details in this demo.", `
      <label class="field-label" for="family-name">Full name</label><input class="input" id="family-name" name="name" maxlength="70" required>
      <div class="form-row"><div><label class="field-label" for="family-relation">Relationship</label><select class="select" id="family-relation" name="relation" required><option value="">Choose</option><option>Partner</option><option>Parent</option><option>Child</option><option>Sibling</option><option>Other</option></select></div><div><label class="field-label" for="family-age">Age</label><input class="input" id="family-age" name="age" type="number" min="0" max="120" placeholder="Years"></div></div>
      <label class="field-label" for="family-blood">Blood group (optional)</label><select class="select" id="family-blood" name="blood"><option value="">Prefer not to add</option><option>A+</option><option>A−</option><option>B+</option><option>B−</option><option>AB+</option><option>AB−</option><option>O+</option><option>O−</option></select>`, "Add profile", "family");
  }

  function addAppointmentDialog() {
    formDialog("Add an appointment", "Appointment details are saved only in this browser in the demo.", `
      <label class="field-label" for="appointment-name">Appointment or clinician</label><input class="input" id="appointment-name" name="name" maxlength="80" required>
      <label class="field-label" for="appointment-details">Specialty or location</label><input class="input" id="appointment-details" name="details" maxlength="100" required>
      <div class="form-row"><div><label class="field-label" for="appointment-date">Date</label><input class="input" id="appointment-date" name="date" type="date" required></div><div><label class="field-label" for="appointment-time">Time</label><input class="input" id="appointment-time" name="time" type="time" required></div></div>`, "Save appointment", "appointment");
  }

  function selectedHospital() {
    const index = Number($("#dialog-content").dataset.hospitalIndex);
    return Number.isInteger(index) ? hospitals[index] : null;
  }

  function showHospitalInfo(index) {
    const hospital = hospitals[Number(index)];
    if (!hospital) return;
    $("#dialog-content").dataset.hospitalIndex = String(index);
    openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> SAMPLE HOSPITAL LISTING</div><h2 id="dialog-title">${escapeHTML(hospital.name)}</h2><p>Demonstration listing near ${escapeHTML(hospital.area)}, Mumbai. Call directly to confirm services and availability.</p><div class="dialog-list"><div><span>Type</span><strong>${escapeHTML(hospital.type)}</strong></div><div><span>Distance</span><strong>${hospital.distance}</strong></div><div><span>Rating</span><strong>★ ${hospital.rating} · sample</strong></div><div><span>Facilities</span><strong>${hospital.facilities.map(escapeHTML).join(", ")}</strong></div><div><span>Phone</span><strong>${escapeHTML(hospital.phone)}</strong></div><div><span>Bed estimate</span><strong>${hospital.beds} · not live-confirmed</strong></div></div><a class="button button-soft button-wide" href="tel:${escapeHTML(hospital.phone.replace(/[^\d+]/g, ""))}">Call hospital to verify</a></div>`);
  }

  function showBedRequest(index) {
    const hospital = hospitals[Number(index)];
    if (!hospital) return;
    $("#dialog-content").dataset.hospitalIndex = String(index);
    formDialog("Request admission information", `Sample request for ${escapeHTML(hospital.name)}. This will not reserve a bed or contact the hospital.`, `
      <div class="notice">This is not an emergency service. For urgent help, call 112 or local services directly.</div>
      <label class="field-label" for="bed-name">Your name</label><input class="input" id="bed-name" name="name" maxlength="70" required>
      <label class="field-label" for="bed-phone">Contact phone</label><input class="input" id="bed-phone" name="phone" type="tel" inputmode="tel" pattern="([+0-9 ()]|-){8,18}" placeholder="+91 98765 43210" required>
      <label class="field-label" for="bed-type">Bed type requested</label><select class="select" id="bed-type" name="type" required><option value="">Choose a type</option><option>General</option><option>ICU</option><option>Maternity</option><option>Emergency</option><option>Not sure</option></select>`, "Preview demo request", "bed");
  }

  function medicineOrder(index) {
    const medicine = medicines[Number(index)];
    if (!medicine) return;
    openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> PHARMACY DEMO</div><h2 id="dialog-title">Nearby pharmacies</h2><p>Example locations for ${escapeHTML(medicine.name)}. Stock and prices are not live-verified. Please confirm availability and consult a pharmacist or clinician when needed.</p><div class="dialog-list"><div><span>HealthFirst Pharmacy</span><strong>0.8 km · Sample stock</strong></div><div><span>Wellness Corner</span><strong>1.6 km · Sample stock</strong></div><div><span>CarePlus Chemist</span><strong>2.2 km · Sample stock</strong></div></div><div class="notice">No order is placed and no payment is taken in this prototype.</div><button type="button" class="button button-blue button-wide" data-action="demo-order">Continue with demo</button></div>`);
  }

  function showRecord(recordId) {
    const record = state.records.find((item) => item.id === recordId);
    if (!record) return;
    openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> LOCAL DEMO RECORD</div><h2 id="dialog-title">${escapeHTML(record.name)}</h2><p>Only record details are kept in this browser. Original report files are not uploaded or stored by the prototype.</p><div class="dialog-list"><div><span>Type</span><strong>${escapeHTML(record.type)}</strong></div><div><span>Added</span><strong>${escapeHTML(record.date)}</strong></div></div></div>`);
  }

  function emergencyAnswer() {
    return "If you or someone else may be in immediate danger, call India's emergency number 112 now. Ambulance number 108 is available in many states. I can't assess emergencies or arrange help. Don't wait for a reply here.";
  }

  function createAIResponse(question) {
    const text = question.toLowerCase();
    if (/\b(chest pain|can't breathe|cannot breathe|trouble breathing|unconscious|not breathing|severe bleeding|stroke|overdose|suicid|emergency)\b/.test(text)) return emergencyAnswer();
    if (/\b(headache|head pain)\b/.test(text)) return "Headaches can have many common causes, such as dehydration, stress, missed meals, eye strain or illness, but I can't determine the cause for you. Resting somewhere comfortable and drinking water may help some people. Speak with a clinician if it is severe, new, recurring or worrying. Sudden severe headache, weakness, confusion or vision problems need urgent medical attention. This is general information, not a diagnosis.";
    if (/\b(cough|cold|sore throat|fever)\b/.test(text)) return "Coughs and cold-like symptoms can happen for many reasons, including common infections or allergies. Rest and fluids may support comfort. A clinician can help if symptoms persist, worsen, you have a high fever, or you have a condition that raises your risk. Seek urgent care for difficulty breathing, confusion or severe symptoms. I can't identify the cause or diagnose you.";
    if (/\bhydr|water|wellness|healthy|exercise|sleep\b/.test(text)) return "General wellbeing habits can include drinking fluids regularly, eating varied foods, moving in ways that feel comfortable and getting consistent rest. Needs differ by person, weather and health conditions, so follow advice from your clinician if you have specific restrictions. This is general educational information.";
    return "There can be many possible reasons for a health concern, and I can't determine which applies to you or provide a diagnosis. If this is persistent, worsening or worrying, consider speaking with a qualified healthcare professional. If there are severe symptoms or immediate danger, call 112 in India; ambulance 108 is available in many states. I can share general health information if you tell me what topic you'd like to understand.";
  }

  function updateSearch(value) {
    const active = $("#page-search");
    const position = active?.selectionStart ?? value.length;
    state.search = value;
    renderPage();
    const next = $("#page-search");
    if (next) {
      next.focus();
      next.setSelectionRange(position, position);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const errorEl = $(".inline-error", form);
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const type = form.dataset.form;

    if (type === "reminder") {
      const name = String(data.get("name") || "").trim();
      const dose = String(data.get("dose") || "").trim();
      const time = String(data.get("time") || "");
      if (!name || !dose || !time) { errorEl.textContent = "Please complete each reminder field."; return; }
      state.reminders.push({ id: crypto.randomUUID(), name, dose, times: [time] });
      if (!saveState()) return;
      closeDialog(); renderPage(); toast("Reminder saved on this device.");
      maybeRequestNotificationPermission();
    } else if (type === "record") {
      const name = String(data.get("name") || "").trim();
      const recordType = String(data.get("type") || "");
      if (!name || !recordType) { errorEl.textContent = "Add a title and select a record type."; return; }
      const today = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date());
      const file = form.elements.file.files?.[0];
      state.records.unshift({ id: crypto.randomUUID(), name: file ? `${name} · ${file.name}` : name, type: recordType, date: today, icon: "▧" });
      if (!saveState()) return;
      closeDialog(); renderPage(); toast("Record details saved on this device. The file itself was not stored.");
    } else if (type === "family") {
      const name = String(data.get("name") || "").trim();
      const relation = String(data.get("relation") || "");
      const age = String(data.get("age") || "");
      if (!name || !relation || (age && (Number(age) < 0 || Number(age) > 120))) { errorEl.textContent = "Please check the name, relationship and age."; return; }
      state.family.push({ id: crypto.randomUUID(), name, relation, age: age ? `${age} years` : "Age not added", blood: String(data.get("blood") || "Not added") });
      if (!saveState()) return;
      closeDialog(); renderPage(); toast("Family profile added to this device.");
    } else if (type === "appointment") {
      const date = new Date(`${data.get("date")}T00:00:00`);
      if (Number.isNaN(date.getTime())) { errorEl.textContent = "Please choose a valid date."; return; }
      state.appointments.push({
        title: String(data.get("name")).trim(),
        specialty: String(data.get("details")).trim(),
        day: new Intl.DateTimeFormat("en-IN", { day: "2-digit" }).format(date),
        month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
        time: new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit" }).format(new Date(`${data.get("date")}T${data.get("time")}`))
      });
      if (!saveState()) return;
      closeDialog(); renderPage(); toast("Appointment saved on this device.");
    } else if (type === "bed") {
      const phone = String(data.get("phone") || "").replace(/[^\d]/g, "");
      if (phone.length < 8 || phone.length > 15) { errorEl.textContent = "Enter a valid contact number."; return; }
      const hospital = selectedHospital();
      closeDialog();
      openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> DEMONSTRATION ONLY</div><h2 id="dialog-title">Request preview</h2><p>Your sample request for ${escapeHTML(hospital?.name || "the selected hospital")} is ready. It has not been sent, saved or shared.</p><div class="notice">This is not a reservation or confirmation. For availability, contact the hospital directly. For emergencies, call 112.</div><button type="button" class="button button-blue button-wide" data-action="close-demo-request">Got it</button></div>`);
    }
  }

  function maybeRequestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") toast("Browser notifications enabled while this demo is open.");
      }).catch(() => toast("Reminder saved. Browser notifications aren't available in this browser."));
    }
  }

  const notifiedMinute = new Set();
  function scheduleReminderChecks() {
    if (window.carelyReminderTimer) return;
    window.carelyReminderTimer = window.setInterval(() => {
      const now = new Date();
      const current = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const key = `${now.toDateString()}-${current}`;
      if (notifiedMinute.has(key)) return;
      const due = state.reminders.filter((reminder) => reminder.times.includes(current));
      if (!due.length) return;
      notifiedMinute.add(key);
      due.forEach((reminder) => {
        toast(`Reminder: ${reminder.name} · ${reminder.dose}`);
        if ("Notification" in window && Notification.permission === "granted" && document.visibilityState === "hidden") {
          new Notification("Carely medicine reminder", { body: `${reminder.name} · ${reminder.dose}` });
        }
      });
    }, 15000);
  }

  document.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) { event.preventDefault(); navigate(pageButton.dataset.page); return; }

    const filter = event.target.closest("[data-filter]");
    if (filter) { state.hospitalFilter = filter.dataset.filter; renderPage(); return; }

    const prompt = event.target.closest("[data-prompt]");
    if (prompt) {
      const textarea = $("#chat-form textarea");
      if (textarea) { textarea.value = prompt.dataset.prompt; textarea.focus(); }
      return;
    }

    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    switch (action) {
      case "notifications": toast("You're all caught up. Notifications in this demo are local to this device."); break;
      case "add-reminder": addReminderDialog(); break;
      case "add-record": addRecordDialog(); break;
      case "add-family": addFamilyDialog(); break;
      case "add-appointment": addAppointmentDialog(); break;
      case "hospital-info": showHospitalInfo(event.target.closest("[data-action]").dataset.index); break;
      case "bed-request": showBedRequest(event.target.closest("[data-action]").dataset.index); break;
      case "medicine-order": medicineOrder(event.target.closest("[data-action]").dataset.index); break;
      case "pharmacy-map": toast("Nearby pharmacy locations shown are examples only."); break;
      case "start-tracking":
        state.tracking = true; renderPage(); toast("Demo tracking started. No ambulance service was contacted."); break;
      case "stop-tracking":
        state.tracking = false; renderPage(); toast("Simulated trip ended."); break;
      case "remove-reminder": {
        const id = event.target.closest("[data-id]")?.dataset.id;
        state.reminders = state.reminders.filter((item) => item.id !== id);
        if (saveState()) { renderPage(); toast("Reminder removed."); }
        break;
      }
      case "record-info": showRecord(event.target.closest("[data-id]")?.dataset.id); break;
      case "demo-order": closeDialog(); toast("Demo only: no order placed and no payment taken."); break;
      case "close-demo-request": closeDialog(); break;
      case "care-help": navigate("assistant"); break;
      default: break;
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "page-search") updateSearch(event.target.value);
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "auth-form") {
      event.preventDefault();
      const form = event.target;
      if (!form.reportValidity()) return;
      const email = String(form.elements.email.value).trim().toLowerCase();
      const password = String(form.elements.password.value);
      const name = String(form.elements.name.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
        $("#auth-error").textContent = "Enter a valid email address and a password of at least 6 characters.";
        return;
      }
      if (authMode === "register" && name.length < 2) {
        $("#auth-error").textContent = "Please enter your name.";
        return;
      }
      state.user = { name: name || email.split("@")[0], email };
      saveState();
      showApp();
      toast(authMode === "register" ? "Demo account created on this device." : "You're signed in to the local demo.");
      return;
    }
    if (event.target.id === "chat-form") {
      event.preventDefault();
      const textarea = event.target.elements.question;
      const question = textarea.value.trim();
      if (!question) return;
      state.chat.push({ role: "user", text: question }, { role: "assistant", text: createAIResponse(question) });
      state.chat = state.chat.slice(-12);
      saveState();
      renderPage();
    }
    if (event.target.matches("[data-form]")) handleFormSubmit(event);
  });

  $("#auth-switch").addEventListener("click", () => {
    authMode = authMode === "signin" ? "register" : "signin";
    updateAuthMode();
  });
  $("#profile-button").addEventListener("click", () => showProfileMenu());
  $("#top-avatar").addEventListener("click", () => showProfileMenu());

  function showProfileMenu() {
    const name = escapeHTML(state.user?.name || "Aarav Mehta");
    const email = escapeHTML(state.user?.email || "demo@carely.app");
    openDialog(`<div class="dialog-body"><div class="eyebrow"><span class="eyebrow-dot"></span> YOUR ACCOUNT</div><h2 id="dialog-title">${name}</h2><p>${email}</p><div class="notice">Demo account only. Your profile is stored in this browser and is not a verified login.</div><button type="button" class="button button-ghost button-wide" data-action="sign-out">Sign out</button><button type="button" class="button button-ghost button-wide" style="margin-top:8px;color:#ba5e56" data-action="clear-demo">Clear local demo data</button></div>`);
  }

  document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "sign-out") {
      closeDialog();
      state.user = null;
      saveState();
      authMode = "signin";
      showAuth();
    } else if (action === "clear-demo") {
      try { localStorage.removeItem(STORE_KEY); } catch (error) { console.warn("Carely demo data could not be cleared.", error); }
      state = structuredClone(initialState);
      closeDialog();
      authMode = "signin";
      showAuth();
      toast("Local demo data cleared.");
    }
  });

  $("#app-dialog").addEventListener("click", (event) => {
    if (event.target === $("#app-dialog")) closeDialog();
  });

  if (state.user?.email) showApp();
  else showAuth();
})();
