// script.js (محسّن)
document.addEventListener('DOMContentLoaded', () => {
  /** Helpers **/
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const safeAddListener = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
// config (ضع هنا رقم الواتساب بدون + أو مسافات، مع كود الدولة)،
  const SUPPORT_PHONE = "201093963670";
  const SITE_CONFIG = {
  WHATSAPP_PHONE: '+201093963670', // مثال: '201234567890' = +20 1234567890
  FALLBACK_COURSE_LINK: 'https://cdn.yoursite.com/course-package.zip' // رابط احتياطي
};

  /** Mobile menu toggle **/
  const mobileMenu = $('.mobile-menu');
  const nav = $('nav');
  safeAddListener(mobileMenu, 'click', () => {
    if (!nav) return;
    nav.classList.toggle('active');
    // accessibility
    const expanded = nav.classList.contains('active');
    // mobileMenu.setAttribute('aria-expanded', expanded);
    mobileMenu.setAttribute('aria-expanded', String(expanded));
  });

  /** Accordion (robust) **/
  const accordionHeaders = $$('.accordion-header');
  accordionHeaders.forEach(header => {
    header.addEventListener('click', function () {
      // find the content reliably inside the accordion-item
      const item = this.closest('.accordion-item');
      if (!item) return;
      const content = item.querySelector('.accordion-content');
      const isActive = content && content.classList.contains('active');

      // Close all accordions (page-wide). If you want scoped behaviour,
      // restrict selector to parent container.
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

  // close icon
  safeAddListener(closeModalBtn, 'click', () => closeModal(paymentModal));

  // close clicking outside content
  window.addEventListener('click', (e) => {
    if (paymentModal && e.target === paymentModal) closeModal(paymentModal);
    if (successModal && e.target === successModal) closeModal(successModal);
  });

  // close with Escape
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(paymentModal);
      closeModal(successModal);
    }
  });

  /** Plan selection -> fill hidden input and open modal **/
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

      // simple validation
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!name || !email || !phone) {
        alert('اكمل جميع الحقول المطلوبة.');
        return;
      }
      if (!emailRe.test(email)) {
        alert('ادخل بريد إلكتروني صحيح.');
        return;
      }

      // Prepare payload
      const payload = { name, email, phone, package: plan, method: method || 'manual' };

      // Disable button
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

        // Better handling of non-200 responses
        let json;
        try {
          json = await res.json();
        } catch (parseErr) {
          throw new Error('خطأ في استجابة السيرفر (غير قابلة للقراءة).');
        }

        if (!res.ok) {
          throw new Error(json?.error || json?.message || `خطأ من السيرفر: ${res.status}`);
        }

        // success
        closeModal(paymentModal);

        // set links (fall back to '#')
        const downloadLink = $('#downloadLink');
        const whatsappLink = $('#whatsappLink');
        // if (downloadLink) downloadLink.href = json.download_link || '#';
        if (downloadLink) downloadLink.href = json.download_link || SITE_CONFIG.FALLBACK_COURSE_LINK || '#';
        // if (whatsappLink) whatsappLink.href = json.whatsapp_link || '#';
        // بعد نجاح الطلب (داخل block success)
        const SUPPORT_PHONE = SITE_CONFIG.WHATSAPP_PHONE; // من config
        // رسالة جاهزة للواتساب (تُملأ تلقائياً)
        const waMessage = `مرحبا، لدي استفسار بخصوص طلب رقم #${json.order_id}.\nالاسم: ${name}\nالباقة: ${plan}\nالرقم: ${phone}`;
        // رابط WhatsApp الرسمي (wa.me) — تأكد أن SUPPORT_PHONE بدون + ولا فراغات
        const waHref = `https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(waMessage)}`;

        if (whatsappLink) {
          // إذا السيرفر أعطى رابط واتساب استخدمه، وإلا استخدم الرابط المبني
          whatsappLink.href = json.whatsapp_link || waHref;
          // اجعل الزر يفتح في تبويب/نافذة جديدة (موجود في HTML target="_blank")
        }

        const successMessage = $('#successMessage');
        if (successMessage) {
          successMessage.textContent = `تم إنشاء طلبك رقم #${json.order_id} بنجاح! ستحصل على رابط الكورس ورسالة تفعيل قريبًا.`;
        }

        openModal(successModal);

        // reset form after success only
        this.reset();
        $$('.payment-option').forEach(opt => opt.classList.remove('selected'));
      } catch (err) {
        // show friendly error
        alert('فشل إنشاء الطلب: ' + (err.message || 'خطأ غير معروف'));
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.origText || 'ادفع الآن';
        }
      }
    });
  }

  // Close success modal by clicking on backdrop already set above.
  if (successModal) {
    successModal.addEventListener('click', function (e) {
      if (e.target === this) closeModal(successModal);
    });
  }

  /** Smooth scrolling (skip href="#" anchors) **/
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
});




// // Mobile Menu Toggle
//         document.querySelector('.mobile-menu').addEventListener('click', function() {
//             document.querySelector('nav').classList.toggle('active');
//         });

//         // Accordion Functionality
//         const accordionHeaders = document.querySelectorAll('.accordion-header');

//         accordionHeaders.forEach(header => {
//             header.addEventListener('click', function() {
//                 const content = this.nextElementSibling;
//                 const isActive = content.classList.contains('active');

