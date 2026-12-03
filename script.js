// 0. ARMAZENAMENTO SEGURO: usa localStorage quando ele permite leitura e escrita;
//    em modo privado restrito, quota esgotada ou arquivo local, usa memória sem travar o site.
const SAFE_STORAGE = (() => {
    const memory = new Map();
    const fallback = {
        getItem: (/** @type {string} */ key) => memory.has(String(key)) ? memory.get(String(key)) : null,
        setItem: (/** @type {string} */ key, /** @type {string} */ value) => memory.set(String(key), String(value)),
        removeItem: (/** @type {string} */ key) => memory.delete(String(key)),
        clear: () => memory.clear()
    };

    try {
        const store = window.localStorage;
        const testKey = '__site_storage_check__';
        const previousValue = store.getItem(testKey);
        store.setItem(testKey, 'ok');
        store.removeItem(testKey);
        if (previousValue !== null) store.setItem(testKey, previousValue);
        return store;
    } catch (error) {
        return fallback;
    }
})();

// =========================================================================
// IMAGENS COM NOME ALTERNATIVO
// Se a imagem da esquerda não existir na pasta, o site tenta as da direita, na ordem.
// (Corrige a foto do Geto quando o nome do arquivo não bate com o que está no HTML.)
// =========================================================================
const imagensAlternativas = {
    'Suguru geto 2.jpg': ['Suguru Getou 2.jpg', 'Suguru Getou.jpg']
};

/** @param {string} url */
function imagemCarrega(url) {
    return new Promise(resolve => {
        const teste = new Image();
        teste.onload = () => resolve(true);
        teste.onerror = () => resolve(false);
        teste.src = url;
    });
}

/**
 * @param {HTMLImageElement} img
 * @param {string[]} candidatas
 */
async function usarPrimeiraImagemQueExistir(img, candidatas) {
    for (const url of candidatas) {
        if (await imagemCarrega(url)) {
            if (img.getAttribute('src') !== url) img.src = url;
            return;
        }
    }
}

document.querySelectorAll('img').forEach(img => {
    const original = img.getAttribute('src');
    const alternativas = imagensAlternativas[original];
    if (alternativas) usarPrimeiraImagemQueExistir(img, [original, ...alternativas]);
});

// 1. GESTÃO DE TEMA (Pacto de Vinculação com LocalStorage)
const themeToggleBtn = document.getElementById('theme-toggle');
const body = document.body;

// Verifica se o usuário já tem um pacto (preferência) salvo
const savedTheme = SAFE_STORAGE.getItem('theme');
if (savedTheme === 'dark' || savedTheme === 'light') {
    body.setAttribute('data-theme', savedTheme);
}
updateThemeIcon(body.getAttribute('data-theme') || 'dark');

if (themeToggleBtn) themeToggleBtn.addEventListener('click', () => {
    // Alterna a energia do domínio entre Escuro (Sukuna) e Claro (Gojo)
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    body.setAttribute('data-theme', newTheme);
    SAFE_STORAGE.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

/** @param {string} theme */
function updateThemeIcon(theme) {
    // 🌙 para Sukuna (Sombrio) | ☀️ para Gojo (Vazio Infinito/Claro)
    if (themeToggleBtn) {
        themeToggleBtn.textContent = theme === 'dark' ? '🌙' : '☀️';
        themeToggleBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
}

// =========================================================================
// HEADER AUTO HIDE/SHOW (Técnica de Scroll Direcional)
// =========================================================================
const header = document.getElementById('header');
let lastScrollTop = 0;

window.addEventListener('scroll', () => {
    // Nas páginas de galeria o menu de cima não existe
    if (!header) return;

    // Pega a posição atual do scroll
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

    // Verifica se o menu mobile está aberto (Cortina/Veil). 
    // Se estiver aberto, não esconde o header para não bugar a navegação.
    const navMenu = document.querySelector('.nav-menu');
    if (navMenu && navMenu.classList.contains('active')) {
        return; 
    }

    // Lógica de esconder/mostrar
    if (scrollTop > lastScrollTop && scrollTop > 80) {
        // Rolou para baixo (passando de 80px) -> Oculta o header
        header.classList.add('header-hidden');
    } else {
        // Rolou para cima -> Revela o header
        header.classList.remove('header-hidden');
    }

    // Atualiza a última posição do scroll (o Math.max evita valores negativos no scroll elástico do iOS)
    lastScrollTop = Math.max(0, scrollTop);
});

// 2. CURSOR DE ENERGIA AMALDIÇOADA (Desabilitado em Touch Devices)
const cursorDot = document.querySelector('.cursor-dot');
const cursorTrail = document.querySelector('.cursor-trail');

// O cursor customizado só liga quando o aparelho tem mouse de verdade (ponteiro preciso + hover).
// (Antes usava "ontouchstart", que também desligava o cursor em notebooks com tela touch.)
const isTouchDevice = () => {
    if (window.matchMedia) {
        return !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    return (('ontouchstart' in window) || (navigator.maxTouchPoints > 0));
};

if (cursorDot && cursorTrail) {
    if (isTouchDevice()) {
        // Touch: esconde o cursor customizado (o cursor normal do sistema continua visível via CSS)
        cursorDot.style.display = 'none';
        cursorTrail.style.display = 'none';
    } else {
        // Avisa o CSS que o cursor customizado está ligado (aí ele esconde o cursor nativo)
        document.body.classList.add('custom-cursor-active');

        // Atualiza a posição do cursor baseado no movimento do mouse
        // (antes existiam DOIS listeners de mousemove fazendo o mesmo trabalho)
        window.addEventListener('mousemove', (e) => {
            const overAudio = Boolean(e.target.closest && e.target.closest('audio'));
            cursorDot.classList.toggle('cursor-hidden', overAudio);
            cursorTrail.classList.toggle('cursor-hidden', overAudio);

            const posX = e.clientX;
            const posY = e.clientY;

            // O ponto central segue instantaneamente
            cursorDot.style.left = `${posX}px`;
            cursorDot.style.top = `${posY}px`;

            // O rastro (trail) tem um leve delay controlado pelo CSS (transition)
            setTimeout(() => {
                cursorTrail.style.left = `${posX}px`;
                cursorTrail.style.top = `${posY}px`;
            }, 50);
        });

        // Aumenta o cursor ao passar sobre elementos clicáveis.
        // Delegação de eventos: funciona também para botões criados depois (?, ▲, ♪, modais...).
        const CLICAVEIS = 'a, button';
        document.addEventListener('mouseover', (e) => {
            if (!(e.target.closest && e.target.closest(CLICAVEIS))) return;
            cursorDot.style.transform = 'translate(-50%, -50%) scale(2)';
            cursorTrail.style.transform = 'translate(-50%, -50%) scale(1.5)';
            cursorTrail.style.backgroundColor = 'rgba(139, 0, 0, 0.1)';
        });
        document.addEventListener('mouseout', (e) => {
            const saiu = e.target.closest && e.target.closest(CLICAVEIS);
            if (!saiu || (e.relatedTarget && saiu.contains(e.relatedTarget))) return;
            cursorDot.style.transform = 'translate(-50%, -50%) scale(1)';
            cursorTrail.style.transform = 'translate(-50%, -50%) scale(1)';
            cursorTrail.style.backgroundColor = 'transparent';
        });
    }
}

// ===== DETECTA PASSAGEM EM IMAGENS DA GALERIA/PROJETOS =====
const viewables = (cursorDot && cursorTrail) ? document.querySelectorAll('.gallery-img') : [];
    
viewables.forEach((/** @type {Element} */ el) => {
    el.addEventListener('mouseenter', () => {
        // Remove o efeito de clique comum (se tiver) e adiciona o de visualização
        cursorTrail.style.transform = 'translate(-50%, -50%) scale(1)';
        cursorDot.classList.add('view-mode');
        cursorTrail.classList.add('view-mode');
    });
    
    el.addEventListener('mouseleave', () => {
        // Tira o modo de visualização quando o mouse sai da foto
        cursorDot.classList.remove('view-mode');
        cursorTrail.classList.remove('view-mode');
    });
});

// 3. EFEITO DE DIGITAÇÃO (Typing Effect para a Seção Hero)
const wordsToType = ["Desenhistas", "Programadores", "Feiticeiros de Grau Especial"];
let wordIndex = 0;
let charIndex = 0;
let isDeleting = false;
const typistElement = document.getElementById('typist');

function typeEffect() {
    if (!typistElement) return; // as páginas de galeria não têm o texto digitado
    const currentWord = wordsToType[wordIndex];
    
    if (isDeleting) {
        typistElement.textContent = currentWord.substring(0, charIndex - 1);
        charIndex--;
    } else {
        typistElement.textContent = currentWord.substring(0, charIndex + 1);
        charIndex++;
    }

    let typeSpeed = isDeleting ? 50 : 100;

    if (!isDeleting && charIndex === currentWord.length) {
        typeSpeed = 2000;
        isDeleting = true;
    } 
    else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % wordsToType.length;
        typeSpeed = 500;
    }

    setTimeout(typeEffect, typeSpeed);
}

document.addEventListener('DOMContentLoaded', typeEffect);

// 4. MENU MOBILE (Cortina / Veil Toggle)
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const navLinks = document.querySelectorAll('.nav-link');

/**
 * @param {boolean} [forceOpen]
 * @param {boolean} [restoreFocus]
 */
function toggleMenu(forceOpen, restoreFocus = true) {
    if (!hamburger || !navMenu) return;
    const shouldOpen = typeof forceOpen === 'boolean'
        ? forceOpen
        : !navMenu.classList.contains('active');

    hamburger.classList.toggle('active', shouldOpen);
    navMenu.classList.toggle('active', shouldOpen);
    hamburger.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    hamburger.setAttribute('aria-label', shouldOpen ? 'Fechar Menu' : 'Abrir Menu');

    if (shouldOpen) {
        document.body.style.overflow = 'hidden';
        const firstLink = navMenu.querySelector('a');
        if (restoreFocus && firstLink) firstLink.focus({ preventScroll: true });
    } else {
        document.body.style.overflow = '';
        if (restoreFocus) hamburger.focus({ preventScroll: true });
    }
}

if (hamburger) hamburger.addEventListener('click', toggleMenu);

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        if (navMenu.classList.contains('active')) {
            toggleMenu(false);
        }
    });
});

