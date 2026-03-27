document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initScrollReveal();
  initDateMin();
  initReservationForm();
});

function initNavbar() {
  const navbar = document.getElementById('navbar');
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('shadow-lg', 'shadow-black/50');
    } else {
      navbar.classList.remove('shadow-lg', 'shadow-black/50');
    }
  });

  menuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
  });

  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
    });
  });
}

function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(el => observer.observe(el));
  } else {
    elements.forEach(el => el.classList.add('visible'));
  }
}

function initDateMin() {
  const fechaInput = document.getElementById('fecha');
  if (!fechaInput) return;
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  fechaInput.min = `${yyyy}-${mm}-${dd}`;
}

function showFieldError(fieldId, message) {
  const errEl = document.getElementById(`err-${fieldId}`);
  const input = document.getElementById(fieldId);
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.remove('hidden');
  }
  if (input) {
    input.classList.add('border-red-500');
    input.classList.remove('border-gray-700');
  }
}

function clearFieldError(fieldId) {
  const errEl = document.getElementById(`err-${fieldId}`);
  const input = document.getElementById(fieldId);
  if (errEl) errEl.classList.add('hidden');
  if (input) {
    input.classList.remove('border-red-500');
    input.classList.add('border-gray-700');
  }
}

function validateForm() {
  let valid = true;
  const fields = ['nombre', 'telefono', 'email', 'fecha', 'hora', 'personas'];
  fields.forEach(f => clearFieldError(f));

  const nombre = document.getElementById('nombre').value.trim();
  if (!nombre || nombre.length < 2) {
    showFieldError('nombre', 'El nombre debe tener al menos 2 caracteres.');
    valid = false;
  }

  const telefono = document.getElementById('telefono').value.trim();
  if (!telefono || !/^[\d\s\-\+\(\)]{7,20}$/.test(telefono)) {
    showFieldError('telefono', 'Ingresa un teléfono válido.');
    valid = false;
  }

  const email = document.getElementById('email').value.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('email', 'Ingresa un correo electrónico válido.');
    valid = false;
  }

  const fecha = document.getElementById('fecha').value;
  if (!fecha) {
    showFieldError('fecha', 'Selecciona una fecha.');
    valid = false;
  } else {
    const selected = new Date(fecha + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selected < today) {
      showFieldError('fecha', 'La fecha debe ser hoy o una fecha futura.');
      valid = false;
    }
  }

  const hora = document.getElementById('hora').value;
  if (!hora) {
    showFieldError('hora', 'Selecciona una hora.');
    valid = false;
  }

  const personas = document.getElementById('personas').value;
  if (!personas) {
    showFieldError('personas', 'Selecciona el número de personas.');
    valid = false;
  }

  return valid;
}

function initReservationForm() {
  const form = document.getElementById('reservaForm');
  if (!form) return;

  const fields = ['nombre', 'telefono', 'email', 'fecha', 'hora', 'personas'];
  fields.forEach(fieldId => {
    const el = document.getElementById(fieldId);
    if (el) {
      el.addEventListener('blur', () => {
        clearFieldError(fieldId);
        if (!el.value.trim()) return;
      });
      el.addEventListener('input', () => clearFieldError(fieldId));
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formErrors = document.getElementById('formErrors');
    const errorList = document.getElementById('errorList');
    formErrors.classList.add('hidden');
    errorList.innerHTML = '';

    if (!validateForm()) return;

    const submitBtn = document.getElementById('submitBtn');
    const btnText = document.getElementById('btnText');
    const btnSpinner = document.getElementById('btnSpinner');

    submitBtn.disabled = true;
    btnText.textContent = 'Enviando...';
    btnSpinner.classList.remove('hidden');

    const payload = {
      nombre: document.getElementById('nombre').value.trim(),
      telefono: document.getElementById('telefono').value.trim(),
      email: document.getElementById('email').value.trim(),
      fecha: document.getElementById('fecha').value,
      hora: document.getElementById('hora').value,
      personas: document.getElementById('personas').value,
      notas: document.getElementById('notas').value.trim(),
    };

    try {
      const res = await fetch('/api/reservaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        form.classList.add('hidden');
        const successBox = document.getElementById('formSuccess');
        const successMsg = document.getElementById('successMsg');
        successMsg.textContent = `¡Gracias, ${data.reservacion.nombre}! Te enviamos la confirmación a ${payload.email}.`;
        successBox.classList.remove('hidden');
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        const errors = data.errors || [data.message || 'Ocurrió un error. Intenta de nuevo.'];
        errors.forEach(err => {
          const li = document.createElement('li');
          li.textContent = err;
          errorList.appendChild(li);
        });
        formErrors.classList.remove('hidden');
      }
    } catch {
      errorList.innerHTML = '<li>Error de conexión. Verifica tu internet e intenta de nuevo.</li>';
      formErrors.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      btnText.textContent = 'Confirmar Reservación';
      btnSpinner.classList.add('hidden');
    }
  });
}
