/* Onboarding screens, in flow order:
   13. Info / Job Loss Email     (Figma 5:278)   -> email
   1.  Identification           (Figma 24:83)   -> eid
   2.  Confirmation of access   (Figma 24:227)  -> profile
   3.  Privacy notice           (Figma 24:1565) -> privacy (profile + modal)
   4.  Checking Medical History (Figma 26:1722) -> history
   Coordinates in the CSS are Figma pixels (screen-local y = frame y - 85). */
(function () {
  const A = 'assets/onboarding/';
  const CHEV_R = `<img class="pill__chev-right" src="${A}chevron-right-pill.svg" width="24" height="24" alt="">`;
  const CHEV_D = '<img class="pill__chev-down" src="assets/icons/chevron-down-pill.svg" width="24" height="24" alt="">';

  /* =====================================================================
     13. Kela | Fpa welcome email
     ===================================================================== */
  Oma.screen('email', {
    title: 'Kela welcome email',
    tab: 'info',
    nav: false,
    height: 2037,
    className: 'onb-email',
    render: () => `
      <div class="em">
        <div class="em__bar"></div>
        <header class="em__head">
          <img class="em__kela" src="${A}kela-fpa-logo.svg" width="375" height="119" alt="Kela | Fpa" data-reveal="fade">
        </header>

        <section class="em__hero">
          <h1 class="em__h1" data-reveal>Welcome to Oma!</h1>
          <p class="em__sub" data-reveal>Here’s a guide to seamless<br>healthcare transition</p>
          <p class="em__p em__p--hero" data-reveal>We understand that transitioning from<br>occupational healthcare to public healthcare<br>can be challenging, especially during times<br>of job loss. That's why we've introduced Oma,<br>your new automated system designed to<br>make this transition as smooth as possible.</p>
          <a class="em__oma" data-go="eid" aria-label="Access the Oma platform" data-reveal="scale" data-delay="260">
            <img src="assets/brand/oma-logo.svg" width="92.3854" height="29.8732" alt="Oma">
            <span class="em__oma-cta">Sign in to Oma</span>
          </a>
        </section>

        <section class="em__steps">
          <div class="em__col em__col--left">
            <h2 class="em__h2" data-reveal>Your next steps:</h2>
            <div class="em__step em__step--1" data-reveal>
              <h3 class="em__h3">1. Understanding Your Situation</h3>
              <p class="em__p">Upon notifying Kela about your job loss, Oma<br>has automatically gathered your medical<br>history from various healthcare platforms<br>you’ve accessed using your Finnish ID<br>number. Rest assured, your data is secure<br>and private, as you have complete control<br>over permissions.</p>
            </div>
            <hr class="em__rule em__rule--1">
            <div class="em__step em__step--2" data-reveal>
              <h3 class="em__h3">2. Transitioning to Public Healthcare</h3>
              <p class="em__p">To help you through this transition, we<br>have:</p>
              <ul class="em__list">
                <li>Sent this email to inform you about the<br>process.</li>
                <li>Provided step-by-step guidance on<br>accessing public healthcare services.</li>
                <li>Collaborated with job seeker agencies<br>to ensure they refer you to our services,<br>maintaining trust and continuity.</li>
              </ul>
            </div>
          </div>

          <div class="em__col em__col--right">
            <a class="em__step em__step--3" data-go="eid" data-reveal>
              <h3 class="em__h3">3. Accessing Oma Platform<span class="em__arrow" aria-hidden="true">&rarr;</span></h3>
              <p class="em__p">Through strong authentication, you can now<br>access the Oma platform for the first time.<br>Here, you can:</p>
              <ul class="em__list">
                <li>Manage and review your entire medical<br>history.</li>
                <li>Update and control your personal data<br>with our privacy-first approach.</li>
              </ul>
            </a>
            <hr class="em__rule em__rule--2">
            <div class="em__step em__step--4" data-reveal>
              <h3 class="em__h3">4. Seeking Care</h3>
              <p class="em__p">Whenever you feel the need for medical<br>care, Oma is here to assist you:</p>
              <ul class="em__list">
                <li>24/7 AI Assistant: Available through the<br>Oma platform or by call, in multiple<br>languages.</li>
                <li>Self-Assessment: Guided by our AI<br>assistant via call, audio, or text, with<br>tailored follow-up questions based on<br>your responses and medical history.</li>
              </ul>
            </div>
          </div>
        </section>

        <footer class="em__foot">
          <div class="em__foot-rule"></div>
          <h4 class="em__contact" data-reveal="fade">Contact Us</h4>
          <span class="em__phone" data-action="noop" title="Call Kela" data-reveal="fade">
            <img src="${A}email-phone.svg" width="116" height="116" alt="Phone">
          </span>
          <p class="em__sign" data-reveal="fade">Kela Fpa</p>
        </footer>
      </div>`,
  });

  /* =====================================================================
     1. Suomi.fi e-Identification
     Logo rects are the trimmed crops in Figma frame coordinates.
     ===================================================================== */
  const COL0 = 168.8;        // frame x of the first tile column
  const COL_W = 276.33;
  const ROWS = [350, 565, 798]; // frame y of each tile row
  const METHODS = [
    ['certificate-card', 'Certificate card', 291.89, 389.76, 66, 104],
    ['mobile-certificate', 'Mobile certificate', 548.76, 379.80, 144, 144],
    ['op', 'OP Bank Group', 796.18, 379.80, 258, 144],
    ['nordea', 'Nordea', 1075.95, 401.21, 243, 58],
    ['danske-bank', 'Danske Bank', 206.26, 612.78, 410, 68],
    ['handelsbanken', 'Handelsbanken', 468.61, 615.77, 466, 55],
    ['alandsbanken', 'Ålandsbanken', 746.40, 619.75, 459, 39],
    ['s-pankki', 'S-pankki', 1068.98, 604.81, 273, 100],
    ['aktia', 'Aktia', 249.72, 841.83, 235, 86, 2],
    ['pop-pankki', 'POP Pankki', 483.87, 839.34, 404, 95, 2],
    ['saastopankki', 'Säästöpankki', 756.38, 849.80, 406, 75, 2],
    ['oma-saastopankki', 'Oma Säästöpankki', 1063.26, 833.86, 296, 116, 2],
  ];
  const SHOT_SCALE = { 1: 685 / 1376, 2: 551 / 1106 };

  const tile = ([id, label, fx, fy, pw, ph, shot = 1], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const tx = COL0 + col * COL_W;
    const ty = ROWS[row];
    const s = SHOT_SCALE[shot];
    return `
      <button class="eid-tile" data-method="${id}" style="left:${(tx - 141).toFixed(2)}px;top:${ty - 271}px" data-reveal="fade" data-delay="${200 + i * 45}">
        <img class="eid-tile__logo" src="${A}eid-${id}.svg" width="${pw}" height="${ph}" alt=""
          style="left:${(fx - tx).toFixed(2)}px;top:${(fy - ty).toFixed(2)}px;width:${(pw * s).toFixed(2)}px;height:${(ph * s).toFixed(2)}px">
        <span class="eid-tile__label">${label}</span>
        <span class="eid-tile__status" aria-hidden="true"><i></i></span>
      </button>`;
  };

  Oma.screen('eid', {
    title: 'Suomi.fi e-Identification',
    tab: 'home',
    navClass: 'oma-nav--eid',
    height: 1312,
    className: 'onb-eid',
    render: () => `
      <div class="eid">
        <div class="eid__bar">
          <img class="eid__mark" src="${A}eid-suomifi-mark.svg" width="68" height="68" alt="">
          <span class="eid__brand">e-Identification</span>
        </div>

        <div class="eid__main">
          <p class="eid__service" data-reveal>You are identifying yourself to the service</p>
          <img class="eid__oma" src="assets/brand/oma-logo.svg" width="92.3854" height="29.8732" alt="Oma" data-reveal>
          <div class="eid__box" data-reveal="fade" data-delay="140">
            <h1 class="eid__title">Select identification method</h1>
            ${METHODS.map(tile).join('')}
          </div>
          <a class="eid__back" data-go="email">
            <img src="${A}eid-back-arrow.svg" width="44" height="24" alt="">
            <span>Back to service</span>
          </a>
        </div>

        <footer class="eid__foot">
          <img class="eid__suomifi" src="${A}eid-suomifi-logo.svg" width="324" height="88" alt="Suomi.fi">
          <span class="eid__divider"></span>
          <div class="eid__about">
            <p>Suomi.fi e-Identification is a shared identification service for public administration e-services. It will make identification secure and easy. You can<br>use the identification method of your preference. Suomi.fi e-Identification uses a brokering service. The brokering service for Telia Identity<br>Service is provided by Telia Finland Oyj. At the time of identification, the user’s personal identity code and name are transmitted to the service</p>
            <p class="eid__about-last">provider. <a data-action="noop">Privacy notice</a><img src="${A}eid-external-link.svg" width="37" height="32" alt=""></p>
          </div>
          <nav class="eid__links">
            <a data-action="noop" style="left:133.6px">Information about Suomi.fi e-Identification</a>
            <a data-action="noop" style="left:445.6px">Data protection<img src="${A}eid-external-link.svg" width="37" height="32" alt=""></a>
            <a data-action="noop" style="left:600px">Accessibility<img src="${A}eid-external-link.svg" width="37" height="32" alt=""></a>
            <a data-action="noop" style="left:732px">Cookie information<img src="${A}eid-external-link.svg" width="37" height="32" alt=""></a>
            <a data-action="noop" style="left:911.6px">Report an error</a>
          </nav>
        </footer>
      </div>`,

    mount(el, { go, wait }) {
      let busy = false;
      const onClick = async (e) => {
        const t = e.target.closest('.eid-tile');
        if (!t || busy) return;
        busy = true;
        el.classList.add('is-connecting');
        t.classList.add('is-chosen');
        t.setAttribute('aria-busy', 'true');
        await wait(950);
        if (el.isConnected) go('profile');
      };
      el.addEventListener('click', onClick);
      return () => el.removeEventListener('click', onClick);
    },
  });

  /* =====================================================================
     2. Confirmation of access ("Hello Valo,") + 3. Privacy notice modal
     ===================================================================== */
  const profileHTML = ({ state }) => `
    <div class="prof">
      <h1 class="t-h1 prof__title" data-reveal>Hello ${state.user},</h1>
      <div class="prof__card" data-reveal>
        <h2 class="prof__label">Profile</h2>
        <p>Valo Pakkinen</p>
        <p>02.05.2001</p>
        <p>Jämeräntaivaltie 20</p>
        <p>Helsinki, Finland</p>
        <p>00630</p>
      </div>
      <h2 class="prof__h2" data-reveal>What is Oma and How does it work ?</h2>
      <p class="prof__p" data-reveal>Oma is an innovative digital platform designed to streamline and enhance access to Finland’s public healthcare system. By leveraging advanced AI technology, Oma centralizes medical data, simplifies appointment scheduling, and provides personalized healthcare guidance, making it easier for users to navigate their healthcare needs.</p>
      <button class="pill onb-pill prof__continue" data-action="privacy" data-reveal="fade" data-delay="520">
        <span>Continue</span>${CHEV_R}
      </button>
    </div>`;

  const PRIVACY_HTML = `
    <h2 class="onb-privacy__title" data-reveal>Privacy Notice: Access to Patient's Past Medical History</h2>
    <div class="onb-privacy__text" data-reveal>
      <p>At Oma, we value your privacy and are committed to protecting your medical information. To provide comprehensive healthcare, we seek your consent to access your past medical history from private healthcare providers. Accessing your past medical records helps us understand your health background, provide accurate diagnoses and effective treatments, avoid unnecessary tests, and ensure coordinated care across providers.</p>
      <p>Your data will be kept confidential and used only for your healthcare, protected with robust security measures, and handled in compliance with privacy laws. By consenting, you allow OMA to request and use your medical records from private providers. This consent can be withdrawn at any time without affecting your care.</p>
      <p>You have the right to refuse or withdraw consent, request a copy of accessed records, and inquire about how your information is used.</p>
      <p>&#8203;</p>
      <p>For questions or concerns, please contact us at:</p>
      <p>OMA Privacy Officer<br>Email: privacy@omahealth.com<br>Phone: (123) 456-7890</p>
      <p>Thank you for trusting OMA with your healthcare needs.</p>
      <p>Sincerely,<br>The OMA Team</p>
    </div>
    <div class="onb-privacy__more" aria-hidden="true">
      <div class="onb-privacy__more-inner">
        <p>What we retrieve: visit summaries, diagnoses, prescriptions and test results recorded by Terveystalo and Mehiläinen during the last five years. Records are requested once through Kanta, stored encrypted in Finland, and you can review or remove any item later in Your Health.</p>
      </div>
    </div>
    <div class="onb-privacy__actions" data-reveal="fade">
      <button class="pill onb-pill onb-privacy__decline" data-privacy="decline"><span>Do not accept</span>${CHEV_R}</button>
      <button class="pill onb-pill onb-privacy__readmore" data-privacy="more" aria-expanded="false"><span>Read More</span>${CHEV_R}</button>
      <button class="pill onb-pill onb-privacy__accept" data-privacy="accept"><span>Accept and Continue</span>${CHEV_R}</button>
    </div>`;

  function openPrivacy({ modal, go, wait }) {
    let leaving = false;
    let close = () => {};
    modal({
      className: 'onb-privacy',
      html: PRIVACY_HTML,
      onMount(box, closeModal) {
        const stage = document.getElementById('stage');
        let mo = null;
        const onKey = (e) => { if (e.key === 'Escape') done(); };
        const done = () => {
          if (mo) mo.disconnect();
          window.removeEventListener('resize', syncStuck);
          document.removeEventListener('keydown', onKey);
          closeModal();
        };
        close = done;
        document.addEventListener('keydown', onKey);
        // close at once if another screen starts entering (e.g. via the screen menu)
        mo = new MutationObserver(() => {
          if (!box.isConnected) { done(); return; }
          const entering = stage.querySelector('.screen.is-entering');
          if (entering && !/^(profile|privacy)$/.test(entering.dataset.screen)) done();
        });
        mo.observe(stage, { childList: true });

        // on short screens (iPad, laptops) the action row sticks to the bottom; shadow only while it floats
        const layer = box.closest('.oma-modal-layer');
        const actions = box.querySelector('.onb-privacy__actions');
        function syncStuck() {
          const lb = layer.getBoundingClientRect().bottom;
          const bb = box.getBoundingClientRect().bottom;
          actions.classList.toggle('is-stuck', bb - lb > 2);
        }
        layer.addEventListener('scroll', syncStuck, { passive: true });
        window.addEventListener('resize', syncStuck);
        requestAnimationFrame(syncStuck);
        setTimeout(syncStuck, 700);

        const more = box.querySelector('.onb-privacy__more');
        box.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-privacy]');
          if (!b) return;
          const act = b.dataset.privacy;
          if (act === 'decline') { done(); return; }
          if (act === 'more') {
            const open = !box.classList.contains('is-more');
            more.style.height = more.scrollHeight + 'px';
            if (!open) { void more.offsetHeight; more.style.height = '0px'; }
            box.classList.toggle('is-more', open);
            b.setAttribute('aria-expanded', String(open));
            more.setAttribute('aria-hidden', String(!open));
            b.querySelector('span').textContent = open ? 'Read Less' : 'Read More';
            if (open) {
              const end = (ev) => {
                if (ev.propertyName !== 'height') return;
                more.removeEventListener('transitionend', end);
                if (box.classList.contains('is-more')) more.style.height = 'auto';
              };
              more.addEventListener('transitionend', end);
            }
            return;
          }
          if (act === 'accept') {
            if (leaving) return;
            leaving = true;
            done();
            await wait(240);
            go('history');
          }
        });
      },
    });
    return () => close();
  }

  const profileDef = {
    title: 'Confirmation of access',
    tab: 'home',
    height: 1377,
    className: 'onb-profile',
    render: profileHTML,
    mount(el, c) {
      let closeModal = null;
      const onClick = (e) => {
        if (e.target.closest('[data-action="privacy"]')) closeModal = openPrivacy(c);
      };
      el.addEventListener('click', onClick);
      return () => { el.removeEventListener('click', onClick); if (closeModal) closeModal(); };
    },
  };
  Oma.screen('profile', profileDef);

  Oma.screen('privacy', Object.assign({}, profileDef, {
    title: 'Privacy notice',
    mount(el, c) {
      const cleanup = profileDef.mount(el, c);
      const closeModal = openPrivacy(c);
      return () => { cleanup(); closeModal(); };
    },
  }));

  /* =====================================================================
     4. Checking medical history
     ===================================================================== */
  const VISITS = [
    {
      group: 'terveystalo', title: 'Gastroenterology Consultation', date: '16 January 2024',
      doctor: 'Dr. Antti Laine', place: 'Terveystalo Kamppi, Helsinki',
      summary: 'Recurring abdominal pain and bloating. Ultrasound was normal; mild gastritis suspected and treated with a four-week course of omeprazole and dietary advice.',
    },
    {
      group: 'terveystalo', title: 'Neurology Evaluation', date: '10 December 2023',
      doctor: 'Dr. Sanna Virtanen', place: 'Terveystalo Ruoholahti, Helsinki',
      summary: 'Follow-up for frequent tension-type headaches. Neurological examination normal; advised regular sleep, hydration and ibuprofen when needed.',
    },
    {
      group: 'terveystalo', title: 'Pulmonology Appointment', date: '03 November 2023',
      doctor: 'Dr. Mikko Heikkinen', place: 'Terveystalo Kamppi, Helsinki',
      summary: 'Persistent cough after a respiratory infection. Spirometry within normal limits; inhaled corticosteroid prescribed for six weeks.',
    },
    {
      group: 'mehilainen', title: 'Orthopedic Assessment', date: '20 December 2023',
      doctor: 'Dr. Laura Nieminen', place: 'Mehiläinen Ruoholahti, Helsinki',
      summary: 'Right knee pain after running. X-ray showed no structural damage; mild patellofemoral strain, physiotherapy programme recommended.',
    },
    {
      group: 'mehilainen', title: 'Psychiatric Evaluation', date: '10 August 2023',
      doctor: 'Dr. Jukka Korhonen', place: 'Mehiläinen Kamppi, Helsinki',
      summary: 'Stress and sleep difficulties during a demanding work period. No medication started; referred to a short course of cognitive behavioural therapy.',
    },
  ];

  const visitCard = (v, i) => `
    <article class="hist-card hist-card--${v.group}" data-reveal data-delay="${300 + i * 80}">
      <div class="hist-card__head">
        <h3 class="hist-card__title">${v.title}</h3>
        <span class="pill hist-card__date">${v.date}</span>
        <button class="pill onb-pill hist-card__review" data-review="${i}" aria-expanded="false" aria-controls="hist-panel-${i}">
          <span>Review</span>${CHEV_D}
        </button>
      </div>
      <div class="hist-card__panel" id="hist-panel-${i}" role="region" aria-hidden="true">
        <div class="hist-card__body">
          <dl class="hist-card__meta">
            <div><dt>Doctor</dt><dd>${v.doctor}</dd></div>
            <div><dt>Place</dt><dd>${v.place}</dd></div>
            <div><dt>Date</dt><dd>${v.date}</dd></div>
          </dl>
          <p class="hist-card__summary">${v.summary}</p>
        </div>
      </div>
    </article>`;

  Oma.screen('history', {
    title: 'Checking medical history',
    tab: 'home',
    height: 1920,
    className: 'onb-history',
    render: ({ state }) => `
      <div class="hist">
        <h1 class="t-h1 hist__title" data-reveal>Your Medical History</h1>
        <p class="hist__p" data-reveal>Hi ${state.user}, we have retrieved your medical history from your past visits to other medical centers. Please review the overview of your medical history and confirm its accuracy. This helps us ensure that our records are correct and up-to-date, enabling us to provide you with the best possible care.</p>
        <img class="hist__logo hist__logo--terveystalo" src="${A}terveystalo-logo.svg" width="580" height="120" alt="Terveystalo" data-reveal="fade" data-delay="240">
        <div class="hist__group hist__group--terveystalo">
          ${VISITS.slice(0, 3).map((v, i) => visitCard(v, i)).join('')}
        </div>
        <img class="hist__logo hist__logo--mehilainen" src="${A}mehilainen-logo.svg" width="918" height="188" alt="Mehiläinen" data-reveal="fade" data-delay="520">
        <div class="hist__group hist__group--mehilainen">
          ${VISITS.slice(3).map((v, i) => visitCard(v, i + 3)).join('')}
        </div>
        <div class="hist__actions" data-reveal="fade" data-delay="760">
          <button class="pill onb-pill hist__modify" data-action="modify"><span>Modify</span></button>
          <button class="pill onb-pill hist__confirm" data-action="confirm"><span>Confirm and Continue</span>${CHEV_R}</button>
        </div>
      </div>`,

    mount(el, { go, wait }) {
      let leaving = false;

      const setOpen = (card, open) => {
        const panel = card.querySelector('.hist-card__panel');
        const btn = card.querySelector('.hist-card__review');
        if (card.classList.contains('is-open') === open) return;
        panel.style.height = panel.scrollHeight + 'px';
        if (!open) { void panel.offsetHeight; panel.style.height = '0px'; }
        card.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        panel.setAttribute('aria-hidden', String(!open));
        if (open) {
          const end = (ev) => {
            if (ev.propertyName !== 'height') return;
            panel.removeEventListener('transitionend', end);
            if (card.classList.contains('is-open')) panel.style.height = 'auto';
          };
          panel.addEventListener('transitionend', end);
        }
      };

      const onClick = async (e) => {
        const review = e.target.closest('[data-review]');
        if (review) {
          const card = review.closest('.hist-card');
          const open = !card.classList.contains('is-open');
          el.querySelectorAll('.hist-card.is-open').forEach((c) => c !== card && setOpen(c, false));
          setOpen(card, open);
          return;
        }
        const confirm = e.target.closest('[data-action="confirm"]');
        if (confirm && !leaving) {
          leaving = true;
          confirm.classList.add('is-loading');
          await wait(900);
          if (el.isConnected) go('home');
        }
      };
      el.addEventListener('click', onClick);
      return () => { leaving = true; el.removeEventListener('click', onClick); };
    },
  });
})();