//                 // Close all accordions
//                 document.querySelectorAll('.accordion-content').forEach(item => {
//                     item.classList.remove('active');
//                 });
//                 document.querySelectorAll('.accordion-header').forEach(item => {
//                     item.classList.remove('active');
//                 });

//                 // Open clicked accordion if it wasn't active
//                 if (!isActive) {
//                     content.classList.add('active');
//                     this.classList.add('active');
//                 }
//             });
//         });

//         /* ====== Plan selection: يملأ hidden input بالباقة ويظهر المودال ====== */
//         const selectPlanButtons = document.querySelectorAll('.select-plan');
//         const paymentModal = document.getElementById('paymentModal');
//         const closeModal = document.querySelector('.close-modal');
//         const paymentOptions = document.querySelectorAll('.payment-option');
//         const selectedPlanInput = document.getElementById('selectedPlan');
//         const modalTitle = document.getElementById('modalTitle');

//         selectPlanButtons.forEach(button => {
//           button.addEventListener('click', function() {
//             const plan = this.getAttribute('data-plan'); // basic | premium
//             selectedPlanInput.value = plan;
//             // تحديث عنوان المودال لإظهار الباقة والسعر
//             modalTitle.textContent = plan === 'basic' ? 'إتمام شراء — الباقة الأساسية (900 ج)' : 'إتمام شراء — الباقة المتقدمة (1700 ج)';
//             paymentModal.style.display = 'flex';
//             document.body.style.overflow = 'hidden';
//           });
//         });

//         /* إغلاق المودال */
//         closeModal.addEventListener('click', () => {
//           paymentModal.style.display = 'none';
//           document.body.style.overflow = 'auto';
//         });
//         window.addEventListener('click', (e) => {
//           if (e.target === paymentModal) {
//             paymentModal.style.display = 'none';
//             document.body.style.overflow = 'auto';
//           }
//         });

//         /* اختيار طريقة الدفع */
//         paymentOptions.forEach(option => {
//           option.addEventListener('click', function() {
//             paymentOptions.forEach(opt => opt.classList.remove('selected'));
//             this.classList.add('selected');
//           });
//         });

//         /* ====== إرسال الفورم للباك-إند ====== */
//         document.getElementById('paymentForm').addEventListener('submit', async function(e) {
//           e.preventDefault();

//           // اجمع البيانات
//           const name = document.getElementById('name').value.trim();
//           const email = document.getElementById('email').value.trim();
//           const phone = document.getElementById('phone').value.trim();
//           const plan = document.getElementById('selectedPlan').value || 'basic';
//           const methodEl = document.querySelector('.payment-option.selected');
//           const method = methodEl ? methodEl.getAttribute('data-method') : 'manual';

//           if (!name || !email || !phone) {
//             alert('اكمل جميع الحقول المطلوبة.');
//             return;
//           }

//           // Prepare payload
//           const payload = { name, email, phone, package: plan, method };

//           // Disable button to avoid double submits
//           const submitBtn = this.querySelector('button[type="submit"]');
//           submitBtn.disabled = true;
//           submitBtn.textContent = 'جاري المعالجة...';

//           try {
//             const res = await fetch('/api/create_order', {
//               method: 'POST',
//               headers: { 'Content-Type': 'application/json' },
//               body: JSON.stringify(payload)
//             });
//             const json = await res.json();

//             if (json.success) {
//               // إظهار نافذة النجاح
//               paymentModal.style.display = 'none';
//               document.body.style.overflow = 'auto';

//               // تعيين روابط التنزيل والواتساب
//               document.getElementById('downloadLink').href = json.download_link || '#';
//               document.getElementById('whatsappLink').href = json.whatsapp_link || '#';

//               // إظهار رسالة النجاح
//               document.getElementById('successMessage').textContent =
//                 `تم إنشاء طلبك رقم #${json.order_id} بنجاح! ستحصل على رابط الكورس ورسالة تفعيل قريبًا.`;

//               // إظهار نافذة النجاح
//               document.getElementById('successModal').style.display = 'flex';
//             } else {
//               alert('فشل إنشاء الطلب: ' + (json.error || 'خطأ غير معروف'));
//             }
//           } catch (err) {
//             alert('خطأ في الاتصال بالسيرفر: ' + err.message);
//           } finally {
//             submitBtn.disabled = false;
//             submitBtn.textContent = 'ادفع الآن';
//             this.reset();
//             paymentOptions.forEach(opt => opt.classList.remove('selected'));
//           }
//         });

//         // إغلاق نافذة النجاح
//         document.getElementById('successModal').addEventListener('click', function(e) {
//           if (e.target === this) {
//             this.style.display = 'none';
//             document.body.style.overflow = 'auto';
//           }
//         });

//         // Smooth Scrolling
//         document.querySelectorAll('a[href^="#"]').forEach(anchor => {
//             anchor.addEventListener('click', function (e) {
//                 e.preventDefault();

//                 const targetId = this.getAttribute('href');
//                 if (targetId === '#') return;

//                 const targetElement = document.querySelector(targetId);
//                 if (targetElement) {
//                     window.scrollTo({
//                         top: targetElement.offsetTop - 80,
//                         behavior: 'smooth'
//                     });

//                     // Close mobile menu if open
//                     document.querySelector('nav').classList.remove('active');
//                 }
//             });
//         });
