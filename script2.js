// script.js (محسّن مع WhatsApp Quick Chat)
document.addEventListener('DOMContentLoaded', () => {
  /** Helpers **/
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const safeAddListener = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };

  // config (ضع هنا رقم الواتساب بدون + أو مسافات، مع كود الدولة)
  const SUPPORT_PHONE = "201093963670";
  const SITE_CONFIG = {                                                                   
    WHATSAPP_PHONE: '+201093963670', // مثال: '201234567890' = +20 1234567890
    FALLBACK_COURSE_LINK: 'https://cdn.yoursite.com/course-package.zip' // رابط احتياطي
  };

  // ===== WhatsApp Quick Chat Feature =====
  function openWhatsApp(message) {
    const phone = SITE_CONFIG.WHATSAPP_PHONE.replace('+','');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  }

  function buildWhatsAppMessage(name, phone, plan){
    const pkg = plan === 'advanced'
      ? 'الباقة المتقدمة - 1700 ج'
      : 'الباقة الأساسية - 900 ج';

    return `مرحباً 👋
أرغب في الاشتراك في ${pkg}

الاسم: ${name || ''}
رقم الهاتف: ${phone || ''}

أرجو إرسال خطوات الدفع ورابط الكورس.`;
  }

  /** Mobile menu toggle **/
  const mobileMenu = $('.mobile-menu');
  const nav = $('nav');
  safeAddListener(mobileMenu, 'click', () => {
    if (!nav) return;
    nav.classList.toggle('active');
    const expanded = nav.classList.contains('active');
    mobileMenu.setAttribute('aria-expanded', String(expanded));
  });

  /** Accordion (robust) **/
  const accordionHeaders = $$('.accordion-header');
  accordionHeaders.forEach(header => {
    header.addEventListener('click', function () {
      const item = this.closest('.accordion-item');
      if (!item) return;
      const content = item.querySelector('.accordion-content');
      const isActive = content && content.classList.contains('active');

      $$('.accordion-content').forEach(c => c.classList.remove('active'));
      $$('.accordion-header').forEach(h => h.classList.remove('active'));

      if (!isActive && content) {
        content.classList.add('active');
        this.classList.add('active');
      }
    });
  });

  /** Modal utils **/
  const paymentModal = $('#paymentModal');
  const successModal = $('#successModal');
  const closeModalBtn = $('.close-modal');
  const modalContentSelector = '.modal-content';

  function openModal(modal) {
    if (!modal) return;
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'auto';
  }

  safeAddListener(closeModalBtn, 'click', () => closeModal(paymentModal));

  window.addEventListener('click', (e) => {
    if (paymentModal && e.target === paymentModal) closeModal(paymentModal);
    if (successModal && e.target === successModal) closeModal(successModal);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(paymentModal);
      closeModal(successModal);
    }
  });

  /** Plan selection -> fill hidden input, open modal, WhatsApp quick chat **/
  const selectPlanButtons = $$('.select-plan');
  const selectedPlanInput = $('#selectedPlan');
  const modalTitle = $('#modalTitle');

  selectPlanButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const plan = btn.getAttribute('data-plan') || 'basic';
      if (selectedPlanInput) selectedPlanInput.value = plan;

      if (modalTitle) {
        modalTitle.textContent = plan === 'basic'
          ? 'إتمام شراء — الباقة الأساسية (900 ج)'
          : 'إتمام شراء — الباقة المتقدمة (1700 ج)';
      }

      // فتح واتساب مباشرة برسالة جاهزة
      const msg = buildWhatsAppMessage('', '', plan);
      openWhatsApp(msg);

      openModal(paymentModal);
    });
  });

  /** Payment options (event delegation) **/
  const paymentOptionsContainer = $('.payment-options');
  if (paymentOptionsContainer) {
    paymentOptionsContainer.addEventListener('click', (e) => {
      const option = e.target.closest('.payment-option');
      if (!option) return;
      $$('.payment-option', paymentOptionsContainer).forEach(opt => opt.classList.remove('selected'));
      option.classList.add('selected');
    });
  }

  /** Form submission with better error handling **/
  const paymentForm = $('#paymentForm');
  if (paymentForm) {
    paymentForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      const nameEl = $('#name');
      const emailEl = $('#email');
      const phoneEl = $('#phone');

      const name = nameEl ? nameEl.value.trim() : '';
      const email = emailEl ? emailEl.value.trim() : '';
      const phone = phoneEl ? phoneEl.value.trim() : '';
      const plan = selectedPlanInput ? selectedPlanInput.value || 'basic' : 'basic';
      const methodEl = document.querySelector('.payment-option.selected');
      const method = methodEl ? methodEl.getAttribute('data-method') : null;

      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!name || !email || !phone) {
        alert('اكمل جميع الحقول المطلوبة.');
        return;
      }
      if (!emailRe.test(email)) {
        alert('ادخل بريد إلكتروني صحيح.');
        return;
      }

      const payload = { name, email, phone, package: plan, method: method || 'manual' };

      const submitBtn = this.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.origText = submitBtn.textContent;
        submitBtn.textContent = 'جاري المعالجة...';
      }

      try {
        const res = await fetch('/api/create_order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        let json;
        try {
          json = await res.json();
        } catch (parseErr) {
          throw new Error('خطأ في استجابة السيرفر (غير قابلة للقراءة).');
        }

        if (!res.ok) {
          throw new Error(json?.error || json?.message || `خطأ من السيرفر: ${res.status}`);
        }

        closeModal(paymentModal);

        const downloadLink = $('#downloadLink');
        const whatsappLink = $('#whatsappLink');
        if (downloadLink) downloadLink.href = json.download_link || SITE_CONFIG.FALLBACK_COURSE_LINK || '#';

        const waMessage = `مرحبا، لدي استفسار بخصوص طلب رقم #${json.order_id}.\nالاسم: ${name}\nالباقة: ${plan}\nالرقم: ${phone}`;
        if (whatsappLink) {
          whatsappLink.href = json.whatsapp_link || `https://wa.me/${SITE_CONFIG.WHATSAPP_PHONE.replace('+','')}?text=${encodeURIComponent(waMessage)}`;
        }

        const successMessage = $('#successMessage');
        if (successMessage) {
          successMessage.textContent = `تم إنشاء طلبك رقم #${json.order_id} بنجاح! ستحصل على رابط الكورس ورسالة تفعيل قريبًا.`;
        }

        openModal(successModal);

        this.reset();
        $$('.payment-option').forEach(opt => opt.classList.remove('selected'));
      } catch (err) {
        alert('فشل إنشاء الطلب: ' + (err.message || 'خطأ غير معروف'));
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.origText || 'ادفع الآن';
        }
      }
    });
  }

  if (successModal) {
    successModal.addEventListener('click', function (e) {
      if (e.target === this) closeModal(successModal);
    });
  }

  /** Smooth scrolling **/
  $$('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (!targetElement) return;
      e.preventDefault();
      window.scrollTo({
        top: targetElement.offsetTop - 80,
        behavior: 'smooth'
      });
      if (nav) nav.classList.remove('active');
    });
  });

  // ===== Quick WhatsApp Button (footer or anywhere) =====
  const quickWhatsapp = document.querySelector('#quick-whatsapp');
  if(quickWhatsapp){
    quickWhatsapp.addEventListener('click', (e)=>{
      e.preventDefault();
      const msg = `مرحباً 👋\nأريد الاستفسار عن كورس التداول وطرق الدفع.`;
      openWhatsApp(msg);
    });
  }
});
