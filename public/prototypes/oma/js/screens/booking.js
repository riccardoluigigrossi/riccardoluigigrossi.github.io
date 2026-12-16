/* 9. Appointment options + 10. Processing
   Figma 9:2 ("9. Appoinment Options") and 9:91 ("10. Processing").
   Each "Book Now" pill opens a small list of time slots for that doctor.
   Picking one books it and leads to the processing screen, which later
   delivers the "Consultation Confirmed" notification. */
(function () {
  const CHEV = '<img class="pill__chev-down" src="assets/icons/chevron-down-pill.svg" width="24" height="24" alt="">';

  // Figma copy, plus two invented nearby slots per doctor (the first slot is the one in the card)
  const OPTIONS = [
    {
      id: 'previous',
      title: 'Book with the doctor you have seen previously',
      doctor: 'Dr. Matti Virtanen',
      role: 'General Practitioner (GP)',
      place: 'Viiskulma Health Station (Pursimiehenkatu 4, 00150 Helsinki)',
      slots: [['Wednesday, May 15', '09:15'], ['Wednesday, May 15', '13:40'], ['Thursday, May 16', '08:30']],
      layout: '--info-top:18.75px;--info-left:40px;--pill-top:291px',
    },
    {
      id: 'nearest',
      title: 'Book an appointment at your nearest Health Station',
      doctor: 'Dr. Sofia Lindholm',
      role: 'Specialist in Internal Medicine',
      place: 'Kalasatama Health Centre (Työpajankatu 14 A, 00580 Helsinki)',
      slots: [['Tuesday, May 14', '09:15'], ['Tuesday, May 14', '14:30'], ['Wednesday, May 15', '10:45']],
      layout: '--info-top:30.75px;--info-left:38px;--pill-top:288px;margin-top:56px',
    },
    {
      id: 'first',
      title: 'Book the appointment at the first available Health Station',
      doctor: 'Dr. Elias Korhonen',
      role: 'Occupational Health Physician',
      place: 'Malmi Health Station (Talvelantie 4, 00700 Helsinki)',
      slots: [['Monday, May 13', '10:30'], ['Monday, May 13', '11:15'], ['Monday, May 13', '15:00']],
      layout: '--info-top:29.75px;--info-left:38px;--pill-top:287px;margin-top:58px',
    },
  ];
  const fullSlot = ([day, time]) => `${day}, 2024 at ${time}`;

  const card = (o, i) => `
    <article class="card book-card" data-option="${o.id}" data-reveal data-delay="${200 + i * 110}" style="${o.layout}">
      <h2 class="book-card__title">${o.title}</h2>
      <div class="book-card__info">
        <p>${o.doctor}</p>
        <p>${o.role}</p>
        <p>${o.place}</p>
        <p>${fullSlot(o.slots[0])}</p>
      </div>
      <div class="slot-picker">
        <button class="pill book-pill" data-action="slots" aria-haspopup="listbox" aria-expanded="false" aria-controls="slots-${o.id}">
          <span>Book Now</span>${CHEV}
        </button>
        <div class="slot-menu" id="slots-${o.id}" role="listbox" aria-label="Available times with ${o.doctor}">
          <div class="slot-menu__head">Available times</div>
          ${o.slots.map((s, j) => `
            <button class="slot" role="option" data-slot="${j}" style="--i:${j}" tabindex="-1">
              <span class="slot__day">${s[0]}</span><span class="slot__time">${s[1]}</span>
            </button>`).join('')}
        </div>
      </div>
    </article>`;

  Oma.screen('options', {
    title: 'Appointment Options',
    tab: 'book',
    height: 1940,
    className: 'booking-options',
    render: () => `
      <h1 class="t-h1 options__title" data-reveal>Please select the doctor visit you need from the options below</h1>
      <div class="options__list">${OPTIONS.map(card).join('')}</div>`,

    mount(el, { go, wait }) {
      const list = el.querySelector('.options__list');
      let open = null;      // the .slot-picker currently open
      let busy = false;     // a slot was chosen, navigation pending
      let gone = false;

      const parts = (p) => ({
        card: p.closest('.book-card'),
        pill: p.querySelector('.book-pill'),
        menu: p.querySelector('.slot-menu'),
        slots: Array.from(p.querySelectorAll('.slot')),
      });

      const close = (p = open, { focusPill = false } = {}) => {
        if (!p) return;
        const { card: c, pill, slots } = parts(p);
        p.classList.remove('is-open');
        pill.setAttribute('aria-expanded', 'false');
        slots.forEach((s) => (s.tabIndex = -1));
        // keep the card above its neighbours until the menu has faded out
        clearTimeout(c._lower);
        c._lower = setTimeout(() => { if (!p.classList.contains('is-open')) c.classList.remove('is-raised'); }, 380);
        if (focusPill) pill.focus();
        if (open === p) open = null;
      };

      const show = (p, { focusFirst = false } = {}) => {
        if (open && open !== p) close(open);
        const { card: c, pill, menu, slots } = parts(p);
        clearTimeout(c._lower);
        c.classList.add('is-raised');
        p.classList.add('is-open');
        pill.setAttribute('aria-expanded', 'true');
        slots.forEach((s) => (s.tabIndex = 0));
        open = p;
        if (focusFirst) slots[0].focus({ preventScroll: true });
        // the last card sits low on the page: make sure the whole menu ends up visible.
        // Measured from layout boxes (not the animating menu), scaled by the app zoom.
        const cr = c.getBoundingClientRect();
        const z = cr.height / c.offsetHeight || 1;
        const bottom = cr.top + (p.offsetTop + menu.offsetTop + menu.offsetHeight + 20) * z;
        if (bottom > window.innerHeight) window.scrollBy({ top: bottom - window.innerHeight, behavior: 'smooth' });
      };

      const choose = async (slotBtn) => {
        if (busy) return;
        busy = true;
        const p = slotBtn.closest('.slot-picker');
        const { card: c, pill } = parts(p);
        const o = OPTIONS.find((x) => x.id === c.dataset.option);
        const s = o.slots[Number(slotBtn.dataset.slot)];
        close(p);
        list.classList.add('has-selection');
        c.classList.add('is-selected');
        pill.classList.add('is-loading');
        pill.setAttribute('aria-busy', 'true');
        await wait(900);
        if (gone) return;
        go('processing', {
          params: { option: o.id, doctor: o.doctor, role: o.role, place: o.place, day: s[0], time: s[1], slot: fullSlot(s) },
        });
      };

      const onScreenClick = (e) => {
        if (busy) return;
        const pill = e.target.closest('.book-pill');
        if (pill) {
          const p = pill.closest('.slot-picker');
          if (p.classList.contains('is-open')) close(p); else show(p, { focusFirst: e.detail === 0 });
          return;
        }
        const slot = e.target.closest('.slot');
        if (slot) { choose(slot); return; }
        // click outside an open menu: close it, and do not flash the hotspot hints
        if (open && !e.target.closest('.slot-picker')) {
          close();
          if (!e.target.closest('a,button,input,[data-go],[data-action]')) e.stopPropagation();
        }
      };

      // clicks elsewhere in the page (e.g. the header) also close the menu
      const onDocClick = (e) => {
        if (open && !el.contains(e.target)) close();
      };

      const onKey = (e) => {
        if (!open) return;
        if (e.key === 'Escape') { e.preventDefault(); close(open, { focusPill: true }); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const { slots } = parts(open);
          const i = slots.indexOf(document.activeElement);
          const n = e.key === 'ArrowDown' ? (i + 1) % slots.length : (i <= 0 ? slots.length - 1 : i - 1);
          e.preventDefault();
          slots[n].focus({ preventScroll: true });
        }
      };

      el.addEventListener('click', onScreenClick);
      document.addEventListener('click', onDocClick);
      document.addEventListener('keydown', onKey);
      return () => {
        gone = true;
        el.removeEventListener('click', onScreenClick);
        document.removeEventListener('click', onDocClick);
        document.removeEventListener('keydown', onKey);
      };
    },
  });

  Oma.screen('processing', {
    title: 'Processing',
    tab: 'book',
    height: 1940,
    className: 'booking-processing',
    render: () => `
      <div class="proc__intro">
        <h1 class="t-h1 proc__title" data-reveal data-delay="80">Thank you for reaching out to schedule a doctor appointment!</h1>
        <p class="proc__lede" data-reveal data-delay="460">Your request for an appointment on <em>Tuesday 02.06</em> with <em>Jaakko Mäkinen</em> is currently being reviewed by one of our nurses. You can expect to receive notification of your confirmed appointment within approximately 30 minutes.</p>
      </div>
      <article class="card proc-card" data-reveal data-delay="780">
        <h2 class="book-card__title">Check the state of your doctor appointment </h2>
        <p class="proc-card__body">You can monitor the status of your doctor's appointment request in the "Your Appointment" section, or  await confirmation via text and email.</p>
        <button class="pill proc-pill" data-go="visits"><span>Your visits</span>${CHEV}</button>
      </article>`,

    mount(el, { state, params, set }) {
      // First booking only. A "Restart prototype" resets state.booked, which re-arms it.
      if (state.booked && state.confirmationScheduled) return;
      const token = Date.now();
      const patch = { booked: true, visit: 'review', confirmationScheduled: token };
      if (params.doctor) patch.booking = Object.assign({}, params);
      set(patch);
      // Deliberately not cleared on unmount: the nurse's confirmation arrives
      // while the user is elsewhere in the app, like a real notification.
      setTimeout(() => {
        if (Oma.state.confirmationScheduled !== token || !Oma.state.booked) return; // restarted meanwhile
        Oma.set({ visit: 'confirmed' });
        Oma.toast({
          title: 'Consultation Confirmed',
          body: 'A nurse has reviewed your request. Your consultation is confirmed.',
          go: 'home',
        });
      }, 7000);
    },
  });
})();