// 5. OBSERVAÇÃO DE INTERSEÇÃO (Revelação de Domínio On-Scroll)
const fadeElements = document.querySelectorAll('.section-hidden');
const progressBars = document.querySelectorAll('.progress-bar');

const observerOptions = {
    root: null,
    threshold: 0.1, // 0.2 podia nunca disparar em seções altas (celular deitado) e a seção ficava invisível
    rootMargin: "0px 0px -50px 0px"
};

if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('section-show');
            if (entry.target.id === 'habilidades') {
                progressBars.forEach(bar => {
                    const targetWidth = bar.getAttribute('data-width');
                    if (targetWidth) bar.style.width = targetWidth;
                });
            }
            observer.unobserve(entry.target);
        });
    }, observerOptions);
    fadeElements.forEach(el => sectionObserver.observe(el));
} else {
    // Navegadores sem IntersectionObserver não podem deixar as seções invisíveis.
    fadeElements.forEach(el => el.classList.add('section-show'));
    progressBars.forEach(bar => {
        const targetWidth = bar.getAttribute('data-width');
        if (targetWidth) bar.style.width = targetWidth;
    });
}

// 6. DESTAQUE NO MENU ATIVO DURANTE SCROLL
// Só considera as seções que têm link no menu (assim a seção do QR Code não "apaga" o destaque)
// e compara o #id de forma exata. Antes, quando nenhuma seção era encontrada, o "includes('')"
// marcava TODOS os links como ativos ao mesmo tempo.
const sections = document.querySelectorAll('section[id]');

window.addEventListener('scroll', () => {
    if (!navLinks.length) return;

    const comLink = Array.from(sections).filter(section =>
        Array.from(navLinks).some(link => link.getAttribute('href') === `#${section.id}`)
    );
    if (!comLink.length) return;

    let current = comLink[0].id;
    comLink.forEach(section => {
        if (window.scrollY >= (section.offsetTop - section.clientHeight / 3)) {
            current = section.id;
        }
    });

    navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
});

// =========================================================================
// EFEITOS DE DOMÍNIO (Sukuna Slashes e Gojo Particles)
// =========================================================================

// --- AJUSTE DOS CORTES DA EXPANSÃO DE DOMÍNIO DO SUKUNA ---
// 1.0 = original | 1.5 = 50% a mais | 2.0 = o dobro
const MULT_QUANTIDADE_CORTES = 1.5; // quantidade de cortes gerados a cada rajada
const MULT_VELOCIDADE_CORTES = 1.5; // velocidade da animação de cada corte

// Função 1: Cortes Reais do Sukuna (Lâminas de Energia Amaldiçoada)
window.createSlash = function() {
    const slash = document.createElement('div');
    slash.className = 'sukuna-slash-blade';

    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    const angle = Math.random() * 360;

    slash.style.left = `${x}px`;
    slash.style.top = `${y}px`;
    slash.style.setProperty('--angle', `${angle}deg`);

    if (isSukunaEnraged) {
        // Cortes intensos e longos durante a Expansão de Domínio
        const length = Math.random() * 250 + 180; // 180px a 430px
        const thickness = Math.random() * 3 + 2;  // 2px a 5px
        const duration = (Math.random() * 180 + 150) / MULT_VELOCIDADE_CORTES; // mais rápido = duração menor

        slash.style.width = `${length}px`;
        slash.style.height = `${thickness}px`;
        slash.style.background = 'linear-gradient(90deg, transparent, #ff0000 30%, #ffffff 50%, #ff0000 70%, transparent)';
        slash.style.boxShadow = '0 0 12px #ff0000, 0 0 25px #8b0000';
        slash.style.animationDuration = `${duration}ms`;

        document.body.appendChild(slash);
        setTimeout(() => slash.remove(), duration);
    }
    // Fora da Expansão de Domínio não há mais cortes brancos no fundo:
    // no tema escuro normal quem aparece são os "X" brancos (createBackgroundX).
};

// Função 1.5: "X" brancos que aparecem e somem no fundo (Tema Escuro)
function createBackgroundX() {
    const x = document.createElement('div');
    x.className = 'bg-x-mark';

    const isMobile = window.innerWidth <= 768;

    // Tamanho aleatório: 16px a 34px no PC | 12px a 28px no celular
    const size = Math.random() * 18 + (isMobile ? 12 : 16);
    x.style.width = `${size}px`;
    x.style.height = `${size}px`;

    // Posição aleatória na tela
    x.style.left = `${Math.random() * window.innerWidth}px`;
    x.style.top = `${Math.random() * window.innerHeight}px`;

    // Leve inclinação (-12° a +12°) e brilho máximo (35% a 65%) diferentes para cada X
    x.style.setProperty('--tilt', `${((Math.random() - 0.5) * 24).toFixed(1)}deg`);
    x.style.setProperty('--x-opacity', (Math.random() * 0.3 + 0.35).toFixed(2));

    // Duração total de aparecer + sumir: 2.2s a 4s
    const duration = Math.random() * 1800 + 2200;
    x.style.animationDuration = `${duration}ms`;

    document.body.appendChild(x);
    setTimeout(() => x.remove(), duration);
}

// Função 2: Vazio Infinito do Gojo (Tema Claro)
function createGojoParticle() {
    const particle = document.createElement('div');
    particle.className = 'gojo-particle';

    // Tamanho aleatório (entre 10px e 30px)
    const size = Math.random() * 20 + 10;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;

    // Posição aleatória na tela
    particle.style.left = Math.random() * window.innerWidth + 'px';
    particle.style.top = Math.random() * window.innerHeight + 'px';

    // Cores das Técnicas: Azul, Vermelho e Roxo
    const colors = [
        '#00bfff', // Azul (Lapse)
        '#ff003c', // Vermelho (Reversal)
        '#8a2be2'  // Roxo (Hollow)
    ];
    const color = colors[Math.floor(Math.random() * colors.length)];
    particle.style.background = color;
    
    // Brilho da partícula
    particle.style.boxShadow = `0 0 ${size}px ${color}, 0 0 ${size * 2}px ${color}`;

    // Direção aleatória de movimento gerada dinamicamente
    const tx = (Math.random() - 0.5) * 200; // Movimento no eixo X (-100 a 100)
    const ty = (Math.random() - 0.5) * 200 - 100; // Movimento no eixo Y (tendência a subir)
    particle.style.setProperty('--tx', `${tx}px`);
    particle.style.setProperty('--ty', `${ty}px`);

    // Duração (flutua entre 2 e 5 segundos)
    const duration = Math.random() * 3000 + 2000;
    particle.style.animationDuration = `${duration}ms`;

    document.body.appendChild(particle);

    setTimeout(() => {
        particle.remove();
    }, duration);
}

// Controlador Principal de Efeitos
function initBackgroundEffects() {
    setInterval(() => {
        // ECONOMIA DE BATERIA: Não gera partículas se a aba estiver minimizada ou em segundo plano
        if (document.hidden) return;

        const currentTheme = document.body.getAttribute('data-theme');
        const isMobile = window.innerWidth <= 768;

        if (currentTheme === 'dark') {
            if (isSukunaEnraged) return;
            // "X" brancos surgindo aos poucos (menos no celular, para poupar bateria)
            if (Math.random() < (isMobile ? 0.35 : 0.6)) {
                createBackgroundX();
            }
        } else {
            if (Math.random() > 0.75) {
                const amount = isMobile ? 1 : 1;
                for (let i = 0; i < amount; i++) {
                    createGojoParticle();
                }
            }
        }
    }, 250);
}

// Inicialização dos Efeitos
document.addEventListener('DOMContentLoaded', initBackgroundEffects);

// =========================================================================
// RESIZE LISTENER PARA AJUSTES EM TEMPO REAL
// =========================================================================
window.addEventListener('resize', () => {
    // Ao crescer a janela para o layout de computador, fecha o menu mobile e destrava a rolagem
    // (antes a condição era a inversa e o menu podia ficar "preso" com a página sem rolar).
    if (window.innerWidth > 768 && navMenu && navMenu.classList.contains('active')) {
        toggleMenu(false, false);
    }
});

// =========================================================================
// TECLA ESC (fecha o que estiver aberto; nas galerias, volta para a página inicial)
// =========================================================================

// As páginas de galeria são reconhecidas pelo conteúdo (e não pelo nome do arquivo), para
// continuar funcionando em hospedagens que escondem o ".html" da URL.
function isGalleryPage() {
    return Boolean(document.querySelector('.character-presentation, .gallery-header'));
}

// ESC fecha, nesta ordem: janela secreta, caixa de recompensa e menu mobile.
// Só quando não há nada aberto é que ele volta para a página inicial (nas galerias).
// (O visualizador de imagens trata o próprio ESC e bloqueia este enquanto está aberto.)
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    if (secretModal.classList.contains('active')) {
        closeSecretModal();
        return;
    }

    const rewardModal = document.querySelector('.reward-modal.active');
    if (rewardModal) {
        closeRewardModal(rewardModal);
        return;
    }

    if (navMenu && navMenu.classList.contains('active')) {
        toggleMenu();
        return;
    }

    if (isGalleryPage()) {
        window.location.href = 'index.html#projetos';
    }
});

