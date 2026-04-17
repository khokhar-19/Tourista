const packagePrices = {
  "Bali Premium Escape": 68000,
  "Dubai Family Delight": 82000,
  "Kerala Backwater Retreat": 39000,
  "Goa College Break": 24000
};

function getStoredUser() {
  const localUser = localStorage.getItem("tourvistaUser");
  const sessionUser = sessionStorage.getItem("tourvistaUser");
  return JSON.parse(localUser || sessionUser || "null");
}

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatDate(dateString) {
  if (!dateString) return "Select dates";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function setHomepageUser() {
  const user = getStoredUser();
  const welcomeMessage = document.getElementById("welcomeMessage");
  const navUserChip = document.getElementById("navUserChip");
  const userMenu = document.getElementById("userMenu");
  const loginButton = document.getElementById("loginButton");

  if (welcomeMessage) {
    welcomeMessage.textContent = user ? `Welcome, ${user.name}` : "Welcome, Guest";
  }

  if (navUserChip && userMenu) {
    if (user) {
      navUserChip.textContent = user.name;
      userMenu.classList.remove("d-none");
      loginButton?.classList.add("d-none");
    } else {
      userMenu.classList.add("d-none");
      loginButton?.classList.remove("d-none");
    }
  }
}

function initLogoutMenu() {
  const logoutButton = document.getElementById("logoutButton");
  if (!logoutButton) return;

  logoutButton.addEventListener("click", () => {
    localStorage.removeItem("tourvistaUser");
    sessionStorage.removeItem("tourvistaUser");
    window.location.href = "index.html";
  });
}

function renderBookings() {
  const bookingList = document.getElementById("bookingList");
  const emptyState = document.getElementById("bookingEmptyState");
  if (!bookingList || !emptyState) return;

  // Active packages are persisted after the simulated payment completes.
  const storedBookings = JSON.parse(localStorage.getItem("tourvistaActiveBookings") || "[]");
  bookingList.innerHTML = "";

  if (!storedBookings.length) {
    emptyState.classList.remove("d-none");
    return;
  }

  emptyState.classList.add("d-none");

  storedBookings.forEach((booking) => {
    const column = document.createElement("div");
    column.className = "col-md-6 col-xl-4";
    column.innerHTML = `
      <div class="info-card">
        <span class="section-pill">Running</span>
        <h3>${booking.packageName}</h3>
        <p><strong>Travel Dates:</strong> ${formatDate(booking.travelFrom)} - ${formatDate(booking.travelTo)}</p>
        <p><strong>Status:</strong> ${booking.status}</p>
        <div class="card-meta">${formatCurrency(booking.total)}</div>
      </div>
    `;
    bookingList.appendChild(column);
  });
}

function initLoginPage() {
  const loginForm = document.getElementById("loginForm");
  const loginStatus = document.getElementById("loginStatus");
  if (!loginForm || !loginStatus) return;

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("loginName").value.trim();
    const email = document.getElementById("loginEmail").value.trim();
    const rememberUser = document.getElementById("rememberUser").checked;
    const user = { name, email };

    // Save the user in localStorage or sessionStorage based on the checkbox.
    if (rememberUser) {
      localStorage.setItem("tourvistaUser", JSON.stringify(user));
      sessionStorage.removeItem("tourvistaUser");
    } else {
      sessionStorage.setItem("tourvistaUser", JSON.stringify(user));
      localStorage.removeItem("tourvistaUser");
    }

    loginStatus.textContent = `Login successful. Welcome, ${name}. Redirecting to homepage...`;
    loginStatus.classList.remove("d-none");

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1400);
  });
}

function calculateBooking() {
  const packageName = document.getElementById("packageName").value;
  const travelFrom = document.getElementById("travelFrom").value;
  const travelTo = document.getElementById("travelTo").value;
  const travelers = Math.max(Number(document.getElementById("travelers").value) || 1, 1);
  const hotelCategory = Number(document.getElementById("hotelCategory").value || 0);
  const airportTransfer = Number(document.getElementById("airportTransfer").value || 0);
  const addonChecks = [...document.querySelectorAll(".addon-check")];
  const addons = addonChecks.reduce((sum, item) => sum + (item.checked ? Number(item.value) : 0), 0);
  const basePrice = packagePrices[packageName] || 0;
  const upgrades = hotelCategory + airportTransfer;
  const total = (basePrice + addons + upgrades) * travelers;

  document.getElementById("summaryPackage").textContent = packageName;
  document.getElementById("summaryDates").textContent = `${formatDate(travelFrom)} - ${formatDate(travelTo)}`;
  document.getElementById("summaryTravelers").textContent = travelers;
  document.getElementById("summaryAddons").textContent = formatCurrency(addons);
  document.getElementById("summaryUpgrades").textContent = formatCurrency(upgrades);
  document.getElementById("summaryTotal").textContent = formatCurrency(total);

  return { packageName, travelFrom, travelTo, travelers, addons, upgrades, total };
}

