document.addEventListener('DOMContentLoaded', () => {
  const card = document.querySelector('.contact-form');
  const status = document.querySelector('.status-message');
  const buttons = document.querySelectorAll('.choose button');
  const forms = {
    booking: document.getElementById('bookingForm'),
    message: document.getElementById('messageForm')
  };

  function showMessage(text, isSuccess) {
    status.textContent = text;
    status.className = `status-message ${isSuccess ? 'success' : 'error'}`;
    if (text) status.scrollIntoView({ block: 'nearest' });
  }

  // ================== Book a table / Send a message ==================
  function showForm(name) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.form === name)));
    forms.booking.hidden = name !== 'booking';
    forms.message.hidden = name !== 'message';
    showMessage('');
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => showForm(button.dataset.form));
  });

  // ================== Sending ==================
  async function handleFormSubmit(form, widget) {
    const formData = new FormData(form);
    const button = form.querySelector('[type="submit"]');

    if (formData.get('form_type') === 'booking' && new Date(formData.get('date')).getUTCDay() === 1) {
      showMessage('Bookings are not accepted on Mondays.', false);
      return;
    }

    showMessage('The form works. This is a preview, so nothing was sent.', true);
  }

  // The number is the captcha's place on the page
  [forms.booking, forms.message].forEach((form, widget) => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      handleFormSubmit(form, widget);
    });
  });

  // ================== Links to /contact#booking ==================
  function openBooking() {
    showForm('booking');
    card.scrollIntoView({ block: 'nearest' });
  }

  if (window.location.hash === '#booking') {
    // Fill in what the guest already chose on the home page coupon
    const chosen = new URLSearchParams(window.location.search);
    ['date', 'time', 'people'].forEach(name => {
      const field = forms.booking.elements[name];
      if (!chosen.get(name)) return;
      field.value = chosen.get(name);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    openBooking();
  }

  document.querySelectorAll('a[href="/DagGurkhaLiverpool/contact#booking"]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      openBooking();
      forms.booking.elements.date.focus({ preventScroll: true });
    });
  });
});
