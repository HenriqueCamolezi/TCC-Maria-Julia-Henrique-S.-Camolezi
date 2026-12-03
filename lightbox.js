// =========================================================================
// LIGHTBOX - SISTEMA DE VISUALIZAÇÃO E ZOOM DE IMAGENS
// =========================================================================
// Tudo fica dentro de uma função isolada: assim as variáveis daqui nunca
// "esbarram" nas variáveis do script.js (os dois arquivos são carregados na
// mesma página e, sem isolamento, um nome repetido derrubaria o script inteiro).
(function () {
    'use strict';

    let currentImageIndex = 0;
    let galleryImages = [];
    let zoomLevel = 1;
    const MAX_ZOOM = 3;
    const MIN_ZOOM = 1;
    const ZOOM_STEP = 0.25;

    let isDragging = false;
    let dragMoved = false;          // true se o usuário realmente arrastou (e não só clicou)
    let suppressClickUntil = 0;     // ignora o "click" que o navegador dispara logo após um arrastar
    let dragStartX = 0;
    let dragStartY = 0;
    let offsetX = 0;
    let offsetY = 0;
    let lastFocusedElement = null;  // para devolver o foco ao fechar (acessibilidade)

    // Cria o modal apenas uma vez
    const lightboxModal = document.createElement('div');
    lightboxModal.id = 'lightbox-modal';
    lightboxModal.className = 'lightbox-modal';
    lightboxModal.setAttribute('role', 'dialog');
    lightboxModal.setAttribute('aria-modal', 'true');
    lightboxModal.setAttribute('aria-label', 'Visualizador de imagens');
    lightboxModal.setAttribute('aria-hidden', 'true');
    lightboxModal.innerHTML = `
        <button type="button" class="lightbox-close" aria-label="Fechar">✕</button>
        <button type="button" class="lightbox-prev" aria-label="Imagem Anterior">❮</button>
        <button type="button" class="lightbox-next" aria-label="Próxima Imagem">❯</button>

        <div class="lightbox-container">
            <div class="lightbox-stage">
                <img alt="Imagem ampliada" class="lightbox-image">
            </div>
            <div class="lightbox-controls">
                <button type="button" class="lightbox-zoom-in" aria-label="Aumentar Zoom">🔍+</button>
                <button type="button" class="lightbox-zoom-out" aria-label="Diminuir Zoom">🔍−</button>
                <button type="button" class="lightbox-reset-zoom" aria-label="Resetar Zoom">Resetar</button>
                <span class="lightbox-counter" aria-live="polite">1 / 1</span>
            </div>
        </div>
    `;

    function ensureLightboxInBody() {
        if (document.body && !document.getElementById('lightbox-modal')) {
            document.body.appendChild(lightboxModal);
        }
    }

    if (document.body) {
        ensureLightboxInBody();
    } else {
        document.addEventListener('DOMContentLoaded', ensureLightboxInBody);
    }

    const lightboxStage = lightboxModal.querySelector('.lightbox-stage');
    const lightboxImage = lightboxModal.querySelector('.lightbox-image');
    const closeBtn = lightboxModal.querySelector('.lightbox-close');
    const prevBtn = lightboxModal.querySelector('.lightbox-prev');
    const nextBtn = lightboxModal.querySelector('.lightbox-next');
    const zoomInBtn = lightboxModal.querySelector('.lightbox-zoom-in');
    const zoomOutBtn = lightboxModal.querySelector('.lightbox-zoom-out');
    const resetZoomBtn = lightboxModal.querySelector('.lightbox-reset-zoom');
    const counterSpan = lightboxModal.querySelector('.lightbox-counter');


    // Torna imagens ampliáveis acessíveis também por teclado.
    /** @param {Element | null} imageElement */
    function prepareLightboxImage(imageElement) {
        if (!imageElement) return;
        if (!imageElement.hasAttribute('tabindex')) imageElement.setAttribute('tabindex', '0');
        if (!imageElement.hasAttribute('role')) imageElement.setAttribute('role', 'button');
        if (!imageElement.hasAttribute('aria-label')) {
            imageElement.setAttribute('aria-label', `Ampliar imagem: ${imageElement.getAttribute('alt') || 'arte'}`);
        }
    }

    /** @param {Node | null} root */
    function prepareImagesIn(root) {
        if (!root || root.nodeType !== 1) return;
        const element = /** @type {Element} */ (root);
        if (element.matches && element.matches('.gallery-img, .secret-art-img')) prepareLightboxImage(element);
        if (element.querySelectorAll) element.querySelectorAll('.gallery-img, .secret-art-img').forEach(prepareLightboxImage);
    }

    prepareImagesIn(document.body);
    const imageObserver = new MutationObserver(mutations => {
        mutations.forEach(mutation => mutation.addedNodes.forEach(prepareImagesIn));
    });
    if (document.body) imageObserver.observe(document.body, { childList: true, subtree: true });

    // Função global para abrir o visualizador (Galerias + Arte Secreta)
    /** @param {HTMLImageElement | null} imageElement */
    window.openLightbox = function (imageElement) {
        if (!imageElement) return;
        prepareLightboxImage(imageElement);
        ensureLightboxInBody();

        const section = imageElement.closest('section');
        if (section && imageElement.classList.contains('gallery-img')) {
            galleryImages = Array.from(section.querySelectorAll('.gallery-img'));
            currentImageIndex = galleryImages.indexOf(imageElement);
        } else {
            galleryImages = [imageElement];
            currentImageIndex = 0;
        }

        // Garante que fique acima de outros modais e abaixo do cursor customizado
        document.body.appendChild(lightboxModal);
        lightboxModal.style.setProperty('z-index', '999990', 'important');
        closeBtn.style.setProperty('z-index', '999995', 'important');
        prevBtn.style.setProperty('z-index', '999995', 'important');
        nextBtn.style.setProperty('z-index', '999995', 'important');
        lightboxModal.querySelector('.lightbox-controls').style.setProperty('z-index', '999995', 'important');

        // Devolve o foco à própria imagem ao fechar, mesmo quando ela não era focável antes.
        lastFocusedElement = imageElement;
        lightboxModal.setAttribute('aria-hidden', 'false');
        lightboxModal.classList.add('active');
        document.body.style.overflow = 'hidden';

        loadImage();
        resetZoom();
        closeBtn.focus({ preventScroll: true });
    };

    function closeLightbox() {
        if (!lightboxModal.classList.contains('active')) return;

        lightboxModal.classList.remove('active');
        lightboxModal.setAttribute('aria-hidden', 'true');
        resetZoom();

        const otherModalOpen = document.querySelector('.reward-modal.active, .secret-modal.active, .nav-menu.active');
        if (!otherModalOpen) {
            document.body.style.overflow = '';
        }

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && document.contains(lastFocusedElement)) {
            lastFocusedElement.focus({ preventScroll: true });
        }
        lastFocusedElement = null;
    }

    function loadImage() {
        const img = galleryImages[currentImageIndex];
        if (!img) return;

        lightboxImage.src = img.currentSrc || img.src;
        lightboxImage.alt = img.alt || 'Arte';
        counterSpan.textContent = `${currentImageIndex + 1} / ${galleryImages.length}`;

        prevBtn.disabled = currentImageIndex <= 0;
        nextBtn.disabled = currentImageIndex >= galleryImages.length - 1;
    }

    function nextImage() {
        if (currentImageIndex < galleryImages.length - 1) {
            currentImageIndex++;
            loadImage();
            resetZoom();
        }
    }

    function prevImage() {
        if (currentImageIndex > 0) {
            currentImageIndex--;
            loadImage();
            resetZoom();
        }
    }

    function updateZoomButtons() {
        zoomOutBtn.disabled = zoomLevel <= MIN_ZOOM;
        zoomInBtn.disabled = zoomLevel >= MAX_ZOOM;
        resetZoomBtn.disabled = zoomLevel === MIN_ZOOM && offsetX === 0 && offsetY === 0;
    }

    function zoomIn() {
        if (zoomLevel < MAX_ZOOM) {
            zoomLevel = Math.min(MAX_ZOOM, Math.round((zoomLevel + ZOOM_STEP) * 100) / 100);
            clampOffsets();
            applyZoom();
        }
    }

    function zoomOut() {
        if (zoomLevel > MIN_ZOOM) {
            zoomLevel = Math.max(MIN_ZOOM, Math.round((zoomLevel - ZOOM_STEP) * 100) / 100);
            clampOffsets();
            applyZoom();
        }
    }

    function resetZoom() {
        zoomLevel = 1;
        offsetX = 0;
        offsetY = 0;
        isDragging = false;
        lightboxImage.style.transition = 'transform 0.2s ease';
        applyZoom();
    }

    function clampOffsets() {
        if (zoomLevel <= 1) {
            offsetX = 0;
            offsetY = 0;
            return;
        }

        const maxX = (lightboxImage.offsetWidth * (zoomLevel - 1)) / 2;
        const maxY = (lightboxImage.offsetHeight * (zoomLevel - 1)) / 2;

        offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
        offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
    }

    function applyZoom() {
        lightboxImage.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${zoomLevel})`;
        lightboxImage.style.cursor = zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default';
        updateZoomButtons();
    }

    // =========================================================================
    // ZOOM COM SCROLL DO MOUSE
    // =========================================================================
    lightboxStage.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.deltaY < 0) zoomIn();
        else zoomOut();
    }, { passive: false });

    // =========================================================================
    // ARRASTAR A IMAGEM (MOUSE + TOUCH)
    // =========================================================================
    /**
     * @param {number} clientX
     * @param {number} clientY
     */
    function startDrag(clientX, clientY) {
        if (zoomLevel <= 1) return;
        isDragging = true;
        dragMoved = false;
        dragStartX = clientX - offsetX;
        dragStartY = clientY - offsetY;
        lightboxImage.style.transition = 'none';
        lightboxImage.style.cursor = 'grabbing';
    }

    /**
     * @param {number} clientX
     * @param {number} clientY
     */
    function moveDrag(clientX, clientY) {
        if (!isDragging || zoomLevel <= 1) return;
        const newX = clientX - dragStartX;
        const newY = clientY - dragStartY;
        if (newX !== offsetX || newY !== offsetY) dragMoved = true;
        offsetX = newX;
        offsetY = newY;
        clampOffsets();
        applyZoom();
    }

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        // Se o usuário arrastou e soltou fora da imagem (mas ainda dentro do palco), o navegador
        // dispara um "click" no palco e o visualizador fecharia sozinho. Ignoramos esse clique.
        if (dragMoved) suppressClickUntil = Date.now() + 300;
        dragMoved = false;
        lightboxImage.style.transition = 'transform 0.2s ease';
        lightboxImage.style.cursor = zoomLevel > 1 ? 'grab' : 'default';
    }

    lightboxImage.addEventListener('mousedown', (e) => {
        if (zoomLevel <= 1) return;
        e.preventDefault();
        startDrag(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endDrag);

    lightboxImage.addEventListener('touchstart', (e) => {
        if (zoomLevel <= 1 || e.touches.length !== 1) return;
        startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    // O touchmove fica na própria imagem (e não na janela): um ouvinte "não passivo" na janela
    // inteira deixava a rolagem do site engasgando no celular mesmo com o visualizador fechado.
    lightboxImage.addEventListener('touchmove', (e) => {
        if (!isDragging || e.touches.length !== 1) return;
        e.preventDefault();
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    window.addEventListener('touchend', endDrag);
    window.addEventListener('touchcancel', endDrag);

    // =========================================================================
    // ABERTURA PARA GALERIAS E ARTE SECRETA (DESKTOP E MOBILE)
    // =========================================================================
    /** @param {Event} e */
    function handleImageOpen(e) {
        const clicked = e.target instanceof Element ? e.target : null;
        const targetImg = /** @type {HTMLImageElement | null} */ (
            clicked && clicked.closest('.gallery-img, .secret-art-img')
        );
        if (!targetImg || targetImg.classList.contains('lightbox-image')) return;

        e.preventDefault();
        e.stopPropagation();
        window.openLightbox(targetImg);
    }

    document.addEventListener('click', handleImageOpen);

    // =========================================================================
    // EVENTOS DOS BOTÕES E FECHAMENTO
    // =========================================================================
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevImage(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextImage(); });
    zoomInBtn.addEventListener('click', (e) => { e.stopPropagation(); zoomIn(); });
    zoomOutBtn.addEventListener('click', (e) => { e.stopPropagation(); zoomOut(); });
    resetZoomBtn.addEventListener('click', (e) => { e.stopPropagation(); resetZoom(); });

    lightboxModal.addEventListener('click', (e) => {
        if (Date.now() < suppressClickUntil) return; // clique "fantasma" depois de arrastar
        if (e.target === lightboxModal || e.target === lightboxStage) {
            closeLightbox();
        }
    });

    // =========================================================================
    // ACESSIBILIDADE E NAVEGAÇÃO COM TECLADO
    // =========================================================================
    document.addEventListener('keydown', (e) => {
        // Permite abrir miniaturas usando Enter ou Espaço.
        if (!lightboxModal.classList.contains('active')) {
            if (e.key === 'Enter' || e.key === ' ') {
                const target = e.target && e.target.closest
                    ? e.target.closest('.gallery-img, .secret-art-img')
                    : null;
                if (target) {
                    e.preventDefault();
                    window.openLightbox(target);
                }
            }
            return;
        }

        // Mantém o foco dentro do diálogo enquanto ele estiver aberto.
        if (e.key === 'Tab') {
            const focusable = Array.from(lightboxModal.querySelectorAll(
                'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
            )).filter(el => el.getClientRects().length > 0);
            if (!focusable.length) {
                e.preventDefault();
                closeBtn.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || !lightboxModal.contains(document.activeElement))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || !lightboxModal.contains(document.activeElement))) {
                e.preventDefault();
                first.focus();
            }
            return;
        }

        // Enquanto o visualizador está aberto, atalhos da página não devem disparar.
        e.stopImmediatePropagation();
        if (['Escape', 'ArrowLeft', 'ArrowRight', '+', '=', '-', '_'].includes(e.key)) {
            e.preventDefault();
        }

        switch (e.key) {
            case 'Escape': closeLightbox(); break;
            case 'ArrowLeft': prevImage(); break;
            case 'ArrowRight': nextImage(); break;
            case '+':
            case '=': zoomIn(); break;
            case '-':
            case '_': zoomOut(); break;
        }
    }, true);
})();