// OBS.: removido o "histórico falso" (history.pushState + popstate). Ele impedia o visitante de
// sair do site com o botão voltar (a página inicial recriava a entrada a cada clique em "voltar").
// Agora o botão voltar do navegador/celular funciona normalmente; nas galerias também existe o
// botão flutuante "←" para voltar às artes.

// =========================================================================
// MÚSICA DE BACKGROUND (Compatível com Desktop e Mobile)
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const bgMusic = document.getElementById('bg-music');
    const musicToggle = document.getElementById('music-toggle');

    if (!bgMusic) return;

    // 1. CONFIGURE AQUI OS NOMES DOS SEUS ARQUIVOS DE ÁUDIO (.mp3)
    const MUSICA_HOME = 'King Gnu - SPECIALZ.mp3';       // Música para o index.html
    const MUSICA_GALERIA = 'Where Our Blue Is Tatsuya Kitani.mp3';  // Música para Gojo e Geto

    // Identifica se está na página inicial ou nas galerias
    const isGaleria = isGalleryPage();

    const musicaEscolhida = isGaleria ? MUSICA_GALERIA : MUSICA_HOME;
    const chaveTempo = isGaleria ? 'music-time-galeria' : 'music-time-home';

    // Limpa tags <source> antigas (se existirem) e carrega o novo áudio
    bgMusic.innerHTML = '';
    bgMusic.src = encodeURI(musicaEscolhida);
    bgMusic.preload = 'auto';
    bgMusic.volume = VOLUME_MUSICA_NORMAL;
    bgMusic.load();

    // 2. Restaura o tempo salvo APENAS quando o celular carregar o áudio
    let tempoRestaurado = false;
    function restaurarTempo() {
        if (tempoRestaurado) return;
        const savedTime = SAFE_STORAGE.getItem(chaveTempo);
        if (savedTime) {
            const time = parseFloat(savedTime);
            if (!isNaN(time) && time > 0) {
                try {
                    bgMusic.currentTime = time;
                } catch (e) {}
            }
        }
        tempoRestaurado = true;
    }

    bgMusic.addEventListener('loadedmetadata', restaurarTempo);

    // 3. Salva continuamente o progresso da música atual
    bgMusic.addEventListener('timeupdate', () => {
        if (!bgMusic.paused && bgMusic.currentTime > 0) {
            SAFE_STORAGE.setItem(chaveTempo, bgMusic.currentTime);
        }
    });

    let musicEnabled = SAFE_STORAGE.getItem('music-playing') !== 'false';

    function removerOuvintes() {
        document.removeEventListener('click', initMusic);
        document.removeEventListener('touchend', initMusic);
        document.removeEventListener('keydown', initMusic);
    }

    async function playMusic() {
        const voiceIsPlaying = Array.from(document.querySelectorAll('audio:not(#bg-music)'))
            .some(player => !player.paused);
        if (voiceIsPlaying) {
            musicEnabled = true;
            SAFE_STORAGE.setItem('music-playing', 'true');
            if (musicToggle) {
                musicToggle.classList.add('active');
                musicToggle.setAttribute('aria-pressed', 'true');
            }
            removerOuvintes();
            return;
        }

        try {
            if (bgMusic.readyState >= 1) {
                restaurarTempo();
            }
            await bgMusic.play();
            musicEnabled = true;
            SAFE_STORAGE.setItem('music-playing', 'true');
            if (musicToggle) {
                musicToggle.classList.add('active');
                musicToggle.setAttribute('aria-pressed', 'true');
            }
            // Só remove os eventos depois que o áudio realmente começar a tocar
            removerOuvintes();
        } catch (err) {
            if (musicToggle) {
                musicToggle.classList.remove('active');
                musicToggle.setAttribute('aria-pressed', 'false');
            }
        }
    }

    function pauseMusic() {
        bgMusic.pause();
        musicEnabled = false;
        SAFE_STORAGE.setItem('music-playing', 'false');
        if (musicToggle) {
            musicToggle.classList.remove('active');
            musicToggle.setAttribute('aria-pressed', 'false');
        }
        removerOuvintes();
    }

    function initMusic() {
        if (musicEnabled) {
            playMusic();
        }
    }

    // Tenta iniciar ao carregar (funciona no PC e se o celular já tiver permissão)
    if (musicEnabled) {
        playMusic();
    } else if (musicToggle) {
        musicToggle.classList.remove('active');
        musicToggle.setAttribute('aria-pressed', 'false');
    }

    // No mobile, 'touchend' e 'click' são aceitos como toque válido para liberar áudio
    document.addEventListener('click', initMusic);
    document.addEventListener('touchend', initMusic);
    document.addEventListener('keydown', initMusic);

    // Botão flutuante de Tocar/Pausar
    if (musicToggle) {
        // O toque/tecla no próprio botão não pode ser tratado também como "primeiro toque na página"
        // (initMusic), senão ele ligava a música e o 'click' logo em seguida desligava.
        musicToggle.addEventListener('touchend', (e) => e.stopPropagation());
        musicToggle.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        });
        musicToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (bgMusic.paused) {
                playMusic();
            } else {
                pauseMusic();
            }
        });
    }
});

// =========================================================================
// EASTER EGG: CÓDIGOS SECRETOS E EXPANSÕES DE DOMÍNIO
// =========================================================================

// INJEÇÃO DE CSS: Estilos Cinematográficos (Sukuna + Gojo)
const styleFix = document.createElement('style');
styleFix.innerHTML = `
/* SUKUNA CORTES REAIS (LÂMINAS) */
    .sukuna-slash-blade {
        position: fixed;
        z-index: 99999 !important;
        pointer-events: none;
        border-radius: 50%;
        transform-origin: center;
        animation: bladeCut ease-out forwards;
    }

    @keyframes bladeCut {
        0% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--angle)) scaleX(0.1);
        }
        30% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(var(--angle)) scaleX(1.1);
        }
        100% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--angle)) scaleX(0.8);
        }
    }

    /* GOJO VAZIO ROXO - ENERGIA CINEMÁTICA */
    .hollow-orb {
        position: fixed;
        top: 50%;
        border-radius: 50%;
        z-index: 100000;
        pointer-events: none;
        mix-blend-mode: normal;
    }
    
    /* Esferas de convergência com rastro de energia */
    .orb-blue {
        left: -200px;
        transform: translateY(-50%);
        width: 150px; height: 150px;
        background: radial-gradient(circle, #ffffff 10%, #00bfff 40%, #0033aa 75%, transparent 100%);
        box-shadow: 0 0 40px #00bfff, 0 0 100px #0033aa, 0 0 200px #001155, inset 0 0 40px #ffffff;
        animation: moveRight 1.5s cubic-bezier(0.5, 0, 0.1, 1) forwards;
    }
    
    .orb-red {
        right: -200px;
        transform: translateY(-50%);
        width: 150px; height: 150px;
        background: radial-gradient(circle, #ffffff 10%, #ff003c 40%, #aa0000 75%, transparent 100%);
        box-shadow: 0 0 40px #ff003c, 0 0 100px #aa0000, 0 0 200px #550000, inset 0 0 40px #ffffff;
        animation: moveLeft 1.5s cubic-bezier(0.5, 0, 0.1, 1) forwards;
    }

    /* Núcleo do Vazio Roxo (Buraco Negro que se expande) */
    .orb-purple {
        left: 50%; top: 50%;
        width: 50px; height: 50px;
        background: radial-gradient(circle, #ffffff 0%, #d800ff 30%, #4b0082 60%, #1a0033 100%);
        box-shadow: 0 0 80px #d800ff, 0 0 150px #4b0082, 0 0 300px #1a0033, inset 0 0 30px #ffffff;
        animation: hollowPurpleExplosion 2s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
    }

    /* Anéis de Choque (Shockwaves) */
    .purple-shockwave {
        position: fixed;
        left: 50%; top: 50%;
        width: 10px; height: 10px;
        border-radius: 50%;
        border: 15px solid rgba(216, 0, 255, 0.9);
        transform: translate(-50%, -50%);
        z-index: 99998;
        pointer-events: none;
        animation: expandShockwave 1s cubic-bezier(0.1, 0.8, 0.2, 1) forwards;
    }

    /* Partículas de Relâmpago / Detritos */
    .purple-particle {
        position: fixed;
        left: 50%; top: 50%;
        width: 8px; height: 8px;
        background: #fff;
        border-radius: 50%;
        box-shadow: 0 0 15px #d800ff, 0 0 30px #8a2be2;
        z-index: 99999;
        pointer-events: none;
        animation: shootParticle 1.2s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
    }

    /* Clarão ofuscante da explosão */
    .purple-flash {
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: #ffffff;
        z-index: 99997;
        opacity: 0;
        pointer-events: none;
        animation: flashScreen 2s ease-out forwards;
    }

    /* Tremor de Câmera Absoluto (aplicado no main/header para não deslocar a explosão) */
body.gojo-domain-active main,
body.gojo-domain-active header {
    animation: gojoTremor 0.08s infinite alternate;
    filter: contrast(125%) saturate(130%);
}

    /* Keyframes */
    @keyframes moveRight {
        0% { left: -10%; transform: translate(-50%, -50%) scale(0.2) rotate(0deg); }
        100% { left: 50%; transform: translate(-50%, -50%) scale(1) rotate(360deg); opacity: 0.8; }
    }
    @keyframes moveLeft {
        0% { right: -10%; transform: translate(50%, -50%) scale(0.2) rotate(0deg); }
        100% { right: 50%; transform: translate(50%, -50%) scale(1) rotate(-360deg); opacity: 0.8; }
    }
    @keyframes hollowPurpleExplosion {
        0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
        10% { transform: translate(-50%, -50%) scale(5); opacity: 1; box-shadow: 0 0 300px #d800ff; filter: hue-rotate(90deg); } /* Contração/Singularidade */
        30% { transform: translate(-50%, -50%) scale(3); opacity: 1; background: #000; } /* Instante sombrio antes de explodir */
        100% { transform: translate(-50%, -50%) scale(150); opacity: 0; } /* Expansão Devastadora */
    }
    @keyframes expandShockwave {
        0% { transform: translate(-50%, -50%) scale(1); opacity: 1; border-width: 60px; }
        100% { transform: translate(-50%, -50%) scale(150); opacity: 0; border-width: 0px; }
    }
    @keyframes shootParticle {
        0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0); opacity: 0; }
    }
    @keyframes flashScreen {
        0% { opacity: 0; background: #fff; }
        10% { opacity: 1; background: #fff; }
        30% { opacity: 1; background: #8a2be2; mix-blend-mode: hard-light; }
        100% { opacity: 0; background: transparent; }
    }
    @keyframes gojoTremor {
        0% { transform: translate(5px, 5px) rotate(1deg); }
        100% { transform: translate(-5px, -5px) rotate(-1deg); }
    }
`;
document.head.appendChild(styleFix);

