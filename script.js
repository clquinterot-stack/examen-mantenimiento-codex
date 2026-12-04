const examples = [
  { category: 'Alumbrado', location: 'Parque central', description: 'La luminaria junto a la cancha permanece apagada por la noche.', status: 'En revisión' },
  { category: 'Huecos', location: 'Calle 12 con carrera 6', description: 'Hay un hueco en la vía cerca del cruce peatonal.', status: 'Pendiente' },
  { category: 'Basura', location: 'Plazoleta del barrio', description: 'Se retiraron los residuos acumulados junto a las bancas.', status: 'Resuelto' }
];

const storageKey = 'mibarrio-reports-v1';
const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
const reportForm = document.querySelector('#report-form');
const contactForm = document.querySelector('#contact-form');
const photo = reportForm.elements.photo;
const preview = document.querySelector('#photo-preview');
const categoryFilter = document.querySelector('#category-filter');
const statusFilter = document.querySelector('#status-filter');
const reportMessage = document.querySelector('#report-message');
const viewSaved = document.querySelector('#view-saved');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

function setMessage(element, message, error = false) {
  element.textContent = message;
  element.classList.toggle('error', error);
}

function readReports() {
  const items = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(items)) throw new Error('Formato de reportes inválido');
  return items;
}

function renderReports() {
  let saved = [];
  try {
    saved = readReports();
  } catch {
    setMessage(reportMessage, 'El almacenamiento local no está disponible.', true);
  }
  const reports = [...saved, ...examples].filter(report =>
    (!categoryFilter.value || report.category === categoryFilter.value) &&
    (!statusFilter.value || report.status === statusFilter.value)
  );
  const cards = reports.map(report => {
    const card = document.createElement('article');
    card.className = 'report';
    const status = document.createElement('span');
    status.className = 'status';
    status.dataset.status = report.status;
    status.textContent = report.status;
    const title = document.createElement('h3');
    title.textContent = report.category;
    const location = document.createElement('small');
    location.textContent = report.location + (examples.includes(report) ? ' · Ejemplo' : ' · Guardado en este navegador');
    const description = document.createElement('p');
    description.textContent = report.description;
    card.append(status, title, location, description);
    if (report.photo) {
      const image = document.createElement('img');
      image.src = report.photo;
      image.alt = 'Evidencia fotográfica del reporte de ' + report.category.toLowerCase();
      image.loading = 'lazy';
      card.append(image);
    }
    return card;
  });
  document.querySelector('#report-list').replaceChildren(...cards);
  document.querySelector('#report-count').textContent = reports.length
    ? reports.length + (reports.length === 1 ? ' reporte' : ' reportes')
    : 'No hay reportes para estos filtros.';
}

let previewUrl;
function updatePhotoPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  preview.hidden = true;
  preview.removeAttribute('src');
  photo.setCustomValidity('');
  const file = photo.files[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    photo.setCustomValidity('Selecciona una imagen JPG, PNG o WebP de hasta 2 MB.');
    photo.reportValidity();
    return;
  }
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  preview.hidden = false;
}

function readPhoto(file) {
  if (!file) return Promise.resolve('');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

async function saveReport(event) {
  event.preventDefault();
  const data = new FormData(reportForm);
  const location = data.get('location').trim();
  const description = data.get('description').trim();
  if (!location || description.length < 10) {
    setMessage(reportMessage, 'Escribe una ubicación y una descripción de al menos 10 caracteres.', true);
    return;
  }

  const fields = reportForm.querySelector('fieldset');
  fields.disabled = true;
  viewSaved.hidden = true;
  try {
    const image = await readPhoto(photo.files[0]);
    const report = { category: data.get('category'), location, description, status: 'Pendiente', photo: image };
    localStorage.setItem(storageKey, JSON.stringify([report, ...readReports()]));
    reportForm.reset();
    updatePhotoPreview();
    categoryFilter.value = '';
    statusFilter.value = '';
    renderReports();
    setMessage(reportMessage, 'Reporte guardado en este navegador.');
    viewSaved.hidden = false;
  } catch {
    setMessage(reportMessage, 'No pudimos guardar el reporte. Si adjuntaste una foto, prueba con un archivo más pequeño.', true);
  } finally {
    fields.disabled = false;
  }
}

function validateContact(event) {
  event.preventDefault();
  const data = new FormData(contactForm);
  const result = document.querySelector('#contact-message');
  if (!data.get('name').trim() || data.get('message').trim().length < 10) {
    setMessage(result, 'Completa el nombre y escribe un mensaje de al menos 10 caracteres.', true);
    return;
  }
  setMessage(result, 'Datos válidos. La comprobación se realizó en este navegador.');
}

menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', event => {
  if (event.target.matches('a')) setMenu(false);
});
document.querySelector('.header').addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.querySelectorAll('[data-category]').forEach(link => {
  link.addEventListener('click', () => {
    reportForm.elements.category.value = link.dataset.category;
  });
});
preview.addEventListener('error', () => {
  preview.hidden = true;
  photo.setCustomValidity('El archivo seleccionado no se pudo abrir como imagen.');
  photo.reportValidity();
});
photo.addEventListener('change', updatePhotoPreview);
categoryFilter.addEventListener('change', renderReports);
statusFilter.addEventListener('change', renderReports);
reportForm.addEventListener('submit', saveReport);
contactForm.addEventListener('submit', validateContact);
renderReports();
