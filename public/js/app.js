// public/js/app.js - front-end JavaScript for Paws & Homes
// Talks to the Node.js/Express API using fetch()

const params = new URLSearchParams(window.location.search);

// Escape text before putting it in HTML (prevents XSS)
function esc(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

// ---------------------------------------------------------------
// 1. ADOPT PAGE: load pets from the database and show them as cards
// ---------------------------------------------------------------
async function loadPets(type = 'All') {
  const box = document.getElementById('pets-container');
  if (!box) return;
  box.innerHTML = '<p>Loading pets...</p>';
  try {
    const res = await fetch('/api/pets?type=' + encodeURIComponent(type));
    const pets = await res.json();
    if (!pets.length) {
      box.innerHTML = '<p>No pets available in this category right now.</p>';
      return;
    }
    box.innerHTML = pets.map((p) => `
      <div class="pet-card">
        <img src="${esc(p.image)}" alt="${esc(p.name)} the ${esc(p.breed)}">
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.emoji)} ${esc(p.breed)}</p>
        <p>Age: ${esc(p.age)}</p>
        <p>${esc(p.description)}</p>
        <a href="adoption-form.html?pet=${p.id}">Adopt ${esc(p.name)}</a>
      </div>`).join('');
  } catch (err) {
    box.innerHTML = '<p>Could not load pets. Is the server running?</p>';
  }
}

const filter = document.getElementById('petFilter');
if (filter) {
  filter.addEventListener('change', () => loadPets(filter.value));
}
loadPets();

// ---------------------------------------------------------------
// 2. ADOPTION FORM: fill the pet dropdown from the database
// ---------------------------------------------------------------
async function fillPetSelect() {
  const select = document.getElementById('pet');
  if (!select) return;
  try {
    const pets = await (await fetch('/api/pets')).json();
    select.innerHTML = '<option value="">-- Select a Pet --</option>' +
      pets.map((p) => `<option value="${p.id}">${esc(p.name)} - ${esc(p.breed)}</option>`).join('');
    if (params.get('pet')) select.value = params.get('pet');   // pre-select from ?pet=3
  } catch (err) {
    select.innerHTML = '<option value="">Could not load pets</option>';
  }
}
fillPetSelect();

// ---------------------------------------------------------------
// 3. DONATION FORM: enable the custom-amount box only for "Other"
// ---------------------------------------------------------------
const amountSelect = document.getElementById('amount');
const customAmount = document.getElementById('customamount');
if (amountSelect && customAmount) {
  const toggle = () => {
    const other = amountSelect.value === 'Other';
    customAmount.disabled = !other;
    customAmount.required = other;
    if (!other) customAmount.value = '';
  };
  amountSelect.addEventListener('change', toggle);
  toggle();
}

// ---------------------------------------------------------------
// 4. ALL FORMS (adoption, volunteer, donate, contact):
//    send data to the API with fetch(), then redirect to success page
// ---------------------------------------------------------------
document.querySelectorAll('form[data-api]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // show messages here
    let msg = form.querySelector('.form-message');
    if (!msg) {
      msg = document.createElement('div');
      msg.className = 'form-message';
      form.prepend(msg);
    }
    msg.textContent = '';
    msg.className = 'form-message';

    const data = Object.fromEntries(new FormData(form).entries());
    // unchecked checkboxes are not sent by the browser, so add them explicitly
    form.querySelectorAll('input[type=checkbox]').forEach((c) => (data[c.name] = c.checked));

    const btn = form.querySelector('input[type=submit]');
    const oldLabel = btn.value;
    btn.disabled = true;
    btn.value = 'Submitting...';

    try {
      const res = await fetch(form.dataset.api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        window.location.href = 'success.html?type=' + form.dataset.type;
      } else {
        msg.textContent = result.message || 'Something went wrong.';
        msg.classList.add('error');
        msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (err) {
      msg.textContent = 'Could not reach the server. Please try again.';
      msg.classList.add('error');
    } finally {
      btn.disabled = false;
      btn.value = oldLabel;
    }
  });
});

// ---------------------------------------------------------------
// 5. SUCCESS PAGE: personalised message depending on the form used
// ---------------------------------------------------------------
const successText = {
  adoption: 'Your adoption application has been received. Our team will review it and contact you soon.',
  volunteer: 'Thank you for volunteering! We will contact you with the next steps.',
  donation: 'Thank you for your generous donation. Every rupee helps an animal in need.',
  contact: 'Your message has been sent. We will get back to you shortly.',
};
const successBox = document.getElementById('success-text');
if (successBox && successText[params.get('type')]) {
  successBox.textContent = successText[params.get('type')];
}
