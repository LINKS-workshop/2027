const ICONS = {
  'X':             `<i class="fa-brands fa-x-twitter" aria-label="X"></i>`,
  'Bluesky':       `<i class="fa-brands fa-bluesky" aria-label="Bluesky"></i>`,
  'Google Scholar':`<i class="ai ai-google-scholar-square" aria-label="Google Scholar"></i>`,
};

const EXT_LINK = 'target="_blank" rel="noopener noreferrer"';

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json();
}

async function loadOrganizers() {
  const grid = document.getElementById('org-grid');
  try {
    const { organizers } = await fetchJSON('data/organizers.json');
    grid.innerHTML = organizers.map(org => {
      const nameHtml = org.website
        ? `<a href="${org.website}" class="org-card-name" ${EXT_LINK}>${org.name}</a>`
        : `<span class="org-card-name">${org.name}</span>`;
      // Email is stored split across two fields in organizers.json to prevent
      // simple scrapers from harvesting full addresses from the raw source.
      // Assembled here at render time so mailto: links still work normally.
      const emailHtml = (org.email_user && org.email_domain)
        ? `<a href="mailto:${org.email_user}@${org.email_domain}" class="org-card-email">${org.email_user}@${org.email_domain}</a>`
        : '';
      const iconsHtml = (org.links || []).reduce((html, l) => {
        const icon = ICONS[l.label];
        return icon && l.url
          ? html + `<a href="${l.url}" class="org-icon" ${EXT_LINK} title="${l.label}">${icon}</a>`
          : html;
      }, '');
      const photoHtml = org.photo
        ? `<img src="${org.photo}" alt="${org.name}" class="org-card-photo">`
        : '';
      return `<div class="org-card">
        ${photoHtml}
        <div class="org-card-info">
          ${nameHtml}
          <span class="org-card-affil">${org.affiliation}</span>
        </div>
        <div class="org-card-right">
          ${emailHtml}
          ${iconsHtml ? `<span class="org-card-icons">${iconsHtml}</span>` : ''}
        </div>
      </div>`;
    }).join('');
    grid.querySelectorAll('.org-card-photo').forEach(img =>
      img.addEventListener('error', () => { img.style.display = 'none'; })
    );
  } catch {
    grid.innerHTML = '<p class="data-error">Could not load organizer data.</p>';
  }
}

async function loadDates() {
  const container = document.getElementById('dates-content');
  try {
    const data = await fetchJSON('data/dates.json');
    if (!data.enabled) {
      container.innerHTML = '<p class="tba-notice">CHI 2027 runs May 10&ndash;14, 2027. The workshop day and submission dates will be announced soon.</p>';
      return;
    }
    const noteHtml = data.note ? `<div class="prose dates-note"><p>${data.note}</p></div>` : '';
    container.innerHTML = `${noteHtml}<table>
      <thead><tr><th>Event</th><th>Date</th></tr></thead>
      <tbody>${data.dates.map(d => `
        <tr>
          <td>${d.event}</td>
          <td>${d.date}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  } catch {
    container.innerHTML = '<p class="data-error">Could not load dates.</p>';
  }
}

async function loadProgram() {
  const container = document.getElementById('program-content');
  try {
    const data = await fetchJSON('data/program.json');
    if (!data.enabled) {
      container.innerHTML = '<p class="tba-notice">The workshop program will be announced soon.</p>';
      return;
    }
    const introHtml = (data.intro || []).map(p => `<p>${p}</p>`).join('');
    const sessionsHtml = data.sessions.map(s => `
      <h3 class="subsection-heading">${s.title}</h3>
      <div class="prose"><p>${s.summary}</p></div>
      <table class="prog-table">
        <thead><tr><th>Time</th><th>Activity</th></tr></thead>
        <tbody>${s.activities.map(a => `
          <tr>
            <td class="prog-time">${a.time}</td>
            <td>${a.activity}</td>
          </tr>`).join('')}
        </tbody>
      </table>`).join('');
    const outcomesHtml = (data.outcomes && data.outcomes.items && data.outcomes.items.length)
      ? `<h3 class="subsection-heading">Expected Outcomes</h3>
         <div class="prose">
           <p>${data.outcomes.intro}</p>
           <ul class="plain-list">${data.outcomes.items.map(o => `<li>${o}</li>`).join('')}</ul>
           ${data.outcomes.followup ? `<p>${data.outcomes.followup}</p>` : ''}
         </div>`
      : '';
    container.innerHTML = `<div class="prose">${introHtml}</div>${sessionsHtml}${outcomesHtml}`;
  } catch {
    container.innerHTML = '<p class="data-error">Could not load program.</p>';
  }
}

// The submission form URL lives in data/submission.json. While "url" is empty
// a placeholder notice is shown; paste the form URL there to show the button.
async function loadSubmissionLink() {
  const container = document.getElementById('submission-link');
  try {
    const { url } = await fetchJSON('data/submission.json');
    container.innerHTML = (url && url.trim())
      ? `<a href="${url.trim()}" class="submit-btn" ${EXT_LINK}>Open the submission form <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`
      : '<p class="tba-notice">The submission link will be added here soon.</p>';
  } catch {
    container.innerHTML = '<p class="data-error">Could not load the submission link.</p>';
  }
}

Promise.all([loadOrganizers(), loadDates(), loadProgram(), loadSubmissionLink()]).catch(console.error);

const navToggle = document.querySelector('.nav-toggle');
const navLinks  = document.getElementById('nav-links');

const closeNav = () => {
  navLinks.classList.remove('open');
  navToggle.setAttribute('aria-expanded', false);
};

navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', open);
});

navLinks.addEventListener('click', e => {
  if (e.target.closest('a')) closeNav();
});

document.addEventListener('click', e => {
  if (!navLinks.classList.contains('open')) return;
  if (!navToggle.contains(e.target) && !navLinks.contains(e.target)) closeNav();
});

const heroSubtitle = document.querySelector('.hero-subtitle');
if (heroSubtitle && 'IntersectionObserver' in window) {
  let plays = 0;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        heroSubtitle.classList.remove('is-hopping');
        void heroSubtitle.offsetWidth;
        heroSubtitle.classList.add('is-hopping');
        plays++;
        if (plays >= 2) observer.disconnect();
      } else {
        heroSubtitle.classList.remove('is-hopping');
      }
    });
  }, { threshold: 0.6 });
  observer.observe(heroSubtitle);
}