let isSukunaEnraged = false;
let isGojoEnraged = false;
let isGetoEnraged = false;

// Volumes da música de fundo (único lugar onde esses valores são definidos)
const VOLUME_MUSICA_NORMAL = 0.50;   // volume normal da música
const VOLUME_MUSICA_ABAFADA = 0.002; // volume enquanto uma animação de código está rodando

function abafarMusicaDeFundo() {
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic) bgMusic.volume = VOLUME_MUSICA_ABAFADA;
}

function restaurarMusicaDeFundo() {
    // Se outra animação ainda estiver rodando, ela restaura o volume quando terminar
    if (isSukunaEnraged || isGojoEnraged || isGetoEnraged) return;
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic) bgMusic.volume = VOLUME_MUSICA_NORMAL;
}
let originalGreeting = "";
let originalName = "";
let rageInterval = null;

// =========================================================================
// EASTER EGG UI (Botão Secreto e Janela de Código)
// =========================================================================

const secretBtn = document.createElement('button');
secretBtn.className = 'secret-btn';
secretBtn.textContent = '?';
secretBtn.title = 'Descobrir Segredo...';
secretBtn.setAttribute('aria-label', 'Descobrir Segredo');
document.body.appendChild(secretBtn);

const secretModal = document.createElement('div');
secretModal.className = 'secret-modal';
secretModal.setAttribute('role', 'dialog');
secretModal.setAttribute('aria-modal', 'true');
secretModal.setAttribute('aria-label', 'Palavra de Poder');
secretModal.innerHTML = `
    <div class="secret-content">
        <button class="secret-close" aria-label="Fechar">✕</button>
        <h3>Palavra de Poder</h3>
        <input type="password" class="secret-input" placeholder="Digite o Pacto..." aria-label="Palavra de Poder" autocomplete="off">
        <div class="secret-error">Pacto Inválido. A energia dissipou.</div>
        <button class="btn btn-primary secret-submit">Invocar</button>
        
        <!-- NOVO BOTÃO DE RESETAR OS DEDOS -->
        <button id="btn-reset-fingers" class="btn btn-outline" style="margin-top: 15px; width: 100%; border-color: #8b0000; color: #ff3333; padding: 10px; font-size: 0.9rem;">
            ⟳ Resetar Dedos do Sukuna
        </button>
    </div>
`;
document.body.appendChild(secretModal);

const inputField = secretModal.querySelector('.secret-input');
const submitBtn = secretModal.querySelector('.secret-submit');
const closeModBtn = secretModal.querySelector('.secret-close');
const errorMsg = secretModal.querySelector('.secret-error');
const resetFingersBtn = secretModal.querySelector('#btn-reset-fingers');

// ISSO FAZ O BOTÃO "?" ABRIR A ABA (CORRIGIDO)
secretBtn.addEventListener('click', () => {
    secretModal.classList.add('active');
    inputField.value = ''; 
    errorMsg.style.display = 'none'; 
    inputField.focus(); 
    
    // Força o botão a aparecer sempre que abrir a caixinha
    verificarBotaoArteSecreta();
});

// Atalho de teclado: a tecla "?" também abre a janela secreta
document.addEventListener('keydown', (e) => {
    // Ignora se o usuário já estiver digitando em algum campo de texto
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === '?') {
        e.preventDefault(); // Evita que o "?" seja digitado dentro da caixa de senha ao abrir
        secretBtn.click();
    }
});

// FECHAR A ABA DO PACTO
function closeSecretModal() {
    secretModal.classList.remove('active');
}
closeModBtn.addEventListener('click', closeSecretModal);
secretModal.addEventListener('click', (e) => {
    if(e.target === secretModal) closeSecretModal();
});

// LÓGICA DO BOTÃO DE RESETAR OS DEDOS
resetFingersBtn.addEventListener('click', () => {
    if (confirm("Tem certeza que deseja vomitar os dedos e espalhá-los pelo domínio novamente?")) {
        
        // 1. Limpa a memória e zera a matriz de dedos pegos
        SAFE_STORAGE.removeItem('sukunaFingers');
        collectedFingers = [];
        
        // 2. Apaga o botão "Ver Arte" se o usuário já tinha ele
        const btnArt = document.getElementById('btn-secret-art');
        if (btnArt) btnArt.remove();
        
        // 3. Remove possíveis dedos na tela para não duplicar
        document.querySelectorAll('.sukuna-finger').forEach(f => f.remove());
        
        // 4. Renasce os dedos nos locais de origem
        spawnFingers();
        
        alert("Pacto desfeito! Os 5 dedos retornaram aos seus locais de origem.");
        inputField.value = '';
        closeSecretModal();
    }
});

// =========================================================================
// EFEITOS SONOROS - PRÉ-CARREGAMENTO COM FALLBACK (CORRIGIDO)
// =========================================================================
const urlsEfeitos = {};
const efeitosIndisponiveis = new Set();
const efeitosEmCarga = {};

const sonsAlternativos = {
    'sukuna domain expansion sound effect.mp3': [
        'sukuna-domain.mp3',
        'sukuna-domain-expansion-sound-effect.mp3',
        'sukuna domain expansion sound effect.mp3'
    ],
    // O arquivo do furacão pode estar salvo com um destes dois nomes: o site usa o que existir.
    'hurricane.mp3': ['hurricane.mp3', 'hurricane sound effect.mp3']
};

/** @param {string} arquivo */
async function precarregarEfeito(arquivo) {
    if (efeitosEmCarga[arquivo] || urlsEfeitos[arquivo] || efeitosIndisponiveis.has(arquivo)) {
        return efeitosEmCarga[arquivo];
    }

    const candidatos = sonsAlternativos[arquivo] || [arquivo];

    efeitosEmCarga[arquivo] = (async () => {
        let houveErroDeRede = false;

        for (const nome of candidatos) {
            try {
                const resp = await fetch(encodeURI(nome));
                if (resp.ok) {
                    const blob = await resp.blob();
                    urlsEfeitos[arquivo] = URL.createObjectURL(blob);
                    return;
                }
            } catch (e) {
                // Erro de rede (ex.: site aberto direto do arquivo, sem servidor): não significa
                // que o áudio não existe. Mais abaixo, o som toca direto pelo endereço do arquivo.
                houveErroDeRede = true;
            }
        }

        if (houveErroDeRede) return;

        // Só marca como indisponível quando o servidor realmente respondeu "não encontrado"
        efeitosIndisponiveis.add(arquivo);
        console.warn(`Áudio não encontrado no servidor: ${arquivo}`);
    })();

    return efeitosEmCarga[arquivo];
}

function precarregarTodosEfeitos() {
    ['sukuna-slash.mp3', 'sukuna-slash2.mp3', 'gojo-purple.mp3', 'hurricane.mp3']
        .forEach(precarregarEfeito);
}

// A função acima existia, mas nunca era chamada. Agora carrega os sons depois que a página
// terminou de carregar (para não competir com as imagens), exceto no modo "economizar dados".
window.addEventListener('load', () => {
    const economizaDados = navigator.connection && navigator.connection.saveData;
    if (!economizaDados) precarregarTodosEfeitos();
});

/**
 * @param {string} arquivo
 * @param {number} volume
 */
function criarEfeito(arquivo, volume) {
    // Se já sabemos que o arquivo deu 404, retorna um objeto silencioso sem gerar erro no console
    if (efeitosIndisponiveis.has(arquivo)) {
        return {
            play: () => Promise.resolve(),
            pause: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            currentTime: 0,
            volume: volume,
            loop: false,
            muted: false
        };
    }

    const origem = urlsEfeitos[arquivo] || encodeURI(arquivo);
    const audio = new Audio(origem);
    audio.preload = 'auto';
    audio.volume = volume;
    return audio;
}

// =========================================================================
// ATIVAÇÃO SUKUNA (TEMA ESCURO) - VOLUMES SEPARADOS
// =========================================================================
let sukunaSessao = 0; // identifica cada execução: áudio/timer atrasado de uma execução antiga não mexe na nova

