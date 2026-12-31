// === azure logic app endpoints ===
const IUPS = "https://prod-16.spaincentral.logic.azure.com:443/workflows/132bd331d41745dcb504764dc882d09c/triggers/When_an_HTTP_request_is_received/paths/invoke?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=pGdIEzmzpY62oxRKeBbQbi0HVzJYiU0WC9d9O9JhFM8";

const RAI = "https://prod-25.spaincentral.logic.azure.com:443/workflows/05125a3d47944c588c90f5624bad67a6/triggers/When_an_HTTP_request_is_received/paths/invoke?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=8zxv6OUimnSJt14o5hqCu7_9XnrvNlDpCsZP7n9u00k";

// rips, uips and dips are split in two parts so trainerID/id can go in the middle (same idea as lab 9 DIA)
const RIPS1 = "https://prod-08.spaincentral.logic.azure.com/workflows/eace1edf887d406cb2fca5adce0b17f7/triggers/When_an_HTTP_request_is_received/paths/invoke/rest/v1/photos/";
const RIPS2 = "?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=6udbxgzK9No-Vx1UqQd6R_l9TQ2M7biAiK1Gn8PE1Zg";

const UIPS1 = "https://prod-12.spaincentral.logic.azure.com/workflows/50cb2881f2bb4015ad100e0cd5f7106d/triggers/When_an_HTTP_request_is_received/paths/invoke/rest/v1/photos/";
const UIPS2 = "?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=FVYY16oyt_RKRCj9wjR7wkDzjnYl4q2s7j2nivhbEGY";

const DIPS1 = "https://prod-08.spaincentral.logic.azure.com/workflows/108069fe5ba1417da0e49473c08051c9/triggers/When_an_HTTP_request_is_received/paths/invoke/rest/v1/photos/";
const DIPS2 = "?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=M_wWx7r3x1yrHkOmndyN3IxEd1vQYB0xBcAfkZFNQxg";

// keeps the records from RAI and the photo that's open in the detail panel
let allPhotos = [];
let current = null;

// === jquery handlers ===
$(document).ready(function () {
  $("#subNewForm").click(uploadPhoto);
  $("#retPhotos").click(getPhotos);
  $("#filterClient, #filterWeek").change(showGallery);
  $("#saveFeedback").click(saveFeedback);
  $("#deletePhoto").click(deletePhoto);
  $("#translateBtn").click(translatePhoto);

  // remove the red message once the user starts typing
  $("#clientID, #clientName").on("input", function () {
    $(this).removeClass("is-invalid");
  });
});

// builds the url for one photo: part1 + trainerID/id + part2
function photoUrl(part1, part2, trainerID, id) {
  return part1 + encodeURIComponent(trainerID) + "/" + id + part2;
}

// === IUPS: upload a new photo ===
function uploadPhoto() {
  const file = $("#UpFile")[0].files[0];
  if (!file) {
    $("#uploadMsg").text("Please choose a photo first.");
    return;
  }

  // stop the upload if client id or name is empty, red message shows under the empty box
  const idEmpty = $("#clientID").val().trim() === "";
  const nameEmpty = $("#clientName").val().trim() === "";
  $("#clientID").toggleClass("is-invalid", idEmpty);
  $("#clientName").toggleClass("is-invalid", nameEmpty);
  if (idEmpty || nameEmpty) {
    $("#uploadMsg").text("");
    return;
  }

  // trainer dropdown value looks like "t-001|Alex"
  const trainer = $("#trainer").val().split("|");

  const submitData = new FormData();
  submitData.append("FileName", file.name);
  submitData.append("clientID", $("#clientID").val());
  submitData.append("clientName", $("#clientName").val());
  submitData.append("trainerID", trainer[0]);
  submitData.append("trainerName", trainer[1]);
  submitData.append("weekNumber", $("#weekNumber").val());
  submitData.append("photoAngle", $("#photoAngle").val());
  submitData.append("clientNotes", $("#clientNotes").val());
  submitData.append("File", file);

  $("#uploadMsg").text("Uploading...");

  $.ajax({
    url: IUPS,
    data: submitData,
    cache: false,
    enctype: "multipart/form-data",
    contentType: false,
    processData: false,
    type: "POST",
    success: function (data) {
      console.log("Upload response:", data);
      $("#uploadMsg").text("Photo uploaded.");
      $("#uploadForm")[0].reset();
      getPhotos(); // refresh the gallery
    },
    error: function (xhr, status, err) {
      console.error("Upload failed:", status, err, xhr?.responseText);
      $("#uploadMsg").text("Upload failed - see console for details.");
    },
  });
}

// === RAI: get all photo records ===
function getPhotos() {
  $("#PhotoList").html('<div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div>');

  $.ajax({
    url: RAI,
    type: "GET",
    dataType: "json",
    success: function (data) {
      console.log("Records received:", data);
      allPhotos = Array.isArray(data) ? data : [];
      fillFilters();
      showGallery();
    },
    error: function (xhr, status, err) {
      console.error("Error fetching photos:", status, err, xhr?.responseText);
      $("#PhotoList").html("<p style='color:red;'>Error loading photos. Check console.</p>");
    },
  });
}

