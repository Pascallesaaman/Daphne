
// ALGEMENE INSTELLINGEN

const $ = id => document.getElementById(id);

let books = [];
let matches = [];
let genre = "Alles";
let index = 0;
let busy = false;


// FAVORIETEN EN GELEZEN BOEKEN BEWAREN

const key = "daphne-leest-v1";

let saved = {
    favorites: [],
    read: {}
};

try {
    const data = JSON.parse(localStorage.getItem(key));

    if (data && Array.isArray(data.favorites) && data.read) {
        saved = data;
    }

} catch {}


function persist() {

    try {
        localStorage.setItem(key, JSON.stringify(saved));
    } catch {
        $("status").textContent =
            "Opslaan in deze browser is niet beschikbaar.";
    }

}


// BOEKEN OPZOEKEN

const find = id => books.find(b => b.id === id);

const year = b => b.readYear || saved.read[b.id];

const isRead = b => Boolean(year(b));


// BESCHIKBARE AANBEVELINGEN FILTEREN

function available() {

    return matches.filter(m => {

        const a = find(m.read);
        const b = find(m.recommended);

        return a && b &&
            isRead(a) &&
            !isRead(b) &&
            (genre === "Alles" || b.genre === genre);

    });

}


// HTML-ELEMENTEN AANMAKEN

function el(tag, text, cls) {

    const n = document.createElement(tag);

    if (text !== undefined) {
        n.textContent = text;
    }

    if (cls) {
        n.className = cls;
    }

    return n;

}


// BOEKOMSLAGEN TONEN

function cover(container, b) {

    const face = el("div", undefined, "cover-face");

    const fallback = el("div", undefined, "placeholder");

    fallback.append(
        el("strong", b.title),
        el("small", b.author)
    );

    face.append(fallback);

    container.replaceChildren(face);

    if (b.cover) {

        const img = new Image();

        img.alt = "Omslag van " + b.title;

        img.onload = () => face.replaceChildren(img);

        img.src = b.cover;

    }

    return face;

}


// GENREKNOPPEN MAKEN

function renderGenres() {

    const root = $("genres");

    root.replaceChildren();

    const genres = ["Alles", "Romantiek", "Fantasy", "Thriller"];

    for (const g of genres) {

        const btn = el(
            "button",
            g,
            g === genre ? "active" : ""
        );

        btn.setAttribute(
            "aria-pressed",
            String(g === genre)
        );

        btn.disabled = busy;

        btn.onclick = () => {

            genre = g;
            index = 0;

            renderHome();

        };

        root.append(btn);

    }

}


// HOME PAGINA TONEN

function renderHome() {

    renderGenres();

    const list = available();

    $("empty").hidden = !!list.length;
    $("matches").hidden = !list.length;

    if (!list.length) return;

    index = index % list.length;

    const m = list[index];

    const a = find(m.read);
    const b = find(m.recommended);

    for (const [prefix, book] of [
        ["read", a],
        ["recommended", b]
    ]) {

        cover($(prefix + "-cover"), book);

        $(prefix + "-title").textContent = book.title;
        $(prefix + "-author").textContent = book.author;
        $(prefix + "-genre").textContent = book.genre;

    }

    $("reason").textContent = m.reason;

    $("counter").textContent =
        `${index + 1} van ${list.length} aanbevelingen`;

    $("discover").disabled = busy || list.length < 2;
    $("favorite").disabled = busy;
    $("mark").disabled = busy;

    const fav = saved.favorites.includes(b.id);

    $("favorite").textContent =
        fav ? "♥ Opgeslagen" : "♡ Bewaar boek";

    $("favorite").setAttribute(
        "aria-pressed",
        String(fav)
    );

}


// FLIPANIMATIE

const wait = ms =>
    new Promise(resolve => setTimeout(resolve, ms));


$("discover").onclick = async () => {

    if (busy || available().length < 2) return;

    busy = true;

    const duration =
        matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 350;

    // Knoppen tijdelijk uitschakelen

    for (const b of document.querySelectorAll("#home button")) {
        b.disabled = true;
    }

    // Oude boeken draaien weg

    document.querySelectorAll("#home .cover-face")
        .forEach(n => n.classList.add("flip-out"));

    await wait(duration);

    // Volgende boeken ophalen

    index = (index + 1) % available().length;

    renderHome();

    // Nieuwe boeken draaien vanaf de andere kant terug

    const faces = [
        ...document.querySelectorAll("#home .cover-face")
    ];

    faces.forEach(n => {

        n.classList.add("flip-in");

        void n.offsetWidth;

        n.classList.remove("flip-in");

    });

    await wait(duration);

    // Knoppen weer inschakelen

    busy = false;

    renderGenres();

    $("discover").disabled = available().length < 2;
    $("favorite").disabled = false;
    $("mark").disabled = false;

};


// FAVORIETEN TOEVOEGEN EN VERWIJDEREN