function activateMalevolentShrine() {
    if (isSukunaEnraged || isGojoEnraged || isGetoEnraged) return; 
    isSukunaEnraged = true;
    const sessao = ++sukunaSessao;
    const sessaoAtiva = () => isSukunaEnraged && sessao === sukunaSessao;

    // --- CONFIGURAÇÃO DE TEMPO ---
    const tempoCortes = 5000; // 5 segundos de massacre

    const greeting = document.querySelector('.greeting');
    const nameElement = document.querySelector('.name');
    
    if (greeting && !originalGreeting) originalGreeting = greeting.innerHTML;
    if (nameElement && !originalName) originalName = nameElement.innerHTML;

    document.body.setAttribute('data-theme', 'dark');
    SAFE_STORAGE.setItem('theme', 'dark');
    updateThemeIcon('dark');

    document.body.classList.add('sukuna-domain-active');

    if(greeting) greeting.textContent = "EXPANSÃO DE DOMÍNIO:";
    if(nameElement) nameElement.innerHTML = "Santuário <span>Malevolente</span>";

    // --- EFEITOS SONOROS (CONFIGURAÇÃO INDIVIDUAL) ---
    // Aqui você define o nome do arquivo e o volume exato (0.0 até 1.0) para cada um deles!
    const configuracaoSons = [
        { arquivo: 'sukuna-slash.mp3', volume: 0.50 },
        { arquivo: 'sukuna-slash2.mp3',volume: 0.50 },
    ];

    // Transforma a sua configuração acima em áudios reais
    const sukunaSounds = configuracaoSons.map(config => {
        const audio = criarEfeito(config.arquivo, config.volume); // volume específico de cada arquivo
        audio.loop = true;
        return audio;
    });

    // Quando o tempo configurado acabar:
    const finalizarSukuna = () => {
        if (!sessaoAtiva()) return; // já encerrado (ou é de uma execução antiga): não faz nada

        document.body.classList.remove('sukuna-domain-active');
        if (greeting) greeting.innerHTML = originalGreeting;
        if (nameElement) nameElement.innerHTML = originalName;
        
        clearInterval(rageInterval); 
        
        // Silencia e zera todos os áudios do efeito
        sukunaSounds.forEach(audio => {
            audio.pause();
            audio.currentTime = 0;
        });
        
        isSukunaEnraged = false;

        // Restaura a música de fundo ao volume original
        restaurarMusicaDeFundo();
    };

    // O tempo só começa a contar quando o áudio principal REALMENTE começa a tocar
    // (no celular ele demora a carregar e, antes, era cortado no meio).
    let fimAgendado = false;
    const agendarFim = () => {
        if (fimAgendado || !sessaoAtiva()) return;
        fimAgendado = true;
        setTimeout(finalizarSukuna, tempoCortes);
    };
    sukunaSounds[0].addEventListener('playing', agendarFim, { once: true });
    setTimeout(agendarFim, 6000); // reserva, caso o áudio nunca comece

    // Dá o play nos áudios AGORA, ainda dentro do clique/Enter da pessoa.
    // (Antes o play ficava dentro de setTimeout: o celular bloqueava ou atrasava o som,
    //  e os 3 efeitos saíam fora de sincronia.)
    // O atraso de 250ms entre um e outro é feito "destampando" o som (muted),
    // então os dois cortes já estão tocando, só entram com 250ms/500ms de diferença.
    sukunaSounds.forEach((audio, index) => {
        if (index > 0) audio.muted = true;

        const promessa = audio.play();
        if (promessa) {
            promessa.catch(e => {
                if (e && e.name === 'AbortError') return; // interrompido ao encerrar o efeito: normal
                console.log('Áudio bloqueado:', e);
                if (index === 0) agendarFim(); // áudio bloqueado: encerra só o visual
            });
        }

        if (index > 0) {
            setTimeout(() => { if (sessaoAtiva()) audio.muted = false; }, index * 250);
        }
    });
    
    // Reduz a música de fundo
    abafarMusicaDeFundo();

    // Inicia a "chuva" de cortes visuais
    const qtdCortes = Math.round((window.innerWidth <= 768 ? 6 : 8) * MULT_QUANTIDADE_CORTES); // 9 no celular, 12 no PC

    rageInterval = setInterval(() => {
        for (let i = 0; i < qtdCortes; i++) {
            window.createSlash();
        }
    }, 100);
}

// =========================================================================
// ATIVAÇÃO GOJO - VAZIO ROXO CINEMÁTICO (TEMA CLARO) - SINCRONIZADO
// =========================================================================
function activateHollowPurple() {
    if (isSukunaEnraged || isGojoEnraged || isGetoEnraged) return;
    isGojoEnraged = true;

    // --- CONFIGURAÇÃO DE TEMPO ---
    const tempoConvergencia = 2300; // Tempo que as esferas demoram para se chocar
    const tempoExplosao = 2300;     // Tempo da explosão até o fim do efeito
    const tempoFecharOlhos = 900;   // Inicia o fechamento 0.9s antes do fim

    const greeting = document.querySelector('.greeting');
    const nameElement = document.querySelector('.name');
    
    if (greeting && !originalGreeting) originalGreeting = greeting.innerHTML;
    if (nameElement && !originalName) originalName = nameElement.innerHTML;

    // Força tema Claro
    document.body.setAttribute('data-theme', 'light');
    SAFE_STORAGE.setItem('theme', 'light');
    updateThemeIcon('light');

    if (greeting) greeting.textContent = "TÉCNICA IMAGINÁRIA:";
    if (nameElement) nameElement.innerHTML = "Vazio <span>Roxo</span>";

    // --- EFEITO SONORO DO GOJO ---
    const gojoAudio = criarEfeito('gojo-purple.mp3', 1.0);
    window.efeitoGojoAtual = gojoAudio;
    gojoAudio.play().catch(e => console.log('Áudio bloqueado:', e));
    
    abafarMusicaDeFundo();

    // --- CRIA OS SEIS OLHOS DO GOJO ABRINDO ---
    const sixEyesOverlay = document.createElement('div');
    sixEyesOverlay.className = 'six-eyes-overlay';
    
    /** @param {string} idSuffix */
    const eyeSvg = (idSuffix) => `
        <svg class="six-eye" viewBox="0 0 200 100">
            <defs>
                <radialGradient id="gojoIris-${idSuffix}" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#ffffff" />
                    <stop offset="25%" stop-color="#a6f0ff" />
                    <stop offset="65%" stop-color="#00bfff" />
                    <stop offset="92%" stop-color="#0055cc" />
                    <stop offset="100%" stop-color="#001f4d" />
                </radialGradient>
                <clipPath id="eyeClip-${idSuffix}">
                    <path d="M 10,55 Q 100,5 190,55 Q 100,98 10,55 Z" />
                </clipPath>
            </defs>
            <path d="M 10,55 Q 100,5 190,55 Q 100,98 10,55 Z" fill="#e6f7ff" />
            <g clip-path="url(#eyeClip-${idSuffix})">
                <g class="six-eye-iris">
                    <circle cx="100" cy="52" r="34" fill="url(#gojoIris-${idSuffix})" />
                    <circle cx="100" cy="52" r="11" fill="#e0faff" opacity="0.9" />
                    <circle cx="88" cy="40" r="6" fill="#ffffff" />
                    <circle cx="114" cy="62" r="3" fill="#ffffff" opacity="0.85" />
                </g>
            </g>
            <path d="M 6,56 Q 100,0 194,56" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" />
            <path d="M 22,42 L 10,32 M 45,28 L 36,16 M 155,28 L 164,16 M 178,42 L 190,32" stroke="#ffffff" stroke-width="3" stroke-linecap="round" />
            <path d="M 18,58 Q 100,98 182,58" fill="none" stroke="#80dfff" stroke-width="2.5" stroke-linecap="round" />
        </svg>
    `;

    sixEyesOverlay.innerHTML = eyeSvg('left') + eyeSvg('right');
    document.body.appendChild(sixEyesOverlay);

    // 1. Cria as Esferas de Atração (Azul e Vermelho)
    const blueOrb = document.createElement('div');
    blueOrb.className = 'hollow-orb orb-blue';
    blueOrb.style.animationDuration = (tempoConvergencia / 1000) + 's'; 
    
    const redOrb = document.createElement('div');
    redOrb.className = 'hollow-orb orb-red';
    redOrb.style.animationDuration = (tempoConvergencia / 1000) + 's'; 

    document.body.appendChild(blueOrb);
    document.body.appendChild(redOrb);

    const elementsToRemove = [sixEyesOverlay, blueOrb, redOrb];

    // 2. Momento do Impacto (Explosão idêntica à do Geto)
    setTimeout(() => {
        // Remove as esferas azul e vermelha no instante da fusão
        blueOrb.remove();
        redOrb.remove();

        document.body.classList.add('gojo-domain-active');

        // Clarão roxo/escuro de fundo
        const flash = document.createElement('div');
        flash.className = 'geto-blast-flash';
        document.body.appendChild(flash);
        elementsToRemove.push(flash);

        // Núcleo da explosão roxa
        const blast = document.createElement('div');
        blast.className = 'geto-uzumaki-blast';
        document.body.appendChild(blast);
        elementsToRemove.push(blast);

        // 3 Ondas de Choque em sequência
        for (let s = 0; s < 3; s++) {
            setTimeout(() => {
                if (!isGojoEnraged) return;
                const shockwave = document.createElement('div');
                shockwave.className = 'geto-shockwave';
                document.body.appendChild(shockwave);
                elementsToRemove.push(shockwave);
            }, s * 160);
        }

        // Partículas Roxas e Negras estilhaçando pela tela
        const isMobile = window.innerWidth <= 768;
        const qtdParticulas = isMobile ? 40 : 70;
        const maxRaio = Math.max(window.innerWidth, window.innerHeight) * 0.65;

        for (let p = 0; p < qtdParticulas; p++) {
            const particle = document.createElement('div');
            particle.className = p % 3 === 0 
                ? 'geto-explosion-particle dark-cursed' 
                : 'geto-explosion-particle';

            const size = Math.random() * 14 + 7;
            particle.style.width = `${size}px`;
            particle.style.height = `${size}px`;

            const pAngle = Math.random() * Math.PI * 2;
            const pDistance = Math.random() * maxRaio + 120;
            const dx = Math.cos(pAngle) * pDistance;
            const dy = Math.sin(pAngle) * pDistance;

            const duration = (Math.random() * 0.5 + 0.85).toFixed(2) + 's';

            particle.style.setProperty('--dx', `${dx}px`);
            particle.style.setProperty('--dy', `${dy}px`);
            particle.style.setProperty('--dur', duration);

            document.body.appendChild(particle);
            elementsToRemove.push(particle);
        }

        // Fecha os Seis Olhos pouco antes da explosão acabar
        setTimeout(() => {
            sixEyesOverlay.classList.add('closing');
        }, Math.max(0, tempoExplosao - tempoFecharOlhos));

        // 3. Finaliza tudo e limpa a tela após a explosão
        setTimeout(() => {
            document.body.classList.remove('gojo-domain-active');
            
            elementsToRemove.forEach(el => el.remove());

            if (greeting) greeting.innerHTML = originalGreeting;
            if (nameElement) nameElement.innerHTML = originalName;

            isGojoEnraged = false;

            restaurarMusicaDeFundo();

        }, tempoExplosao);

    }, tempoConvergencia - 100); 
}