// fills the client and week dropdowns from the records
function fillFilters() {
  // skip empty names so the dropdown has no blank option
  const clients = [...new Set(allPhotos.map((p) => p.clientName).filter((c) => c))].sort();
  const weeks = [...new Set(allPhotos.map((p) => p.weekNumber))].sort((a, b) => a - b);

  $("#filterClient").html('<option value="">All clients</option>');
  clients.forEach((c) => $("#filterClient").append(`<option>${escapeHtml(c)}</option>`));

  $("#filterWeek").html('<option value="">All weeks</option>');
  weeks.forEach((w) => $("#filterWeek").append(`<option value="${escapeHtml(w)}">Week ${escapeHtml(w)}</option>`));
}

// shows the cards that match the filters
function showGallery() {
  const client = $("#filterClient").val();
  const week = $("#filterWeek").val();

  const list = allPhotos.filter((p) =>
    (client === "" || p.clientName === client) &&
    (week === "" || String(p.weekNumber) === week)
  );

  if (list.length === 0) {
    $("#PhotoList").html("<p>No photos found.</p>");
    return;
  }

  // photos are private so the card shows a grey box, the real photo opens in the detail panel
  const cards = list.map((p) => `
    <div class="photo-card" data-id="${escapeHtml(p.id)}" data-trainer="${escapeHtml(p.trainerID)}">
      <div class="photo-thumb"><span class="lock">&#128274;</span>Private &middot; click to view</div>
      <div class="photo-body">
        <strong>Week ${escapeHtml(p.weekNumber)} <span class="angle">${escapeHtml(p.photoAngle)}</span></strong>
        ${escapeHtml(p.clientName)} &middot; Trainer ${escapeHtml(p.trainerName)}
      </div>
    </div>
  `);

  $("#PhotoList").html(cards.join(""));

  // clicking a card opens it
  $(".photo-card").click(function () {
    openPhoto($(this).data("trainer"), $(this).data("id"));
  });
}

// === RIPS: get one record + sas link ===
function openPhoto(trainerID, id) {
  $("#detailPanel").show();
  $("#detailMsg").text("Loading...");
  $("#detailPhoto").attr("src", "");
  $("#translatedText").html("");

  $.ajax({
    url: photoUrl(RIPS1, RIPS2, trainerID, id),
    type: "GET",
    dataType: "json",
    success: function (data) {
      console.log("Photo detail:", data);
      current = data.record;

      $("#detailPhoto").attr("src", data.sasUrl); // sas link lasts 1 hour
      $("#detailInfo").text(
        `Client: ${current.clientName} · Week ${current.weekNumber} · ${current.photoAngle} · ` +
        new Date(current.uploadDate).toLocaleDateString("en-GB")
      );
      $("#detailNotes").text(current.clientNotes || "(none)");
      $("#trainerFeedback").val(current.trainerFeedback || "");
      $("#detailMsg").text("");

      document.getElementById("detailPanel").scrollIntoView({ behavior: "smooth" });
    },
    error: function (xhr, status, err) {
      console.error("Error opening photo:", status, err, xhr?.responseText);
      $("#detailMsg").text("Could not load this photo.");
    },
  });
}

// === RIPS + translator: translate notes and feedback ===
function translatePhoto() {
  if (!current) return;

  const lang = $("#langSelect").val();
  $("#translatedText").text("Translating...");

  // same rips call, just with &lang= on the end
  $.ajax({
    url: photoUrl(RIPS1, RIPS2, current.trainerID, current.id) + "&lang=" + lang,
    type: "GET",
    dataType: "json",
    success: function (data) {
      console.log("Translated:", data);
      $("#translatedText").html(
        "<b>Notes:</b> " + escapeHtml(data.notesTranslated || "(none)") +
        "<br><b>Feedback:</b> " + escapeHtml(data.feedbackTranslated || "(none)")
      );
    },
    error: function (xhr, status, err) {
      console.error("Translate failed:", status, err, xhr?.responseText);
      $("#translatedText").text("Could not translate.");
    },
  });
}

// === UIPS: save trainer feedback ===
function saveFeedback() {
  if (!current) return;

  $("#detailMsg").text("Saving...");

  $.ajax({
    url: photoUrl(UIPS1, UIPS2, current.trainerID, current.id),
    type: "PUT",
    contentType: "application/json",
    data: JSON.stringify({ trainerFeedback: $("#trainerFeedback").val() }),
    success: function (data) {
      console.log("Feedback saved:", data);
      current = data;
      $("#detailMsg").text("Feedback saved.");
      getPhotos();
    },
    error: function (xhr, status, err) {
      console.error("Save failed:", status, err, xhr?.responseText);
      $("#detailMsg").text("Could not save feedback.");
    },
  });
}

// === DIPS: delete photo + record ===
function deletePhoto() {
  if (!current) return;
  if (!confirm("Delete this photo? This cannot be undone.")) return;

  $("#detailMsg").text("Deleting...");

  $.ajax({
    url: photoUrl(DIPS1, DIPS2, current.trainerID, current.id),
    type: "DELETE",
    success: function (data) {
      console.log("Deleted:", data);
      current = null;
      $("#detailPanel").hide();
      getPhotos();
    },
    error: function (xhr, status, err) {
      console.error("Delete failed:", status, err, xhr?.responseText);
      $("#detailMsg").text("Could not delete this photo.");
    },
  });
}

// === helpers ===
// minimal html escaper for text from the database (from lab 9)
function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
