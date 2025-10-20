// Aeryn Salon - Landing page interactions (no external deps)
(function(){
  const WA_LINK = 'https://wa.me/6281316801311?text=Halo%20Aeryn%20Salon,%20saya%20ingin%20reservasi';

  function ready(fn){ if(document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function(){
    var y = document.getElementById('year');
    if(y) y.textContent = String(new Date().getFullYear());

    // Smooth scroll for in-page anchors
    document.querySelectorAll('a[href^="#"]').forEach(function(a){
      a.addEventListener('click', function(e){
        var href = a.getAttribute('href');
        if(!href || href === '#' || href.length < 2) return;
        var target = document.querySelector(href);
        if(target){
          e.preventDefault();
          target.scrollIntoView({behavior:'smooth', block:'start'});
          history.pushState(null, '', href);
        }
      });
    });

    // Simple outbound link tracking (console only)
    document.querySelectorAll('[data-track]').forEach(function(el){
      el.addEventListener('click', function(){
        try{ console.log('[track]', el.getAttribute('data-track')); }catch(err){}
      });
    });

    // Hide sticky CTA when the final CTA is visible (mobile-first)
    var sticky = document.getElementById('stickyCta');
    var finalCta = document.getElementById('final-cta');
    if(sticky && finalCta && 'IntersectionObserver' in window){
      var mq = window.matchMedia('(min-width: 768px)');
      function toggleIO(){
        if(mq.matches){
          sticky.style.display = 'none';
          return;
        }
        sticky.style.display = '';
        var io = new IntersectionObserver(function(entries){
          entries.forEach(function(entry){
            if(entry.isIntersecting){ sticky.classList.add('hidden'); }
            else{ sticky.classList.remove('hidden'); }
          });
        }, {root:null, threshold:0.05});
        io.observe(finalCta);
      }
      toggleIO();
      mq.addEventListener('change', toggleIO);
    }
  });
})();
