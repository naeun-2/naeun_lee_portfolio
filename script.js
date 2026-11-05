(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const languageButtons = [...document.querySelectorAll('.language-switch button')];
    const motionButton = document.getElementById('motion-toggle');
    const sceneButtons = [...document.querySelectorAll('.scene-step')];
    const caption = document.getElementById('scene-caption');
    const canvas = document.getElementById('intelligence-canvas');
    const context = canvas.getContext('2d');
    const hero = document.getElementById('home');
    const labels = ['01 / PROCESS SYSTEMS', '02 / PREDICTIVE MODELS', '03 / CONNECTED TOOLS'];
    const captions = [
        ['복잡한 시스템에서 의미 있는 구조를 찾습니다.', 'Finding meaningful structure in complex systems.'],
        ['공정 조건을 시간별 농도 예측으로 연결합니다.', 'Connecting process conditions to concentration over time.'],
        ['모델과 데이터를 실제 사용하는 도구로 만듭니다.', 'Turning models and data into tools people can use.']
    ];
    let language = 'ko';
    let scene = 0;
    let paused = reducedMotion.matches;
    let sceneTimer = 0;
    let frame = 0;
    let lastDraw = 0;
    let time = 0;
    let previousTime = 0;
    let heroVisible = true;
    let width = 0;
    let height = 0;
    let shape = 0;
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };

    function bilingual(ko, en) {
        return `<span class="lang-ko">${ko}</span><span class="lang-en">${en}</span>`;
    }

    function setLanguage(value, persist = true) {
        language = value;
        document.documentElement.lang = value;
        languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.id === `btn-${value}`)));
        document.title = value === 'ko'
            ? '이나은 | Naeun Lee — Process, Data & Intelligence'
            : 'Naeun Lee — Process, Data & Intelligence';
        updateMotionButton();
        if (persist) {
            try { localStorage.setItem('naeun-language', value); } catch { /* The page also works without storage. */ }
        }
    }

    function updateMotionButton() {
        motionButton.setAttribute('aria-pressed', String(paused));
        motionButton.setAttribute('aria-label', language === 'ko'
            ? (paused ? '소개 모션 재생' : '소개 모션 정지')
            : (paused ? 'Play introduction motion' : 'Pause introduction motion'));
        motionButton.querySelector('.pause-icon').textContent = paused ? '▷' : 'Ⅱ';
        motionButton.querySelector('.motion-label').innerHTML = paused
            ? bilingual('모션 재생', 'Play motion')
            : bilingual('모션 정지', 'Pause motion');
    }

    function canAnimate() {
        return !paused && !document.hidden && heroVisible;
    }

    function scheduleScene() {
        clearTimeout(sceneTimer);
        if (!canAnimate()) return;
        sceneTimer = window.setTimeout(() => {
            if (scene < 2) selectScene(scene + 1);
            else {
                paused = true;
                updateMotionButton();
                syncMotion();
            }
        }, 10000);
    }

    function selectScene(index) {
        scene = index;
        sceneButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === scene)));
        document.getElementById('art-label').textContent = labels[scene];
        caption.innerHTML = bilingual(...captions[scene]);
        if (!canAnimate()) {
            shape = scene;
            tilt.x = tilt.y = pointer.x = pointer.y = 0;
            draw();
        }
        scheduleScene();
    }

    function syncMotion() {
        cancelAnimationFrame(frame);
        previousTime = 0;
        scheduleScene();
        if (canAnimate() && context) frame = requestAnimationFrame(animate);
        else {
            shape = scene;
            draw();
        }
    }

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        if (context) context.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw();
    }

    // Three abstract surfaces represent process structure, prediction and connected tools.
    // They are decorative geometry; no sample or evaluation data is plotted here.
    function position(u, v, kind) {
        if (kind === 0) {
            const latitude = v * Math.PI * .94;
            const radius = 168 + 10 * Math.sin(u * 3 + latitude * 2 + time * .22);
            return [Math.cos(latitude) * Math.cos(u) * radius,
                Math.sin(latitude) * radius,
                Math.cos(latitude) * Math.sin(u) * radius];
        }
        if (kind === 1) {
            const x = (u / Math.PI - 1) * 193;
            const z = v * 290;
            return [x, Math.sin(u * 1.25 + v * 3 + time * .15) * 42 + Math.cos(u * .7 - v * 4) * 19, z];
        }
        const radius = 126 + 27 * Math.cos(u * 3 + v * Math.PI * 2);
        return [radius * Math.cos(u), radius * Math.sin(u), 46 * Math.sin(u * 3 + v * Math.PI * 2)];
    }

    function project(u, v, kind, mix) {
        const start = position(u, v, kind);
        const end = position(u, v, Math.min(kind + 1, 2));
        let x = start[0] + (end[0] - start[0]) * mix;
        let y = start[1] + (end[1] - start[1]) * mix;
        let z = start[2] + (end[2] - start[2]) * mix;
        const angleY = .5 + time * .065 + tilt.x * .16;
        const angleX = -.33 + tilt.y * .13;
        const rotatedX = x * Math.cos(angleY) - z * Math.sin(angleY);
        z = x * Math.sin(angleY) + z * Math.cos(angleY);
        x = rotatedX;
        const rotatedY = y * Math.cos(angleX) - z * Math.sin(angleX);
        z = y * Math.sin(angleX) + z * Math.cos(angleX);
        y = rotatedY;
        const scale = Math.min(width / 440, height / 470);
        const perspective = 760 / (760 + z);
        return [width * .5 + x * scale * perspective, height * .47 + y * scale * perspective, z];
    }

    function draw() {
        if (!context || !width || !height) return;
        context.clearRect(0, 0, width, height);
        const centerX = width * .5;
        const centerY = height * .47;
        const radius = Math.min(width * .45, height * .42);
        context.strokeStyle = 'rgba(164,196,185,.10)';
        context.lineWidth = .6;
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, Math.PI * 2);
        context.moveTo(centerX - radius - 10, centerY);
        context.lineTo(centerX + radius + 10, centerY);
        context.moveTo(centerX, centerY - radius - 10);
        context.lineTo(centerX, centerY + radius + 10);
        context.stroke();
        context.setLineDash([1, 8]);
        context.beginPath();
        context.arc(centerX, centerY, radius * 1.10, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
        const kind = Math.min(Math.floor(shape), 2);
        const mix = shape - kind;
        const lines = width < 420 ? 24 : 31;
        const segments = 76;
        for (let band = 0; band < lines; band++) {
            const v = band / (lines - 1) - .5;
            const bright = band % 7 === 0;
            context.beginPath();
            for (let i = 0; i <= segments; i++) {
                const point = project(i / segments * Math.PI * 2, v, kind, mix);
                if (i === 0) context.moveTo(point[0], point[1]);
                else context.lineTo(point[0], point[1]);
            }
            context.strokeStyle = bright ? 'rgba(183,225,206,.66)' : 'rgba(145,187,171,.22)';
            context.lineWidth = bright ? .9 : .5;
            context.stroke();
        }
        for (let i = 0; i < 72; i++) {
            const u = (i * 2.39996 + time * .018) % (Math.PI * 2);
            const v = ((i * .61803) % 1 - .5) * .91;
            const point = project(u, v, kind, mix);
            const opacity = Math.max(.18, .7 - (point[2] + 180) / 650);
            context.beginPath();
            context.arc(point[0], point[1], i % 9 === 0 ? 2 : .8, 0, Math.PI * 2);
            context.fillStyle = `rgba(199,235,215,${opacity})`;
            context.fill();
        }
        // Small registration ticks are part of the illustration, with no numerical data labels.
        context.strokeStyle = 'rgba(183,225,206,.44)';
        context.lineWidth = .8;
        for (let i = 0; i < 4; i++) {
            const angle = i / 4 * Math.PI * 2;
            const x = centerX + Math.cos(angle) * radius * 1.10;
            const y = centerY + Math.sin(angle) * radius * 1.10;
            context.beginPath(); context.moveTo(x - 3, y); context.lineTo(x + 3, y);
            context.moveTo(x, y - 3); context.lineTo(x, y + 3); context.stroke();
        }
    }

    function animate(timestamp) {
        if (!canAnimate()) return;
        if (!previousTime) previousTime = timestamp;
        const delta = Math.min((timestamp - previousTime) / 1000, .1);
        previousTime = timestamp;
        time += delta;
        shape += (scene - shape) * Math.min(delta * 2.4, 1);
        if (Math.abs(scene - shape) < .001) shape = scene;
        tilt.x += (pointer.x - tilt.x) * Math.min(delta * 3, 1);
        tilt.y += (pointer.y - tilt.y) * Math.min(delta * 3, 1);
        if (timestamp - lastDraw > 1000 / 30) { draw(); lastDraw = timestamp; }
        frame = requestAnimationFrame(animate);
    }

    languageButtons.forEach(button => button.addEventListener('click', () => setLanguage(button.id.endsWith('en') ? 'en' : 'ko')));
    sceneButtons.forEach((button, i) => button.addEventListener('click', () => selectScene(i)));
    motionButton.addEventListener('click', () => {
        // A user may play once even when the OS prefers reduced motion; changing OS preference
        // always restores its requested default and manual scene selection remains available.
        paused = !paused;
        if (!paused && scene === 2) selectScene(0);
        updateMotionButton();
        syncMotion();
    });
    canvas.addEventListener('pointermove', event => {
        if (!canAnimate() || event.pointerType === 'touch') return;
        const rect = canvas.getBoundingClientRect();
        pointer.x = (event.clientX - rect.left) / rect.width - .5;
        pointer.y = (event.clientY - rect.top) / rect.height - .5;
    });
    canvas.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; });
    document.addEventListener('visibilitychange', syncMotion);
    reducedMotion.addEventListener('change', () => {
        paused = reducedMotion.matches;
        updateMotionButton();
        syncMotion();
    });
    if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(canvas);
    else window.addEventListener('resize', resizeCanvas);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            heroVisible = entries[0].isIntersecting;
            syncMotion();
        }, { threshold: 0 }).observe(hero);
    }

    // Filtering keeps all case studies in the HTML for accessibility and static hosting.
    const filters = [...document.querySelectorAll('[data-filter]')];
    const projects = [...document.querySelectorAll('[data-category]')];
    filters.forEach(button => button.addEventListener('click', () => {
        const filter = button.dataset.filter;
        filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        let count = 0;
        projects.forEach(project => {
            const visible = filter === 'all' || project.dataset.category === filter;
            project.hidden = !visible;
            if (visible) { count++; project.classList.add('is-revealed'); }
        });
        document.querySelector('.project-count').textContent = `${String(count).padStart(2, '0')} / PROJECTS`;
        document.querySelector('.featured-projects').hidden = !projects.slice(0, 2).some(project => !project.hidden);
        document.querySelector('.project-archive').hidden = !projects.slice(2).some(project => !project.hidden);
    }));

    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: .05 });
        document.querySelectorAll('.reveal').forEach(element => {
            if (!reducedMotion.matches && element.getBoundingClientRect().top > window.innerHeight) {
                element.classList.add('will-reveal');
                revealObserver.observe(element);
            }
        });
        const navObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    document.querySelectorAll('.primary-nav a').forEach(link => {
                        if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
                        else link.removeAttribute('aria-current');
                    });
                }
            });
        }, { rootMargin: '-15% 0px -55% 0px' });
        ['work', 'about', 'research', 'contact'].forEach(id => navObserver.observe(document.getElementById(id)));
    }

    let scrollScheduled = false;
    window.addEventListener('scroll', () => {
        if (scrollScheduled) return;
        scrollScheduled = true;
        requestAnimationFrame(() => {
            const total = document.documentElement.scrollHeight - window.innerHeight;
            document.querySelector('.scroll-progress').style.transform = `scaleX(${total > 0 ? window.scrollY / total : 0})`;
            scrollScheduled = false;
        });
    }, { passive: true });

    document.getElementById('year').textContent = String(new Date().getFullYear());
    let storedLanguage;
    try { storedLanguage = localStorage.getItem('naeun-language'); } catch { /* Optional preference. */ }
    setLanguage(storedLanguage === 'en' ? 'en' : 'ko', false);
    resizeCanvas();
    syncMotion();
})();