function toggle(id) {

    saved.favorites = saved.favorites.includes(id)
        ? saved.favorites.filter(x => x !== id)
        : [...saved.favorites, id];

    persist();

    renderHome();
    renderCollections();

}


// BOEK ALS GELEZEN MARKEREN

function mark(id) {

    saved.read[id] = new Date().getFullYear();

    saved.favorites =
        saved.favorites.filter(x => x !== id);

    persist();

    index = 0;

    renderAll();

    $("status").textContent =
        "Toegevoegd aan je boekenkast.";

}


// KNOPPEN KOPPELEN AAN FUNCTIES

$("favorite").onclick = () => {

    const m = available()[index];

    if (m) {
        toggle(m.recommended);
    }

};


$("mark").onclick = () => {

    const m = available()[index];

    if (m) {
        mark(m.recommended);
    }

};


// BOEKENKAST EN LEESLIJST OPBOUWEN

function collection(root, list, wishlist = false) {

    root.replaceChildren();

    if (!list.length) {

        root.append(
            el(
                "p",
                wishlist
                    ? "Je leeslijst is nog leeg."
                    : "Geen boeken gevonden."
            )
        );

        return;

    }

    for (const b of list) {

        const card = el("article");

        const c = el("div", undefined, "book-cover");

        cover(c, b);

        card.append(
            c,
            el("h3", b.title),
            el("p", b.author),
            el("p", b.genre, "tag")
        );

        if (wishlist) {

            const remove = el(
                "button",
                "Verwijderen",
                "secondary"
            );

            remove.onclick = () => toggle(b.id);

            const done = el("button", "Gelezen");

            done.onclick = () => mark(b.id);

            card.append(remove, done);

        } else {

            card.append(
                el("p", "Gelezen in " + year(b), "tag")
            );

            if (!b.readYear) {

                const undo = el(
                    "button",
                    "Toch niet gelezen",
                    "secondary"
                );

                undo.onclick = () => {

                    delete saved.read[b.id];

                    persist();

                    renderAll();

                };

                card.append(undo);

            }

        }

        root.append(card);

    }

}


// ZOEKFUNCTIE EN BOEKENLIJSTEN

function renderCollections() {

    const q = $("search").value.toLowerCase();

    collection(
        $("shelf"),
        books.filter(b =>
            isRead(b) &&
            (b.title + " " + b.author)
                .toLowerCase()
                .includes(q)
        )
    );

    collection(
        $("wishlist"),
        books.filter(b =>
            saved.favorites.includes(b.id) &&
            !isRead(b)
        ),
        true
    );

}

$("search").oninput = renderCollections;


// LEESJAAR STATISTIEKEN BEREKENEN

function renderStats() {

    const list = books.filter(
        b => Number(year(b)) === 2026
    );

    const counts = {};

    for (const b of list) {

        counts[b.genre] =
            (counts[b.genre] || 0) + 1;

    }

    const sorted = Object.entries(counts)
        .sort((a, b) => b[1] - a[1]);

    $("stats").replaceChildren();

    for (const [value, label] of [

        [list.length, "Boeken gelezen"],
        [sorted.length, "Genres"],
        [sorted[0]?.[0] || "—", "Meest gelezen genre"]

    ]) {

        const card = el("div", undefined, "stat");

        card.append(
            el("strong", value),
            el("span", label)
        );

        $("stats").append(card);

    }

    $("genre-stats").replaceChildren();

    for (const [g, n] of sorted) {

        const row = el("div", undefined, "genre-row");

        const bar = el("div", undefined, "bar");

        const fill = el("span");

        fill.style.width =
            (100 * n / list.length) + "%";

        bar.append(fill);

        row.append(
            el("p", `${g} · ${n}`),
            bar
        );

        $("genre-stats").append(row);

    }

}


// ALLE PAGINA'S BIJWERKEN

function renderAll() {

    renderHome();
    renderCollections();
    renderStats();

}


// NAVIGATIE TUSSEN PAGINA'S

function navigate() {

    const id = location.hash.slice(1) || "home";

    const page = [
        "home",
        "boekenkast",
        "leeslijst",
        "leesjaar"
    ].includes(id) ? id : "home";

    document.querySelectorAll(".page")
        .forEach(p => p.hidden = p.id !== page);

    document.querySelectorAll("nav a")
        .forEach(a => {

            if (a.hash === "#" + page) {

                a.setAttribute("aria-current", "page");

            } else {

                a.removeAttribute("aria-current");

            }

        });

}

window.addEventListener("hashchange", navigate);

navigate();


// BOEKENGEGEVENS OPHALEN UIT BOOKS.JSON

fetch("books.json")

    .then(r => {

        if (!r.ok) {
            throw Error(r.status);
        }

        return r.json();

    })

    .then(data => {

        books = data.books;

        matches = shuffle(data.matches);

        renderAll();

    })

    .catch(() => {

        $("status").textContent =
            "De boeken konden niet worden geladen. Open de website via Live Server en controleer books.json.";

        $("matches").hidden = true;

    });

    function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
}