// =========================================================================
// ATIVAÇÃO GETO - TÉCNICA MÁXIMA: UZUMAKI (REUTILIZÁVEL SEM F5)
// =========================================================================
let getoSessao = 0;

function activateGetoUzumaki() {
    if (isSukunaEnraged || isGojoEnraged || isGetoEnraged) return;
    isGetoEnraged = true;

    const sessao = ++getoSessao;
    const sessaoAtiva = () => isGetoEnraged && sessao === getoSessao;

    const greeting = document.querySelector('.greeting');
    const nameElement = document.querySelector('.name');

    if (greeting && !originalGreeting) originalGreeting = greeting.innerHTML;
    if (nameElement && !originalName) originalName = nameElement.innerHTML;

    if (greeting) greeting.textContent = "TÉCNICA MÁXIMA:";
    if (nameElement) nameElement.innerHTML = "Uzumaki <span>Espiral</span>";

    // --- 1. ÁUDIO DO FURACÃO ---
    const hurricaneAudio = criarEfeito('hurricane.mp3', 1.0);
    hurricaneAudio.play().catch(e => console.log('Áudio bloqueado:', e));

    // --- 2. ÁUDIO DA EXPLOSÃO (DESTRAVADO MUDO NO CLIQUE) ---
    const gojoAudio = criarEfeito('gojo-purple.mp3', 1.0);
    gojoAudio.muted = true;
    gojoAudio.play().catch(e => console.log('Áudio bloqueado:', e));
    window.efeitoGojoAtual = gojoAudio;

    abafarMusicaDeFundo();

    const createdElements = [];
    let finalizado = false;

    // Função única de encerramento (garante que sempre destrave)
    const finalizarGeto = () => {
        if (finalizado || sessao !== getoSessao) return;
        finalizado = true;

        try {
            document.body.classList.remove('geto-domain-active');
            createdElements.forEach(el => el.remove());

            hurricaneAudio.pause();
            hurricaneAudio.currentTime = 0;

            gojoAudio.pause();
            gojoAudio.currentTime = 0;

            if (greeting) greeting.innerHTML = originalGreeting;
            if (nameElement) nameElement.innerHTML = originalName;
        } finally {
            isGetoEnraged = false;
            restaurarMusicaDeFundo(); // depois de liberar a flag, para o volume voltar ao normal
        }
    };

    // Garantia extra: destrava após 4.6s mesmo se algum timer falhar
    setTimeout(finalizarGeto, 4600);

    // --- FASE 1: FUSÃO DE ESPÍRITOS AMALDIÇOADOS ---
    const totalSpirits = 22;
    for (let i = 0; i < totalSpirits; i++) {
        const spirit = document.createElement('div');
        const isHighGrade = i % 5 === 0;
        spirit.className = isHighGrade ? 'geto-spirit high-grade' : 'geto-spirit';

        const angle = (Math.PI * 2 * i) / totalSpirits;
        const radius = Math.max(window.innerWidth, window.innerHeight) * 0.65;
        const startX = window.innerWidth / 2 + Math.cos(angle) * radius;
        const startY = window.innerHeight / 2 + Math.sin(angle) * radius;

        spirit.style.left = `${startX}px`;
        spirit.style.top = `${startY}px`;
        spirit.style.animationDelay = `${(i % 4) * 0.08}s`;

        document.body.appendChild(spirit);
        createdElements.push(spirit);
    }

    // --- FASE 2: REDEMOINHO + EXTRAÇÃO DE TÉCNICA INATA ---
    setTimeout(() => {
        if (!sessaoAtiva()) return;

        const vortex = document.createElement('div');
        vortex.className = 'geto-uzumaki-vortex';
        document.body.appendChild(vortex);
        createdElements.push(vortex);

        const extractedLabels = [
            "Técnica Inata Extraída",
            "Semi-Classe 1+",
            "Grau Especial",
            "Energia Condensada"
        ];

        extractedLabels.forEach((label, idx) => {
            setTimeout(() => {
                if (!sessaoAtiva()) return;

                const seal = document.createElement('div');
                seal.className = 'geto-extracted-seal';
                seal.textContent = `✦ ${label}`;

                const extractAngle = (Math.PI / 2) * idx + Math.PI / 4;
                const dist = window.innerWidth <= 768 ? 130 : 240;
                seal.style.setProperty('--tx', `${Math.cos(extractAngle) * dist}px`);
                seal.style.setProperty('--ty', `${Math.sin(extractAngle) * dist}px`);

                document.body.appendChild(seal);
                createdElements.push(seal);
            }, 350 + idx * 180);
        });

        // --- FASE 3: DISPARO SUPERCONDENSADO + EXPLOSÃO ADIANTADA EM 2S ---
        setTimeout(() => {
            if (!sessaoAtiva()) return;

            hurricaneAudio.pause();
            hurricaneAudio.currentTime = 0;

            // Adianta o áudio de forma segura sem quebrar a animação
            try {
                gojoAudio.currentTime = 2.0;
            } catch (e) {
                gojoAudio.addEventListener('loadedmetadata', () => {
                    try { gojoAudio.currentTime = 2.0; } catch (err) {}
                }, { once: true });
            }
            gojoAudio.muted = false;

            document.body.classList.add('geto-domain-active');

            const flash = document.createElement('div');
            flash.className = 'geto-blast-flash';
            document.body.appendChild(flash);
            createdElements.push(flash);

            const blast = document.createElement('div');
            blast.className = 'geto-uzumaki-blast';
            document.body.appendChild(blast);
            createdElements.push(blast);

            // 3 Ondas de Choque em sequência
            for (let s = 0; s < 3; s++) {
                setTimeout(() => {
                    if (!sessaoAtiva()) return;
                    const shockwave = document.createElement('div');
                    shockwave.className = 'geto-shockwave';
                    document.body.appendChild(shockwave);
                    createdElements.push(shockwave);
                }, s * 160);
            }

            // Partículas Roxas e Negras estilhaçando pela tela
            const isMobile = window.innerWidth <= 768;
            const qtdParticulas = isMobile ? 40 : 70;
            const maxRaio = Math.max(window.innerWidth, window.innerHeight) * 0.65;

            for (let p = 0; p < qtdParticulas; p++) {
                const particle = document.createElement('div');
                particle.className = p % 3 === 0 
                    ? 'geto-explosion-particle dark-cursed' 
                    : 'geto-explosion-particle';

                const size = Math.random() * 14 + 7;
                particle.style.width = `${size}px`;
                particle.style.height = `${size}px`;

                const pAngle = Math.random() * Math.PI * 2;
                const pDistance = Math.random() * maxRaio + 120;
                const dx = Math.cos(pAngle) * pDistance;
                const dy = Math.sin(pAngle) * pDistance;

                const duration = (Math.random() * 0.5 + 0.85).toFixed(2) + 's';

                particle.style.setProperty('--dx', `${dx}px`);
                particle.style.setProperty('--dy', `${dy}px`);
                particle.style.setProperty('--dur', duration);

                document.body.appendChild(particle);
                createdElements.push(particle);
            }

            // Encerra e libera para novas ativações
            setTimeout(finalizarGeto, 1500);

        }, 1750);

    }, 1100);
}

// =========================================================================
// VERIFICAÇÃO DO CÓDIGO (Substitua a sua checkSecretCode por esta)
// =========================================================================
function checkSecretCode() {
    const val = inputField.value.trim().toLowerCase();

    if (val === 'sukuna') {
        closeSecretModal();
        activateMalevolentShrine();
    } 
    else if (val === 'gojo') {
        closeSecretModal();
        activateHollowPurple();
    } 
    else if (val === 'geto' || val === 'uzumaki') {
        closeSecretModal();
        activateGetoUzumaki();
    } 
    else {
        errorMsg.style.display = 'block';
        inputField.value = '';
        inputField.focus();
    }
}

submitBtn.addEventListener('click', checkSecretCode);
inputField.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkSecretCode();
});

// =========================================================================
// CAÇA AOS DEDOS DO SUKUNA (EASTER EGG INTERATIVO)
// =========================================================================
const totalFingers = 5;
// Lê os dedos salvos com segurança: se o dado estiver corrompido (ou tiver repetidos), o script
// não quebra mais (antes um JSON inválido derrubava tudo daqui para baixo).
function lerDedosSalvos() {
    try {
        const dados = JSON.parse(SAFE_STORAGE.getItem('sukunaFingers'));
        if (!Array.isArray(dados)) return [];
        return Array.from(new Set(dados.filter(id => typeof id === 'string')));
    } catch (e) {
        return [];
    }
}
let collectedFingers = lerDedosSalvos();