function initBookingPage() {
  const bookingForm = document.getElementById("bookingForm");
  const payNowButton = document.getElementById("payNowButton");
  const bookingStatus = document.getElementById("bookingStatus");
  if (!bookingForm || !payNowButton || !bookingStatus) return;

  const refreshSummary = () => calculateBooking();

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    refreshSummary();
  });

  ["packageName", "travelFrom", "travelTo", "travelers", "hotelCategory", "airportTransfer"].forEach((id) => {
    const field = document.getElementById(id);
    field?.addEventListener("input", refreshSummary);
    field?.addEventListener("change", refreshSummary);
  });

  document.querySelectorAll(".addon-check").forEach((checkbox) => {
    checkbox.addEventListener("change", refreshSummary);
  });

  payNowButton.addEventListener("click", () => {
    const summary = refreshSummary();

    if (!summary.travelFrom || !summary.travelTo) {
      bookingStatus.textContent = "Please choose travel dates before proceeding to payment.";
      bookingStatus.classList.remove("d-none");
      return;
    }

    if (new Date(summary.travelFrom) > new Date(summary.travelTo)) {
      bookingStatus.textContent = "The return date must be after the start date.";
      bookingStatus.classList.remove("d-none");
      return;
    }

    // Store the selected booking so the payment page can load a live summary.
    const user = getStoredUser();
    const bookingDraft = {
      ...summary,
      userName: user ? user.name : "Guest Traveler",
      status: "Running"
    };

    localStorage.setItem("tourvistaBookingDraft", JSON.stringify(bookingDraft));
    window.location.href = "payment.html";
  });

  refreshSummary();
}

function initPaymentPage() {
  const paymentPackage = document.getElementById("paymentPackage");
  if (!paymentPackage) return;

  const draft = JSON.parse(localStorage.getItem("tourvistaBookingDraft") || "null");
  const paymentStatus = document.getElementById("paymentStatus");
  const proceedButton = document.getElementById("proceedPaymentButton");
  const upiPanel = document.getElementById("upiPanel");

  if (!draft) {
    window.location.href = "booking.html";
    return;
  }

  document.getElementById("paymentPackage").textContent = draft.packageName;
  document.getElementById("paymentDates").textContent = `${formatDate(draft.travelFrom)} - ${formatDate(draft.travelTo)}`;
  document.getElementById("paymentTravelers").textContent = draft.travelers;
  document.getElementById("paymentTotal").textContent = formatCurrency(draft.total);

  const paymentMethods = [...document.querySelectorAll('input[name="paymentMethod"]')];

  function updatePaymentSelection() {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    document.querySelectorAll(".payment-method").forEach((card) => card.classList.remove("active-option"));
    paymentMethods.forEach((input) => {
      if (input.checked) {
        input.closest(".payment-method")?.classList.add("active-option");
      }
    });
    upiPanel.classList.toggle("d-none", selectedMethod !== "UPI");
  }

  paymentMethods.forEach((input) => input.addEventListener("change", updatePaymentSelection));
  updatePaymentSelection();

  proceedButton.addEventListener("click", () => {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    const selectedUpi = document.querySelector('input[name="upiApp"]:checked')?.value || "";

    if (selectedMethod === "UPI" && !selectedUpi) {
      paymentStatus.textContent = "Please select a UPI app before proceeding.";
      paymentStatus.classList.remove("d-none");
      return;
    }

    // Move the paid draft into the active-bookings collection for homepage rendering.
    const activeBookings = JSON.parse(localStorage.getItem("tourvistaActiveBookings") || "[]");
    activeBookings.unshift({
      ...draft,
      paymentMethod: selectedMethod === "UPI" ? selectedUpi : selectedMethod
    });

    localStorage.setItem("tourvistaActiveBookings", JSON.stringify(activeBookings));
    localStorage.removeItem("tourvistaBookingDraft");
    window.location.href = "success.html";
  });
}

function initSuccessPage() {
  const countdown = document.getElementById("redirectCountdown");
  if (!countdown) return;

  let seconds = 4;
  const timer = setInterval(() => {
    seconds -= 1;
    countdown.textContent = seconds;
    if (seconds <= 0) {
      clearInterval(timer);
      window.location.href = "index.html";
    }
  }, 1000);
}

document.addEventListener("DOMContentLoaded", () => {
  setHomepageUser();
  initLogoutMenu();
  renderBookings();
  initLoginPage();
  initBookingPage();
  initPaymentPage();
  initSuccessPage();
});
