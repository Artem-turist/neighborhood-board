/**
 * Практична робота №13: Односторінкові застосунки (SPA) та клієнтська маршрутизація
 * Варіант 18: Дошка сусідських оголошень
 * Маршрути:
 *   «/»          — стрічка оголошень (головна)
 *   «/new»       — форма додавання нового оголошення
 *   «/posts/:id» — деталі конкретного оголошення
 *   (інше)       — сторінка 404 «Не знайдено»
 */

// ============================================================================
// 1. КОНФІГУРАЦІЯ ТАБЛИЦІ МАРШРУТІВ І MATCH-ФУНКЦІЯ (Кроки 3, 4 методички)
// ============================================================================

// Таблиця клієнтських маршрутів застосунку
const routes = [
    { path: '/', view: 'home' },
    { path: '/new', view: 'new' },
    { path: '/posts/:id', view: 'post-detail' }
];

function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });

        if (isMatch) return { view: route.view, params };
    }

    return null; // Маршрут не знайдено — викликає відображення сторінки 404
}

// ============================================================================
// 2. ІНІЦІАЛІЗАЦІЯ INDEXEDDB (Практикум 11)
// ============================================================================

const DB_NAME = 'NeighborhoodBoardDB';
const DB_VERSION = 1;
const STORE_NAME = 'posts';

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function idbGetAll(db) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function idbPut(db, item) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(item);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function idbDelete(db, id) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

// ============================================================================
// 3. КОМПОНЕНТ КАРТКИ ОГОЛОШЕННЯ (AdCard з підтримкою Практикумів 10-12)
// ============================================================================

const AdCard = {
    template: '#ad-card-template',
    props: {
        id: { type: Number, required: true },
        title: { type: String, required: true },
        category: { type: String, required: true },
        description: { type: String, required: true },
        daysAgo: { type: Number, required: true },
        badgeClass: { type: String, required: true },
        initialIsNew: { type: Boolean, default: false }
    },
    data() {
        return {
            isExpanded: false,
            isNewBadgeVisible: this.initialIsNew
        };
    },
    computed: {
        isOutdated() {
            return this.daysAgo > 14;
        }
    },
    mounted() {
        if (this.isNewBadgeVisible) {
            setTimeout(() => {
                this.isNewBadgeVisible = false;
            }, 4500);
        }
    },
    methods: {
        toggleDetails() {
            this.isExpanded = !this.isExpanded;
        }
    }
};

// ============================================================================
// 4. ГОЛОВНИЙ ДОДАТОК VUE 3 + SPA-РОУТЕР
// ============================================================================

const { createApp } = Vue;