// Define os locais onde os dedos vão aparecer (espalhados pelas páginas)
const fingerLocations = [
    // 1. VISÍVEL (Todas as páginas): Flutuando de forma óbvia no meio do rodapé (Footer).
    { id: 'f_footer', selector: 'footer', style: 'top: -30px; left: 50%; transform: translateX(-50%) rotate(15deg); z-index: 10;' },
    
    // 2. BEM ESCONDIDO (Apenas na Página Inicial, pois as galerias não têm mais o menu): Atrás da barra de navegação no topo esquerdo. Quase invisível, só a pontinha aparece.
    { id: 'f_header', selector: '.nav-container', style: 'bottom: -35px; left: 15px; z-index: -1; transform: rotate(160deg); opacity: 0.6;' },
    
    // 3. VISÍVEL (Apenas na Página Inicial): Grudado na borda da imagem de perfil brilhante.
    { id: 'f_hero', selector: '.hero-image-wrapper', style: 'bottom: 10px; right: -30px; z-index: 10; transform: rotate(-25deg);' },
    
    // 4. ESCONDIDO (Apenas na Página Inicial): Camuflado e escondido um pouco acima dos cartões de Técnicas/Domínios.
    { id: 'f_skills', selector: '.skills-grid', style: 'top: -45px; right: 5%; z-index: -1; transform: rotate(45deg); filter: brightness(0.6);' },
    
    // 5. VISÍVEL (Apenas nas páginas de Galeria): Obriga o usuário a entrar em alguma arte para achar o último dedo perto do título.
    { id: 'f_gallery', selector: '.gallery-header', style: 'bottom: 10px; right: 15%; z-index: 10; transform: rotate(-15deg);' }
];

function spawnFingers() {
    fingerLocations.forEach(loc => {
        // Se o dedo já foi pego, ele não nasce de novo
        if (collectedFingers.includes(loc.id)) return;

        const parent = document.querySelector(loc.selector);
        if (parent) {
            // Garante que o elemento pai consiga segurar o dedo na posição correta
            if (window.getComputedStyle(parent).position === 'static') {
                parent.style.position = 'relative';
            }

            const finger = document.createElement('div');
            finger.className = 'sukuna-finger';
            finger.id = loc.id;
            finger.style.cssText = `position: absolute; ${loc.style}`;
            
            // Desenho do Dedo do Sukuna usando SVG puro (Não precisa de imagem externa)
            finger.innerHTML = `
                <svg viewBox="0 0 40 100" width="100%" height="100%" style="filter: drop-shadow(0 0 8px rgba(139,0,0,0.8));">
                    <path d="M10,95 Q5,50 10,10 Q20,-5 30,10 Q35,50 30,95 Q20,105 10,95 Z" fill="#4a2e35"/>
                    <path d="M12,15 Q20,5 28,15 L25,30 Q20,35 15,30 Z" fill="#1a0f12"/>
                    <path d="M8,50 L32,55 M7,70 L33,65 M9,85 L31,88" stroke="#8b0000" stroke-width="3" fill="none"/>
                </svg>
            `;
            
            // Evento ao clicar no dedo
            finger.addEventListener('click', (e) => {
                e.stopPropagation(); // Evita bugs de clique duplo
                collectFinger(loc.id, finger);
            });

            parent.appendChild(finger);
        }
    });

    // Se já tiver os 5 dedos, destrava o botão de ver a arte de novo no menu secreto
    verificarBotaoArteSecreta();
}

/**
 * @param {string} id
 * @param {HTMLElement} element
 */
function collectFinger(id, element) {
    // Já foi coletado (ex.: clique duplo durante a animação)? Não conta de novo.
    if (collectedFingers.includes(id)) return;
    element.style.pointerEvents = 'none';

    // Animação do dedo sumindo
    element.style.transform = 'scale(0) rotate(180deg)';
    element.style.opacity = '0';
    
    setTimeout(() => element.remove(), 500);

    collectedFingers.push(id);
    SAFE_STORAGE.setItem('sukunaFingers', JSON.stringify(collectedFingers));

    checkRewards(collectedFingers.length);
    verificarBotaoArteSecreta();
}

// =========================================================================
// BOTÃO DA ARTE SECRETA (Aparece no modal '?' ao coletar os 5 dedos)
// =========================================================================
function verificarBotaoArteSecreta() {
    const secretContent = document.querySelector('.secret-content');
    const resetBtn = document.getElementById('btn-reset-fingers');
    if (!secretContent || !resetBtn) return;

    // Atualiza a lista direto do localStorage para garantir sincronia entre páginas
    const dedosSalvos = lerDedosSalvos();
    let btnArt = document.getElementById('btn-secret-art');

    // Se ainda não pegou todos os 5 dedos, remove o botão (caso exista) e sai
    if (dedosSalvos.length < totalFingers) {
        if (btnArt) btnArt.remove();
        return;
    }

    // Cria o botão apenas se ele ainda não estiver na tela
    if (!btnArt) {
        btnArt = document.createElement('button');
        btnArt.id = 'btn-secret-art';
        btnArt.type = 'button';
        btnArt.className = 'btn btn-primary';
        btnArt.innerHTML = '👁️ Ver Arte Secreta';
        btnArt.style.cssText = `
            margin-top: 15px;
            width: 100%;
            background: linear-gradient(45deg, #4b0082, #8b0000);
            border: 1px solid #ff3333;
            color: #fff;
            padding: 10px;
            font-size: 0.95rem;
            box-shadow: 0 0 15px rgba(139, 0, 0, 0.6);
        `;

        btnArt.addEventListener('click', () => {
            closeSecretModal();
            showRewardModal(
                `<strong>ARTE SECRETA DESBLOQUEADA!</strong><br><br>Você absorveu todos os 5 Dedos do Rei das Maldições. Clique na imagem abaixo para ampliar.`,
                'Thukuna.jpg'
            );
        });

        // Insere o botão logo acima do botão "Resetar Dedos do Sukuna"
        secretContent.insertBefore(btnArt, resetBtn);
    }
}

/** @param {number} count */
function checkRewards(count) {
    let message = `Energia Amaldiçoada absorvida! (${count}/${totalFingers} Dedos)`;
    let rewardArt = null;

    if (count === 1) {
        message = `Você consumiu 1 Dedo do Sukuna!<br><br><strong>RECOMPENSA 1:</strong> A primeira palavra de poder foi revelada: <span style="color:#ff3333; font-weight:bold; letter-spacing:1px; font-size:1.3rem;">sukuna</span>.<br><span style="font-size:0.9rem; color:#aaa;">(Use-a no Pacto Secreto clicando no botão '?')</span>`;
    } 
    else if (count === 2) {
        message = `Você consumiu 2 Dedos do Sukuna!<br><br><strong>RECOMPENSA 2:</strong> A segunda palavra de poder foi revelada: <span style="color:#ffbe0b; font-weight:bold; letter-spacing:1px; font-size:1.3rem;">geto</span>.<br><span style="font-size:0.9rem; color:#aaa;">(Use-a no Pacto Secreto clicando no botão '?')</span>`;
    } 
    else if (count === 3) {
        message = `Você consumiu 3 Dedos do Sukuna!<br><br><strong>RECOMPENSA 3:</strong> A terceira palavra de poder foi revelada: <span style="color:#00bfff; font-weight:bold; letter-spacing:1px; font-size:1.3rem;">gojo</span>.<br><span style="font-size:0.9rem; color:#aaa;">(Use-a no Pacto Secreto clicando no botão '?')</span>`;
    } 
    else if (count === 5) {
        message = `Você consumiu todos os 5 Dedos!<br><br><strong>RECOMPENSA MÁXIMA ALCANÇADA:</strong> Uma Arte Secreta e Proibida foi destrancada apenas para você!`;
        // NOME DA IMAGEM SECRETA:
        rewardArt = 'Thukuna.jpg'; 
    }

    showRewardModal(message, rewardArt);
}

/**
 * @param {string} text
 * @param {string} imageUrl
 */
function showRewardModal(text, imageUrl) {
    const existing = document.getElementById('finger-reward-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'finger-reward-modal';
    modal.className = 'reward-modal active';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Item Amaldiçoado');
    
    let contentHtml = `
        <div class="reward-content" style="max-width: 90vw; width: 500px; display: flex; flex-direction: column; align-items: center;">
            <button class="reward-close" aria-label="Fechar">✕</button>
            <h3>Item Amaldiçoado</h3>
            <p style="text-align: center; width: 100%;">${text}</p>
    `;

    if (imageUrl) {
        contentHtml += `
            <div class="secret-art-container" style="width: 100%; height: 350px; display: flex; justify-content: center; align-items: center; overflow: hidden; background: rgba(0,0,0,0.2); border-radius: 8px; margin-top: 15px;">
                <img src="${imageUrl}" alt="Arte Secreta" class="secret-art-img" 
                     style="max-width: 100%; max-height: 100%; object-fit: contain; display: block; cursor: pointer;"
                     onerror="this.onerror=null; this.src='Satoru Gozo.jpg'; this.alt='Arte não encontrada';">
            </div>
        `;
    }

    contentHtml += `</div>`;
    modal.innerHTML = contentHtml;
    document.body.appendChild(modal);

    // Conecta o clique direto na Arte Secreta para abrir o modo de visualização
    const secretImg = modal.querySelector('.secret-art-img');
    if (secretImg) {
        secretImg.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            const lbModal = document.getElementById('lightbox-modal');
            if (lbModal) {
                document.body.appendChild(lbModal);
                lbModal.style.setProperty('z-index', '999990', 'important');
            }

            if (typeof window.openLightbox === 'function') {
                window.openLightbox(secretImg);
            }
        });
    }

    modal.querySelector('.reward-close').addEventListener('click', () => closeRewardModal(modal));

    // Clicar fora da caixa também fecha
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeRewardModal(modal);
    });
}

/** @param {HTMLElement} modal */
function closeRewardModal(modal) {
    modal.classList.remove('active');
    setTimeout(() => modal.remove(), 300);
    // Libera a rolagem (o visualizador de imagem pode ter deixado travada)
    document.body.style.overflow = '';
}

// Inicia os dedos quando a página carrega
document.addEventListener('DOMContentLoaded', spawnFingers);

// =========================================================================
// BOTÃO "IR PARA O TOPO" (SCROLL TO TOP)
// =========================================================================

