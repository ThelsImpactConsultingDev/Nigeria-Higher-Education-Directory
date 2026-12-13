(function(){
"use strict";

var INTERVAL_MS = 3 * 60 * 1000;
var STORAGE_KEY = "nhedFeedbackDone";
// FormSubmit.co needs no account: first real submission sends a one-time
// confirmation email to this address, which must be clicked once to start
// forwarding. No code change needed to point it elsewhere later -- just
// swap the address.
var FORM_ENDPOINT = "https://formsubmit.co/ajax/researchdata.thels@gmail.com";
// Apps Script web app bound to the "Nigeria Higher Ed Directory — Feedback
// Responses" Google Sheet; appends one row per submission. Best-effort only
// -- a failure here never blocks the FormSubmit email send above, since that
// one drives the on-page success/error state.
var SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbzmwd3GNH4X-lLjiKyx305D3DTjAXI6GUj2XQJE93kZijPOCgrX6ol_Tkro4P18pC05/exec";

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
var note = document.getElementById("fbNote");
var firstName = document.getElementById("fbFirstName");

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
  var checkedBoxes = document.querySelectorAll("#fbQ3 input:checked");
  if (!q1.value || !q2.value){ err.textContent = "Answer the first two questions."; return; }
  if (checkedBoxes.length < 1 || checkedBoxes.length > 3){ err.textContent = "Pick 1 to 3 options for what to add next."; return; }
  if (!meth.value){ err.textContent = "Choose how we should reach you."; return; }
  if (meth.value === "Email" || meth.value === "WhatsApp"){
    if (!cin.value.trim()){ err.textContent = "Enter your contact detail."; return; }
    if (!consent.checked){ err.textContent = "Tick the consent box so we can contact you."; return; }
  }

  var wantNext = [];
  checkedBoxes.forEach(function(box){ wantNext.push(box.closest("label").textContent.trim()); });

  var payload = {
    _subject: "Nigeria Higher Education Directory — feedback",
    "Respondent type": q1.value,
    "Found what they needed": q2.value,
    "Wants added next": wantNext.join(", "),
    "Missing/wrong note": note.value.trim() || "(none)",
    "Contact method": meth.value,
    "Contact detail": meth.value === "None" ? "(not provided)" : cin.value.trim(),
    "First name": firstName.value.trim() || "(not provided)",
    "Page URL": location.href,
  };

  err.textContent = "";
  sendBtn.disabled = true;
  sendBtn.textContent = "Sending…";

  // Fire-and-forget copy into the Sheet. text/plain avoids a CORS preflight
  // that the Apps Script endpoint doesn't handle; its contents are still the
  // same JSON string, which doPost() there parses the same way.
  fetch(SHEET_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  }).catch(function(){ /* non-fatal -- email send below still has to succeed */ });

  fetch(FORM_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(payload),
  }).then(function(res){
    if (!res.ok) throw new Error("bad status");
    formView.style.display = "none";
    thanks.style.display = "block";
    markDone();
    stopLoop();
    setTimeout(hidePopup, 2200);
  }).catch(function(){
    err.textContent = "Couldn't send that just now — please try again.";
    sendBtn.disabled = false;
    sendBtn.textContent = "Send feedback";
  });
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