const app = createApp({
    components: {
        'ad-card': AdCard
    },
    data() {
        return {
            // Стан клієнтського роутера
            currentPath: '/',
            currentView: 'home',
            routeParams: {},

            // Дані оголошень
            ads: [],
            selectedCategory: 'all',
            activeFilter: 'all',
            isLoading: false,
            errorMessage: '',
            db: null,

            // Форма створення нового оголошення
            newAd: {
                title: '',
                category: '',
                description: ''
            },
            errors: {
                title: '',
                category: '',
                description: ''
            }
        };
    },
    computed: {
        totalCount() {
            return this.ads.length;
        },
        filteredAds() {
            if (this.activeFilter === 'all') {
                return this.ads;
            }
            return this.ads.filter(ad => ad.category === this.activeFilter);
        },
        activeCount() {
            return this.filteredAds.length;
        },
        // Оголошення для сторінки деталей (#/posts/:id)
        currentPost() {
            if (this.currentView !== 'post-detail' || !this.routeParams.id) return null;
            const targetId = Number(this.routeParams.id);
            return this.ads.find(ad => ad.id === targetId) || null;
        }
    },
    methods: {
        // --- Логіка клієнтської маршрутизації (Кроки 6-10) ---
        handleHashChange() {
            // Отримуємо чистий шлях із location.hash (наприклад "#/posts/21" -> "/posts/21")
            const rawHash = window.location.hash.slice(1);
            const path = rawHash.startsWith('/') ? rawHash : '/' + rawHash;
            this.currentPath = path === '/index.html' || path === '' ? '/' : path;

            const matched = matchRoute(this.currentPath);

            if (matched) {
                this.currentView = matched.view;
                this.routeParams = matched.params;
            } else {
                this.currentView = '404';
                this.routeParams = {};
            }

            // Прокручуємо екран догори при зміні сторінки
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },

        navigateTo(path) {
            window.location.hash = path;
        },

        // --- Завантаження даних з локального Node.js сервера (Практикум 14) + IndexedDB ---
        async initStorageAndLoad() {
            this.isLoading = true;
            this.errorMessage = '';
            try {
                this.db = await openDatabase();

                // Крок 9: Клієнтський fetch до локального ендпоінта Node.js сервера
                // Використовуємо async/await + response.ok + try/catch
                let loadedPosts = [];
                try {
                    const response = await fetch('/api/posts');
                    if (!response.ok) {
                        throw new Error(`Помилка сервера HTTP: ${response.status}`);
                    }
                    loadedPosts = await response.json();

                    // Оновлюємо IndexedDB свіжими даними з сервера
                    if (this.db && loadedPosts.length > 0) {
                        for (const item of loadedPosts) {
                            await idbPut(this.db, item);
                        }
                    }
                } catch (fetchErr) {
                    console.warn('Сервер недоступний або запущено через Live Server, читаємо з IndexedDB:', fetchErr);
                    // Офлайн-фолбек: якщо сервер не запущений, беремо дані з IndexedDB
                    loadedPosts = await idbGetAll(this.db);
                }

                this.ads = loadedPosts;
            } catch (err) {
                console.error('Помилка завантаження даних:', err);
                this.errorMessage = 'Оголошення тимчасово недоступні. Перевірте підключення до сервера.';
            } finally {
                this.isLoading = false;
            }
        },

        async refreshData() {
            await this.initStorageAndLoad();
        },

        applyFilter() {
            this.activeFilter = this.selectedCategory;
        },

        // --- Додавання нового оголошення з валідацією (Маршрут #/new) ---
        async submitNewAd() {
            this.errors = { title: '', category: '', description: '' };
            let isValid = true;

            if (!this.newAd.title || this.newAd.title.trim() === '') {
                this.errors.title = 'Заповніть поле "Заголовок оголошення" (не може бути порожнім)';
                isValid = false;
            }
            if (!this.newAd.category) {
                this.errors.category = 'Оберіть категорію зі списку';
                isValid = false;
            }
            if (!this.newAd.description || this.newAd.description.trim() === '') {
                this.errors.description = 'Заповніть поле "Текст оголошення" (не може бути порожнім)';
                isValid = false;
            }

            if (!isValid) return;

            const categoryBadgeMap = {
                'Послуги': 'tag--services',
                'Бюро знахідок': 'tag--lost',
                'Віддам / Продам': 'tag--forsale'
            };

            const createdAd = {
                id: Date.now(),
                title: this.newAd.title.trim(),
                category: this.newAd.category,
                description: this.newAd.description.trim(),
                daysAgo: 0,
                badgeClass: categoryBadgeMap[this.newAd.category] || 'tag--services',
                isNew: true // Вмикає анімацію та бейдж з Лаби 12
            };

            try {
                // Відправляємо POST-запит на наш Node.js сервер (Практикум 14)
                fetch('/api/posts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(createdAd)
                }).catch(err => console.warn('Сервер офлайн, зберігаємо тільки локально:', err));

                if (this.db) {
                    await idbPut(this.db, createdAd);
                }
                this.ads.unshift(createdAd);

                this.newAd = { title: '', category: '', description: '' };
                this.navigateTo('/');
            } catch (e) {
                console.error('Помилка збереження:', e);
                alert('Не вдалося зберегти оголошення');
            }
        },

        // --- Видалення оголошення (з головної або зі сторінки деталей) ---
        async removeAd(id) {
            try {
                if (this.db) {
                    await idbDelete(this.db, id);
                }
                this.ads = this.ads.filter(ad => ad.id !== id);
            } catch (err) {
                console.error('Помилка видалення:', err);
            }
        },

        async deleteAndReturn(id) {
            await this.removeAd(id);
            this.navigateTo('/');
        }
    },

    mounted() {
        // Запуск відстеження зміни адресного рядка (подія hashchange)
        window.addEventListener('hashchange', () => this.handleHashChange());

        // Перехоплення кліків на посилання з атрибутом data-link (Крок 6 методички)
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-link]');
            if (!link) return;
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                // Браузер сам оновить hash і викличе hashchange
            }
        });

        // Ініціалізація початкового маршруту при відкритті сторінки
        if (!window.location.hash) {
            window.location.hash = '#/';
        }
        this.handleHashChange();

        // Завантажуємо дані зі сховища
        this.initStorageAndLoad();
    }
});

app.mount('#app');