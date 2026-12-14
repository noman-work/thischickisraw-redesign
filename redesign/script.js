/* Shared behaviour. Cart and forms are front-end demos only. */
(function () {
  "use strict";
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.documentElement.classList.add("js");

  /* mobile menu */
  var toggle = $(".menu-toggle");
  var menu = $("#menu");
  var header, closeMenu;
  if (menu) {
    header = menu.parentNode;
    /* the full-screen menu carries its own name and close button */
    var head = document.createElement("div");
    head.className = "menu-head";
    var brand = $(".brand", header);
    if (brand) head.appendChild(brand.cloneNode(true));
    closeMenu = document.createElement("button");
    closeMenu.type = "button";
    closeMenu.className = "menu-close";
    closeMenu.setAttribute("aria-label", "Close menu");
    closeMenu.textContent = "\u00d7";
    closeMenu.addEventListener("click", function () { setMenu(false); toggle.focus(); });
    head.appendChild(closeMenu);
    menu.insertBefore(head, menu.firstChild);
    /* Login and phone, which the narrow header has no room for */
    var extra = document.createElement("div");
    extra.className = "menu-extra";
    var login = $(".login");
    if (login) { var a = login.cloneNode(true); a.className = "btn btn-outline"; extra.appendChild(a); }
    var phone = $(".site-footer a[href^='tel:']");
    if (phone) { var call = phone.cloneNode(true); call.className = "btn btn-green"; extra.appendChild(call); }
    menu.appendChild(extra);
    /* animate only after the first paint, so nothing slides on page load */
    requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add("anim"); }); });
  }
  function setMenu(open) {
    var narrow = window.innerWidth < 1100;
    toggle.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("menu-lock", open);
    /* keep focus inside the menu while it is open */
    $$("body > main, body > footer, body > .announce, body > .skip, .site-header > .brand, .site-header > .actions").forEach(function (n) { n.inert = open && narrow; });
    if (open && narrow) { menu.scrollTop = 0; closeMenu.focus({ preventScroll: true }); }
  }
  window.matchMedia("(min-width: 1100px)").addEventListener("change", function (ev) { if (ev.matches && toggle) setMenu(false); });
  if (toggle) toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });

  /* submenus */
  var subs = $$(".has-sub");
  function setSub(item, open) {
    item.classList.toggle("is-open", open);
    $(".sub-toggle", item).setAttribute("aria-expanded", String(open));
  }
  subs.forEach(function (item) {
    $(".sub-toggle", item).addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      subs.forEach(function (other) { setSub(other, other === item && open); });
    });
    item.addEventListener("focusout", function (ev) {
      if (!item.contains(ev.relatedTarget) && window.innerWidth >= 1100) setSub(item, false);
    });
  });
  document.addEventListener("click", function (ev) {
    subs.forEach(function (item) { if (!item.contains(ev.target)) setSub(item, false); });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var open = subs.filter(function (i) { return i.classList.contains("is-open"); })[0];
    if (open) { setSub(open, false); $(".sub-toggle", open).focus(); return; }
    if (toggle && toggle.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
  });

  /* compact header on scroll (two thresholds so it cannot flicker) */
  var header = $(".site-header");
  function onScroll() {
    if (!header || header.contains(document.activeElement)) return;
    if (window.scrollY > 200) header.classList.add("is-compact");
    else if (window.scrollY < 40) header.classList.remove("is-compact");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* home slider: fades like the live site, swipes on touch, and stops as soon as someone uses it */
  var slider = $("[data-slider]");
  if (slider) {
    var slides = $$(".slide", slider), current = 0, timer = null, touched = null;
    var pauseBtn = $(".slide-pause", slider);
    var stopped = reduceMotion.matches, held = false;
    var show = function (i) {
      slides[current].classList.remove("is-current");
      current = (i + slides.length) % slides.length;
      slides[current].classList.add("is-current");
      $("[data-slide-now]", slider).textContent = current + 1;
    };
    var run = function () {
      clearInterval(timer);
      pauseBtn.setAttribute("aria-pressed", String(stopped));
      pauseBtn.setAttribute("aria-label", stopped ? "Play slides" : "Pause slides");
      if (!stopped) timer = setInterval(function () {
        if (!held && !document.hidden && slider.getBoundingClientRect().bottom > 0) show(current + 1);
      }, 6000);
    };
    $$("[data-slide]", slider).forEach(function (b) {
      b.addEventListener("click", function () { show(current + Number(b.dataset.slide)); run(); });
    });
    pauseBtn.addEventListener("click", function () { stopped = !stopped; held = false; run(); });
    slider.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse") held = true; });
    slider.addEventListener("pointerleave", function () { held = false; });
    slider.addEventListener("focusin", function (ev) { held = ev.target.matches(":focus-visible"); });
    slider.addEventListener("focusout", function () { held = false; });
    slider.addEventListener("touchstart", function (ev) { touched = [ev.touches[0].clientX, ev.touches[0].clientY]; held = true; }, { passive: true });
    slider.addEventListener("touchend", function (ev) {
      held = false;
      if (!touched) return;
      var dx = ev.changedTouches[0].clientX - touched[0], dy = ev.changedTouches[0].clientY - touched[1];
      touched = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { show(current + (dx < 0 ? 1 : -1)); run(); }
    }, { passive: true });
    slider.addEventListener("touchcancel", function () { held = false; touched = null; }, { passive: true });
    run();
  }

  /* ribbon pause */
  var pause = $(".ribbon-pause");
  if (pause) pause.addEventListener("click", function () {
    var paused = pause.getAttribute("aria-pressed") !== "true";
    pause.setAttribute("aria-pressed", String(paused));
    pause.closest("[data-ribbon]").classList.toggle("is-paused", paused);
  });

  /* tabs */
  $$("[data-tabs]").forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab); });
      tab.addEventListener("keydown", function (ev) {
        var next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
        if (next === undefined) return;
        ev.preventDefault();
        select(tabs[(next + tabs.length) % tabs.length], true);
      });
    });
    select(tabs[0]);
  });

  /* testimonial row */
  $$("[data-scroller]").forEach(function (root) {
    var row = $(".quote-row", root);
    $$("[data-dir]", root).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = row.firstElementChild;
        row.scrollBy({ left: Number(btn.dataset.dir) * (card.offsetWidth + 20), behavior: reduceMotion.matches ? "auto" : "smooth" });
      });
    });
  });

  /* side cart */
  var drawer = document.createElement("dialog");
  var canDrawer = typeof drawer.showModal === "function";
  drawer.className = "cart-drawer";
  drawer.setAttribute("aria-labelledby", "drawer-title");
  drawer.innerHTML = '<div class="drawer-head"><h2 id="drawer-title">Cart</h2><button type="button" class="drawer-close" aria-label="Close cart">&times;</button></div>' +
    '<div class="drawer-body"><div class="empty drawer-empty"><p>Your cart is currently empty.</p><a class="btn btn-accent" href="shop.html">Return to shop</a></div><ul class="cart-lines"></ul></div>' +
    '<div class="drawer-foot"><p class="cart-total"><span>Subtotal:</span> <strong data-cart-total>$0.00</strong></p><a class="btn btn-accent cta" href="https://thischickisraw.com/checkout/">Checkout</a><a class="drawer-view" href="cart.html">View cart</a><p class="drawer-note">APPOINTMENT MUST BE SELECTED FOR LOCAL PICKUP AT STORE LOCATION AFTER CHECKOUT</p></div>' +
    '<p class="visually-hidden" aria-live="polite" data-cart-status></p>';
  document.body.appendChild(drawer);
  var closing;
  function openCart() {
    clearTimeout(closing);
    drawer.classList.remove("is-closing");
    drawCart();
    if (!drawer.open) drawer.showModal();
    document.documentElement.classList.add("cart-lock");
  }
  function closeCart() {
    drawer.classList.add("is-closing");
    closing = setTimeout(function () { drawer.close(); }, reduceMotion.matches ? 0 : 220);
  }
  drawer.addEventListener("close", function () {
    drawer.classList.remove("is-closing");
    document.documentElement.classList.remove("cart-lock");
  });
  drawer.addEventListener("cancel", function (ev) { ev.preventDefault(); closeCart(); });
  drawer.addEventListener("click", function (ev) {
    if (ev.target.closest(".drawer-close") || (ev.target === drawer && ev.clientX < drawer.getBoundingClientRect().left)) closeCart();
  });
  if (canDrawer) {
    $$(".cart-link").forEach(function (a) { a.setAttribute("aria-haspopup", "dialog"); });
    document.addEventListener("click", function (ev) {
      var link = ev.target.closest(".cart-link, [data-added] a");
      if (!link || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      openCart();
    });
  }

  /* demo cart, kept in this browser only */
  var KEY = "tcr-cart";
  var memory = [];
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch (err) { return memory; }
  }
  function save(cart) {
    memory = cart;
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (err) { /* storage can be blocked */ }
  }
  function render() {
    var cart = load();
    var count = cart.reduce(function (n, i) { return n + i.qty; }, 0);
    var total = cart.reduce(function (n, i) { return n + i.qty * i.price; }, 0);
    $$("[data-cart-count]").forEach(function (el) { el.textContent = count; });
    $$("[data-cart-total]").forEach(function (el) { el.textContent = "$" + total.toFixed(2); });
    return "$" + total.toFixed(2);
  }
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-add]");
    if (!btn) return;
    var d = btn.dataset;
    var cart = load();
    var line = cart.filter(function (i) { return i.id === d.id; })[0];
    if (line) line.qty += 1;
    else cart.push({ id: d.id, name: d.name, price: Number(d.price), img: d.img, qty: 1 });
    save(cart);
    var total = render();
    var status = $("[data-cart-status]");
    if (status) status.textContent = d.name + ". Cart " + total;
  });
  window.addEventListener("storage", function () { render(); drawCart(); });

  function money(n) { return "$" + n.toFixed(2); }
  /* while the side cart is open only the status line inside it is read out */
  function announce(text) { var status = drawer.open ? $("[data-cart-status]", drawer) : $("[data-cart-status]"); if (status) status.textContent = text; }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function addToCart(item) {
    var cart = load();
    var line = cart.filter(function (i) { return i.id === item.id; })[0];
    if (line) line.qty += item.qty;
    else cart.push(item);
    save(cart);
    announce(item.name + ". Cart " + render());
  }

  /* cart page */
  var cartPage = $("[data-cart-page]");
  function setQty(id, qty) {
    var cart = load();
    cart.forEach(function (i) { if (i.id === id) i.qty = Math.max(1, qty || 1); });
    save(cart); announce("Cart " + render()); drawCart();
  }
  function removeLine(id) {
    save(load().filter(function (i) { return i.id !== id; }));
    announce("Cart " + render()); drawCart();
  }
  function stepButton(label, text, fn) {
    var b = el("button", "", text);
    b.type = "button"; b.setAttribute("aria-label", label); b.addEventListener("click", fn);
    return b;
  }
  function fillLines(list, cart) {
    var focused = document.activeElement && list.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
    list.textContent = "";
    cart.forEach(function (item) {
      var li = el("li", "cart-line");
      var img = el("img"); img.alt = ""; img.src = "../images/" + item.img;
      var info = el("div");
      info.appendChild(el("h2", "", item.name));
      if (item.variant) info.appendChild(el("p", "", item.variant));
      info.appendChild(el("p", "", money(item.price)));
      var remove = stepButton("Remove " + item.name, "×", function () { removeLine(item.id); });
      remove.className = "remove";
      info.appendChild(remove);
      var controls = el("div", "cart-controls");
      var stepper = el("div", "stepper");
      var input = el("input"); input.type = "number"; input.min = "1"; input.value = item.qty;
      input.setAttribute("aria-label", "Quantity: " + item.name);
      input.addEventListener("change", function () { setQty(item.id, parseInt(input.value, 10)); });
      stepper.appendChild(stepButton("Decrease quantity: " + item.name, "﹣", function () { setQty(item.id, item.qty - 1); }));
      stepper.appendChild(input);
      stepper.appendChild(stepButton("Increase quantity: " + item.name, "﹢", function () { setQty(item.id, item.qty + 1); }));
      controls.appendChild(stepper);
      controls.appendChild(el("p", "line-total", money(item.price * item.qty)));
      li.appendChild(img); li.appendChild(info); li.appendChild(controls);
      list.appendChild(li);
    });
    if (focused) {
      var again = $$("[aria-label]", list).filter(function (n) { return n.getAttribute("aria-label") === focused; })[0];
      if (again) again.focus();
      else if (drawer.contains(list)) $(".drawer-close", drawer).focus();
    }
  }
  function drawCart() {
    var cart = load();
    fillLines($(".cart-lines", drawer), cart);
    $(".drawer-empty", drawer).hidden = cart.length > 0;
    $(".drawer-foot", drawer).hidden = cart.length === 0;
    if (!cartPage) return;
    $("[data-cart-empty]", cartPage).hidden = cart.length > 0;
    $("[data-cart-full]", cartPage).hidden = cart.length === 0;
    fillLines($(".cart-lines", cartPage), cart);
  }
  render();
  drawCart();

  /* long blocks fold behind "Read more" on phones */
  var phoneWidth = window.matchMedia("(max-width: 639px)");
  function clamp(node, limit) {
    if (node.classList.contains("clamp")) return;
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (node.scrollHeight < (limit + 5) * rem) return;
    node.style.setProperty("--clamp", limit + "rem");
    node.classList.add("clamp");
    var b = el("button", "clamp-toggle", "Read more");
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", function () {
      var open = node.classList.toggle("is-open");
      b.textContent = open ? "Show less" : "Read more";
      b.setAttribute("aria-expanded", String(open));
      if (!open) node.parentNode.scrollIntoView({ block: "nearest" });
    });
    node.parentNode.insertBefore(b, node.nextSibling);
  }
  function fold() {
    if (!phoneWidth.matches) return;
    $$(".quote-wall .quote").forEach(function (li) {
      /* the text is wrapped so the button can sit inside the card */
      if (li.querySelector(".quote-text")) return;
      var box = el("div", "quote-text");
      $$("p", li).forEach(function (p) { box.appendChild(p); });
      li.appendChild(box);
      clamp(box, 11);
    });
    $$(".service-body").forEach(function (n) { clamp(n, 12); });
    $$(".pdp-story .prose").forEach(function (n) { clamp(n, 18); });
    $$(".label-rows").forEach(function (n) { clamp(n, 14); });
    $$(".pdp-use .notice, [data-cart-page] ~ * .notice").forEach(function (n) {
      if (n.querySelector(".notice-text")) return;
      var box = el("div", "notice-text");
      while (n.firstChild) box.appendChild(n.firstChild);
      n.appendChild(box);
      clamp(box, 9);
    });
    $$(".site-footer .legal").forEach(function (n) {
      if (n.querySelector(".legal-text")) return;
      var box = el("div", "legal-text"), ps = $$("p", n);
      n.insertBefore(box, ps[0]);
      box.appendChild(ps[0]);
      clamp(box, 5.5);
    });
  }
  document.fonts.ready.then(fold);
  phoneWidth.addEventListener("change", fold);

  /* header search keeps what was typed */
  var params = new URLSearchParams(window.location.search);
  var q = $("#q");
  if (q && params.get("s")) q.value = params.get("s");

  /* shop: filter, search, sort, pages */
  var shop = $("[data-shop]");
  if (shop) {
    var PER_PAGE = 12;
    var grid = $(".product-grid", shop);
    var cards = $$(".card", grid);
    var cat = $("#f-cat"), sort = $("#f-sort"), pager = $(".pager", shop);
    var term = (params.get("s") || "").trim().toLowerCase();
    var page = 1;
    if (params.get("category")) cat.value = params.get("category");
    var num = function (c, k) { return Number(c.dataset[k]); };
    var orders = {
      pop: function (a, b) { return num(a, "pop") - num(b, "pop"); },
      date: function (a, b) { return num(a, "date") - num(b, "date"); },
      rating: function (a, b) { return num(b, "rating") - num(a, "rating") || orders.pop(a, b); },
      low: function (a, b) { return num(a, "price") - num(b, "price") || orders.pop(a, b); },
      high: function (a, b) { return num(b, "max") - num(a, "max") || orders.pop(a, b); }
    };
    var draw = function () {
      var match = cards.filter(function (c) {
        var inCat = !cat.value || c.dataset.cats.split(" ").indexOf(cat.value) > -1;
        return inCat && (!term || $("h2", c).textContent.toLowerCase().indexOf(term) > -1);
      }).sort(orders[sort.value]);
      var pages = Math.max(1, Math.ceil(match.length / PER_PAGE));
      page = Math.min(page, pages);
      var start = (page - 1) * PER_PAGE;
      var shown = match.slice(start, start + PER_PAGE);
      cards.forEach(function (c) { c.hidden = true; });
      shown.forEach(function (c) { c.hidden = false; grid.appendChild(c); });
      $(".result-count", shop).textContent = "Showing " + (match.length ? start + 1 : 0) + "–" + (start + shown.length) + " of " + match.length + " results";
      $(".empty", shop).hidden = match.length > 0;
      pager.textContent = "";
      if (pages > 1) for (var n = 1; n <= pages; n++) {
        var b = el("button", "", String(n));
        b.type = "button";
        if (n === page) b.setAttribute("aria-current", "page");
        b.addEventListener("click", function (ev) {
          page = Number(ev.currentTarget.textContent);
          draw();
          shop.scrollIntoView();
          var current = $('[aria-current="page"]', pager);
          if (current) current.focus({ preventScroll: true });
        });
        pager.appendChild(b);
      }
    };
    cat.addEventListener("change", function () { page = 1; draw(); });
    sort.addEventListener("change", function () { page = 1; draw(); });
    draw();
  }

  /* product page */
  var buy = $("form.buy");
  if (buy) {
    var qty = $("#qty"), added = $("[data-added]");
    var display = $("[data-price-display]"), mirror = $("[data-price-mirror]");
    var picked = function (name) { return buy.querySelector('input[name="' + name + '"]:checked'); };
    var showPrice = function () {
      var size = picked("size");
      var text = size ? money(Number(size.dataset.price)) : display.dataset.range;
      display.textContent = text;
      mirror.textContent = text;
    };
    buy.addEventListener("change", function () { showPrice(); added.hidden = true; });
    buy.addEventListener("reset", function () { added.hidden = true; setTimeout(showPrice, 0); });
    $$("[data-step]", buy).forEach(function (b) {
      b.addEventListener("click", function () { qty.value = Math.max(1, (parseInt(qty.value, 10) || 1) + Number(b.dataset.step)); });
    });
    buy.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var size = picked("size"), strength = picked("strength");
      addToCart({ id: buy.dataset.product + "|" + size.value + "|" + strength.value, name: buy.dataset.name,
        variant: "Size: " + size.dataset.label + ", Strength of Ferment: " + strength.value,
        price: Number(size.dataset.price), img: buy.dataset.img, qty: Math.max(1, parseInt(qty.value, 10) || 1) });
      added.hidden = false;
    });

    /* bar that follows once the Add to cart button has scrolled away */
    var bar = $("[data-buybar]"), row = $(".buy-row", buy), footer = $(".site-footer");
    var toggleBar = function () {
      bar.hidden = !(row.getBoundingClientRect().bottom < 0 && footer.getBoundingClientRect().top > window.innerHeight);
    };
    window.addEventListener("scroll", toggleBar, { passive: true });
    window.addEventListener("resize", toggleBar);
    toggleBar();
    $("[data-buybar-add]").addEventListener("click", function () {
      if (buy.checkValidity()) { buy.requestSubmit(); return; }
      buy.scrollIntoView({ block: "center" });
      buy.reportValidity();
    });
  }
  $$(".gallery-thumbs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $(".gallery-main").src = b.dataset.full;
      $$(".gallery-thumbs button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
    });
  });

  /* demo forms send nothing */
  $$("[data-demo-form]").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault(); form.reset();
      var note = $("[data-demo-note]", form);
      if (note) note.hidden = false;
    });
  });
})();
