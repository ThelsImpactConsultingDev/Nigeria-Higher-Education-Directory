(function(){
"use strict";

var INTERVAL_MS = 3 * 60 * 1000;
var STORAGE_KEY = "nhedFeedbackDone";

function isDone(){
  try { return localStorage.getItem(STORAGE_KEY) === "1"; } catch(e){ return false; }
}
function markDone(){
  try { localStorage.setItem(STORAGE_KEY, "1"); } catch(e){}
}

if (isDone()) return;

var overlay = document.getElementById("fbOverlay");
if (!overlay) return;

var formView = document.getElementById("fbFormView");
var thanks = document.getElementById("fbThanks");
var closeBtn = document.getElementById("fbClose");
var sendBtn = document.getElementById("fbSend");
var meth = document.getElementById("fbMeth");
var cbox = document.getElementById("fbCbox");
var clabel = document.getElementById("fbClabel");
var cin = document.getElementById("fbCinput");
var err = document.getElementById("fbErr");
var q1 = document.getElementById("fbQ1");
var q2 = document.getElementById("fbQ2");
var consent = document.getElementById("fbConsent");

var timer = null;

function showPopup(){
  if (isDone()) { stopLoop(); return; }
  overlay.classList.add("open");
}
function hidePopup(){
  overlay.classList.remove("open");
}
function stopLoop(){
  if (timer) { clearInterval(timer); timer = null; }
  hidePopup();
}

meth.onchange = function(){
  err.textContent = "";
  if (meth.value === "Email"){
    cbox.style.display = "block"; clabel.textContent = "Email address"; cin.placeholder = "name@example.com";
  } else if (meth.value === "WhatsApp"){
    cbox.style.display = "block"; clabel.textContent = "WhatsApp number (with country code)"; cin.placeholder = "+234...";
  } else {
    cbox.style.display = "none";
  }
};

sendBtn.onclick = function(){
  var checked = document.querySelectorAll("#fbQ3 input:checked").length;
  if (!q1.value || !q2.value){ err.textContent = "Answer the first two questions."; return; }
  if (checked < 1 || checked > 3){ err.textContent = "Pick 1 to 3 options for what to add next."; return; }
  if (!meth.value){ err.textContent = "Choose how we should reach you."; return; }
  if (meth.value === "Email" || meth.value === "WhatsApp"){
    if (!cin.value.trim()){ err.textContent = "Enter your contact detail."; return; }
    if (!consent.checked){ err.textContent = "Tick the consent box so we can contact you."; return; }
  }
  formView.style.display = "none";
  thanks.style.display = "block";
  markDone();
  stopLoop();
  setTimeout(hidePopup, 2200);
};

closeBtn.onclick = function(){
  // Closing only hides it for now -- it keeps coming back every INTERVAL_MS
  // until the visitor actually submits the form.
  hidePopup();
};

// First prompt a little after load, then repeat every 3 minutes until submitted.
setTimeout(showPopup, INTERVAL_MS);
timer = setInterval(showPopup, INTERVAL_MS);

})();