// Cria o botão e joga ele na tela
const scrollTopBtn = document.createElement('button');
scrollTopBtn.type = 'button';
scrollTopBtn.className = 'scroll-to-top';
scrollTopBtn.setAttribute('aria-label', 'Voltar ao Topo');
// O símbolo abaixo parece a ponta de uma lâmina/lança subindo
scrollTopBtn.innerHTML = '▲'; 
document.body.appendChild(scrollTopBtn);

// Função para mostrar/esconder o botão baseado na rolagem da página
window.addEventListener('scroll', () => {
    // Se rolar mais de 300 pixels para baixo, o botão aparece
    if (window.scrollY > 300) {
        scrollTopBtn.classList.add('visible');
    } else {
        scrollTopBtn.classList.remove('visible');
    }
});

// Ação de clicar e subir suavemente
scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth' // Faz o scroll ser deslizado e não seco
    });
});

// =========================================================================
// BOTÃO EXTRA FLUTUANTE DE VOLTAR (Apenas nas pastas/galerias)
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Verifica se estamos em uma página de galeria (não na principal)
    // Ele confere se a URL tem "galeria" ou se existe o cabeçalho de galeria
    if (isGalleryPage()) {
        // Cria o botão no HTML
        const extraBackBtn = document.createElement('a');
        extraBackBtn.href = 'index.html#projetos';
        extraBackBtn.className = 'extra-back-btn';
        extraBackBtn.title = 'Voltar para as Artes';
        extraBackBtn.innerHTML = '←'; // Seta apontando pra esquerda
        
        document.body.appendChild(extraBackBtn);

        // Adiciona o CSS automaticamente via JS para você não precisar mexer no style.css
        const style = document.createElement('style');
        style.innerHTML = `
            .extra-back-btn {
                position: fixed;
                bottom: 90px; /* Fica perfeitamente simétrico, acima do botão secreto '?' */
                left: 25px;
                width: 50px;
                height: 50px;
                border-radius: 50%;
                background: var(--glass-bg);
                border: 1px solid var(--accent-primary);
                color: var(--accent-primary);
                font-size: 1.5rem;
                display: flex;
                justify-content: center;
                align-items: center;
                cursor: pointer;
                z-index: 9998;
                backdrop-filter: blur(10px);
                transition: all 0.3s ease;
                box-shadow: var(--shadow-aura);
                text-decoration: none;
            }

            .extra-back-btn:hover {
                background: var(--accent-primary);
                color: #fff;
                transform: scale(1.1) translateX(-5px); /* Dá um empurrãozinho para a esquerda */
                box-shadow: 0 0 20px rgba(139, 0, 0, 0.8);
            }

            /* Brilho Azulado se estiver no tema claro do Gojo */
            [data-theme="light"] .extra-back-btn:hover {
                box-shadow: 0 0 20px rgba(0, 191, 255, 0.8);
            }
            
            @media (max-width: 768px) {
                .extra-back-btn {
                    bottom: 85px;
                    left: 20px;
                    width: 45px;
                    height: 45px;
                }
            }
        `;
        document.head.appendChild(style);
    }
});

// =========================================================================
// PROTEÇÃO DE IMAGENS E DETECÇÃO DE CAPTURA DE TELA (PC E MOBILE)
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Impede o atributo draggable em todas as imagens atuais e futuras
    /** @param {Element | Document} raiz */
    function protegerImagens(raiz) {
        if (raiz instanceof Element && raiz.tagName === 'IMG') raiz.setAttribute('draggable', 'false');
        raiz.querySelectorAll('img').forEach(img => {
            img.setAttribute('draggable', 'false');
        });
    }
    protegerImagens(document);

    // Observa imagens criadas dinamicamente (como a Arte Secreta e o Lightbox).
    // Só examina os elementos que acabaram de ser adicionados (antes varria a página inteira
    // a cada partícula/efeito criado).
    const obsImagens = new MutationObserver((mutacoes) => {
        mutacoes.forEach(m => m.addedNodes.forEach(no => {
            if (no.nodeType === 1) protegerImagens(no);
        }));
    });
    obsImagens.observe(document.body, { childList: true, subtree: true });

    // 2. Bloqueia clique direito (PC) e menu de segurar o dedo (Mobile) nas imagens
    document.addEventListener('contextmenu', (e) => {
        if (e.target.tagName === 'IMG' || e.target.closest('.gallery-item, .lightbox-stage, .secret-art-container, .project-img-container')) {
            e.preventDefault();
            return false;
        }
    }, true);

    // 3. Impede arrastar a imagem para outra aba ou para a área de trabalho
    document.addEventListener('dragstart', (e) => {
        if (e.target.tagName === 'IMG') {
            e.preventDefault();
            return false;
        }
    }, true);

    // 4. Bloqueia atalhos de teclado (PrintScreen, Ctrl+S, Ctrl+P, Ctrl+U e Ctrl+Shift+I/S/C)
    document.addEventListener('keydown', (e) => {
        const tecla = (e.key || '').toLowerCase();

        // Bloqueia PrintScreen
        if (e.key === 'PrintScreen') {
            e.preventDefault();
            ativarEscudoPrint(1500);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText('').catch(() => {});
            }
        }

        // Bloqueia Ctrl+S (Salvar), Ctrl+P (Imprimir), Ctrl+U (Código-fonte) e Ctrl+Shift+I/S
        if ((e.ctrlKey || e.metaKey) && (tecla === 's' || tecla === 'p' || tecla === 'u')) {
            e.preventDefault();
        }
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && (tecla === 'i' || tecla === 's' || tecla === 'c')) {
            e.preventDefault();
        }
    });

    // 5. Escudo visual contra Ferramenta de Captura (Win+Shift+S) e troca de aba no Mobile
    function ativarEscudoPrint(tempoMs = 0) {
        document.body.classList.add('anti-print-blur');
        if (tempoMs > 0) {
            setTimeout(() => {
                document.body.classList.remove('anti-print-blur');
            }, tempoMs);
        }
    }

    // Borra a tela imediatamente quando a aba perde foco (ex: abrir ferramenta de print ou menu do celular)
    window.addEventListener('blur', () => {
        ativarEscudoPrint();
    });

    window.addEventListener('focus', () => {
        document.body.classList.remove('anti-print-blur');
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            ativarEscudoPrint();
        } else {
            document.body.classList.remove('anti-print-blur');
        }
    });
});

// =========================================================================
// PAUSAR MÚSICA DE FUNDO AO OUVIR AS VOZES DOS PERSONAGENS
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const bgMusic = document.getElementById('bg-music');
    // Seleciona todos os players de áudio da página, exceto a música de fundo
    const voicePlayers = document.querySelectorAll('audio:not(#bg-music)');

    if (!bgMusic || voicePlayers.length === 0) return;

    voicePlayers.forEach(player => {
        player.addEventListener('play', () => {
            // Pausa outros players de voz caso algum esteja tocando.
            voicePlayers.forEach(other => {
                if (other !== player && !other.paused) other.pause();
            });
            if (!bgMusic.paused) bgMusic.pause();
        });

        const resumeBgMusic = () => {
            const anyVoicePlaying = Array.from(voicePlayers).some(p => !p.paused);
            // Respeita o botão: não retoma se o visitante desligou a música durante a voz.
            if (!anyVoicePlaying && SAFE_STORAGE.getItem('music-playing') === 'true') {
                bgMusic.play().catch(() => {});
            }
        };

        player.addEventListener('pause', resumeBgMusic);
        player.addEventListener('ended', resumeBgMusic);
    });
});

// =========================================================================
// EASTER EGG: EFEITO BLACK FLASH (CLIQUE DUPLO NA TELA)
// =========================================================================

// --- SOM DO BLACK FLASH ---
// O arquivo kokusen.mp3 deve ficar na mesma pasta do index.html
const KOKUSEN_ARQUIVO = 'kokusen.mp3';
const KOKUSEN_VOLUME = 1.0; // de 0.0 (mudo) até 1.0 (máximo)

const kokusenBase = new Audio(encodeURI(KOKUSEN_ARQUIVO));
kokusenBase.preload = 'auto'; // já deixa o som carregado para tocar sem atraso

function tocarKokusen() {
    // Cria uma cópia a cada golpe: se você der cliques duplos em sequência,
    // os sons se sobrepõem em vez de um cortar o outro
    const som = new Audio(kokusenBase.src);
    som.volume = KOKUSEN_VOLUME;
    som.play().catch(err => console.log('Áudio do Black Flash bloqueado:', err));
}

document.addEventListener('dblclick', (e) => {
    // Evita disparar ao clicar dentro de modais, botões ou imagens da galeria
    if (e.target.closest('button, a, input, .lightbox-modal, .secret-modal, .reward-modal, .gallery-img')) {
        return;
    }

    const flashContainer = document.createElement('div');
    flashContainer.className = 'black-flash-container';
    flashContainer.style.left = `${e.clientX}px`;
    flashContainer.style.top = `${e.clientY}px`;

    flashContainer.innerHTML = `
        <div class="black-flash-core"></div>
        <svg class="black-flash-bolt" viewBox="0 0 200 200">
            <path d="M100,100 L60,30 L85,65 L20,40 M100,100 L150,25 L125,70 L185,55 M100,100 L160,150 L115,130 L140,190 M100,100 L40,160 L75,125 L15,145" 
                  stroke="#000000" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M100,100 L60,30 L85,65 L20,40 M100,100 L150,25 L125,70 L185,55 M100,100 L160,150 L115,130 L140,190 M100,100 L40,160 L75,125 L15,145" 
                  stroke="#ff0000" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;

    document.body.appendChild(flashContainer);
    document.body.classList.add('black-flash-hit');
    tocarKokusen(); // 🔊 som do Black Flash

    setTimeout(() => {
        document.body.classList.remove('black-flash-hit');
    }, 250);

    setTimeout(() => {
        flashContainer.remove();
    }, 550);
});
