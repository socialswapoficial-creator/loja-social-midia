const cards = Array.from(document.querySelectorAll(".card"));
const dialog = document.querySelector("dialog");
const artwork = dialog.querySelector(".art");
const title = dialog.querySelector("#art-title");
let activeIndex = 0;
let opener;

function showArt(index) {
  activeIndex = (index + cards.length) % cards.length;
  const card = cards[activeIndex];
  title.textContent = card.querySelector("img").alt;
  artwork.src = card.href;
  artwork.alt = title.textContent;
}

document.querySelectorAll(".row").forEach((row) => {
  const track = document.createElement("div");
  track.className = "track";
  row.before(track);
  track.append(row);

  const copy = row.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  const rowCards = Array.from(row.querySelectorAll(".card"));
  copy.querySelectorAll(".card").forEach((card, index) => {
    const original = rowCards[index];
    card.tabIndex = -1;
    card.addEventListener("click", (event) => openArt(event, original));
  });
  track.append(copy);
});

function openArt(event, card) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  opener = card;
  showArt(cards.indexOf(card));
  dialog.showModal();
}

cards.forEach((card) => {
  card.addEventListener("click", (event) => openArt(event, card));
});

dialog.querySelector(".previous").addEventListener("click", () => showArt(activeIndex - 1));
dialog.querySelector(".next").addEventListener("click", () => showArt(activeIndex + 1));
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showArt(activeIndex - 1);
  if (event.key === "ArrowRight") showArt(activeIndex + 1);
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
